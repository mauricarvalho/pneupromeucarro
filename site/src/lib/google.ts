// Acesso às APIs do Google com conta de serviço (JWT RS256 assinado com crypto nativo → access token). Sem SDK.
import { createSign } from "node:crypto";
import { getSettings } from "./db";

export type GoogleConfig = { ga4: string; gtm: string; gsc: string; adsId: string; adsLabel: string; sa: { client_email: string; private_key: string } | null; gscSite: string; ga4Property: string };

export async function getGoogleConfig(): Promise<GoogleConfig> {
  const s = await getSettings(["seo_ga4", "g_gtm", "seo_gsc", "g_ads_id", "g_ads_label", "g_sa_json", "g_gsc_site", "g_ga4_property"]).catch(() => ({} as Record<string, string>));
  let sa: GoogleConfig["sa"] = null;
  try { const j = JSON.parse(s.g_sa_json || ""); if (j.client_email && j.private_key) sa = { client_email: j.client_email, private_key: j.private_key }; } catch {}
  return { ga4: s.seo_ga4 || "", gtm: s.g_gtm || "", gsc: s.seo_gsc || "", adsId: s.g_ads_id || "", adsLabel: s.g_ads_label || "", sa, gscSite: s.g_gsc_site || "", ga4Property: s.g_ga4_property || "" };
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let tokenCache: { at: number; scope: string; token: string } | null = null;

export async function serviceToken(sa: NonNullable<GoogleConfig["sa"]>, scope: string): Promise<string> {
  if (tokenCache && tokenCache.scope === scope && Date.now() - tokenCache.at < 50 * 60_000) return tokenCache.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${header}.${claim}`).sign(sa.private_key);
  const jwt = `${header}.${claim}.${b64u(sig)}`;
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Google token ${r.status}: ${j.error_description || j.error || ""}`);
  tokenCache = { at: Date.now(), scope, token: j.access_token };
  return j.access_token;
}

const day = (d: Date) => d.toISOString().slice(0, 10);

/** Search Console: totais e top consultas/páginas dos últimos N dias. siteUrl: "sc-domain:pneupromeucarro.com.br" ou "https://pneupromeucarro.com.br/". */
export async function gscReport(cfg: GoogleConfig, days = 28) {
  if (!cfg.sa || !cfg.gscSite) return null;
  const token = await serviceToken(cfg.sa, "https://www.googleapis.com/auth/webmasters.readonly");
  const end = new Date(Date.now() - 2 * 864e5), start = new Date(end.getTime() - days * 864e5);
  const q = async (dimensions: string[]) => {
    const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(cfg.gscSite)}/searchAnalytics/query`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ startDate: day(start), endDate: day(end), dimensions, rowLimit: 15 }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Search Console ${r.status}: ${j.error?.message || ""}`);
    return (j.rows || []) as { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
  };
  const [totals, queries, pages] = await Promise.all([q([]), q(["query"]), q(["page"])]);
  return { days, totals: totals[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 }, queries, pages };
}

/** GA4 Data API: sessões, usuários e eventos click_offer por dia (últimos N dias). property: só o número. */
export async function ga4Report(cfg: GoogleConfig, days = 28) {
  if (!cfg.sa || !cfg.ga4Property) return null;
  const token = await serviceToken(cfg.sa, "https://www.googleapis.com/auth/analytics.readonly");
  const body = { dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }], metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "eventCount" }], dimensions: [{ name: "sessionDefaultChannelGroup" }], limit: 10 };
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${cfg.ga4Property.replace(/\D/g, "")}:runReport`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`GA4 ${r.status}: ${j.error?.message || ""}`);
  const rows: { channel: string; sessions: number; users: number; events: number }[] = (j.rows || []).map((row: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }) => ({ channel: row.dimensionValues[0].value, sessions: +row.metricValues[0].value, users: +row.metricValues[1].value, events: +row.metricValues[2].value }));
  const clicks = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${cfg.ga4Property.replace(/\D/g, "")}:runReport`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }], metrics: [{ name: "eventCount" }], dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "click_offer" } } } }) }).then((x) => x.json()).catch(() => ({}));
  return { days, rows, offerClicks: +(clicks.rows?.[0]?.metricValues?.[0]?.value || 0) };
}
