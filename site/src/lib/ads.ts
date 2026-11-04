// Google Ads API (REST, sem SDK). OAuth de usuário com refresh token guardado em settings; developer token
// da conta administradora. Tudo que cria é PAUSADO: ativar é decisão manual no painel.
import { getSettings, setSettings } from "./db";
import type { buildCampaign } from "./campaign";

// Versões maiores vivem ~1 ano (v25: jul/2026 → ago/2027). Troque por env sem redeploy de código.
const API = `https://googleads.googleapis.com/${process.env.ADS_API_VERSION || "v25"}`;
const GEO_BRAZIL = "geoTargetConstants/2076";
const LANG_PT = "languageConstants/1014";

export type AdsConfig = { devToken: string; clientId: string; clientSecret: string; customer: string; loginCustomer: string; refresh: string };
export const ADS_KEYS = ["g_ads_dev_token", "g_ads_client_id", "g_ads_client_secret", "g_ads_customer", "g_ads_login_customer", "g_ads_refresh"];

const digits = (s: string) => (s || "").replace(/\D/g, "");

export async function getAdsConfig(): Promise<AdsConfig> {
  const s = await getSettings(ADS_KEYS).catch(() => ({} as Record<string, string>));
  return { devToken: s.g_ads_dev_token || "", clientId: s.g_ads_client_id || "", clientSecret: s.g_ads_client_secret || "", customer: digits(s.g_ads_customer), loginCustomer: digits(s.g_ads_login_customer), refresh: s.g_ads_refresh || "" };
}
export const adsReady = (c: AdsConfig) => !!(c.clientId && c.clientSecret && c.customer && c.refresh);

export const SCOPE = "https://www.googleapis.com/auth/adwords";
export const redirectUri = (siteUrl: string) => new URL("/api/admin/ads/callback", siteUrl).toString();

export function authUrl(c: AdsConfig, siteUrl: string) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", c.clientId);
  u.searchParams.set("redirect_uri", redirectUri(siteUrl));
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", SCOPE);
  u.searchParams.set("access_type", "offline");
  u.searchParams.set("prompt", "consent"); // força refresh_token mesmo se já autorizado antes
  return u.toString();
}

export async function exchangeCode(c: AdsConfig, siteUrl: string, code: string) {
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: redirectUri(siteUrl), grant_type: "authorization_code" }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.refresh_token) throw new Error(`OAuth ${r.status}: ${j.error_description || j.error || "sem refresh_token (revogue o acesso em myaccount.google.com/permissions e conecte de novo)"}`);
  await setSettings({ g_ads_refresh: j.refresh_token });
}

let tok: { at: number; key: string; token: string } | null = null;
async function accessToken(c: AdsConfig) {
  const key = c.refresh.slice(-12);
  if (tok && tok.key === key && Date.now() - tok.at < 50 * 60_000) return tok.token;
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ refresh_token: c.refresh, client_id: c.clientId, client_secret: c.clientSecret, grant_type: "refresh_token" }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`OAuth refresh ${r.status}: ${j.error_description || j.error || ""} — reconecte o Google Ads no admin`);
  tok = { at: Date.now(), key, token: j.access_token };
  return j.access_token as string;
}

async function call<T = Record<string, unknown>>(c: AdsConfig, path: string, body: unknown): Promise<T> {
  const token = await accessToken(c);
  const h: Record<string, string> = { Authorization: `Bearer ${token}`, "content-type": "application/json" };
  if (c.devToken) h["developer-token"] = c.devToken; // opcional desde set/2026 (ignorado pelo Google)
  if (c.loginCustomer) h["login-customer-id"] = c.loginCustomer;
  const r = await fetch(`${API}/customers/${c.customer}${path}`, { method: "POST", headers: h, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const det = j.error?.details?.[0]?.errors?.map((e: { message: string; location?: { fieldPathElements?: { fieldName: string }[] } }) => `${e.message}${e.location?.fieldPathElements ? " @ " + e.location.fieldPathElements.map((f) => f.fieldName).join(".") : ""}`).join("; ");
    throw new Error(`Ads API ${r.status}: ${det || j.error?.message || JSON.stringify(j).slice(0, 300)}`);
  }
  return j as T;
}

export type AdsCampaign = { id: string; name: string; status: string; budget: number; cpcCeiling: number | null; clicks: number; impressions: number; cost: number; conversions: number; ctr: number };

/** Campanhas com métricas dos últimos 30 dias (zero quando nunca veiculou). */
export async function listCampaigns(c: AdsConfig): Promise<AdsCampaign[]> {
  const query = `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, campaign.target_spend.cpc_bid_ceiling_micros, metrics.clicks, metrics.impressions, metrics.cost_micros, metrics.conversions FROM campaign WHERE campaign.status != 'REMOVED' AND segments.date DURING LAST_30_DAYS ORDER BY campaign.id DESC`;
  const j = await call<{ results?: { campaign: { id: string; name: string; status: string; targetSpend?: { cpcBidCeilingMicros?: string } }; campaignBudget?: { amountMicros?: string }; metrics?: Record<string, string> }[] }>(c, "/googleAds:search", { query });
  return (j.results || []).map((r) => {
    const m = r.metrics || {};
    const clicks = +(m.clicks || 0), imp = +(m.impressions || 0);
    return { id: r.campaign.id, name: r.campaign.name, status: r.campaign.status, budget: +(r.campaignBudget?.amountMicros || 0) / 1e6, cpcCeiling: r.campaign.targetSpend?.cpcBidCeilingMicros ? +r.campaign.targetSpend.cpcBidCeilingMicros / 1e6 : null, clicks, impressions: imp, cost: +(m.costMicros || 0) / 1e6, conversions: +(m.conversions || 0), ctr: imp ? clicks / imp : 0 };
  });
}

export async function setCampaignStatus(c: AdsConfig, id: string, status: "ENABLED" | "PAUSED") {
  await call(c, "/campaigns:mutate", { operations: [{ updateMask: "status", update: { resourceName: `customers/${c.customer}/campaigns/${id}`, status } }] });
}

export async function setCampaignBudget(c: AdsConfig, id: string, budgetBRL: number, cpcBRL?: number) {
  const q = `SELECT campaign.campaign_budget FROM campaign WHERE campaign.id = ${digits(id)}`;
  const j = await call<{ results?: { campaign: { campaignBudget: string } }[] }>(c, "/googleAds:search", { query: q });
  const budget = j.results?.[0]?.campaign.campaignBudget;
  if (!budget) throw new Error("campanha não encontrada");
  const ops: unknown[] = [{ campaignBudgetOperation: { updateMask: "amount_micros", update: { resourceName: budget, amountMicros: String(Math.round(budgetBRL * 1e6)) } } }];
  if (cpcBRL) ops.push({ campaignOperation: { updateMask: "target_spend.cpc_bid_ceiling_micros", update: { resourceName: `customers/${c.customer}/campaigns/${id}`, targetSpend: { cpcBidCeilingMicros: String(Math.round(cpcBRL * 1e6)) } } } });
  await call(c, "/googleAds:mutate", { mutateOperations: ops });
}

/** Cria campanha de pesquisa PAUSADA, completa, numa única chamada atômica (ids temporários negativos). */
export async function createCampaign(c: AdsConfig, camp: ReturnType<typeof buildCampaign>, opts: { budgetBRL: number; cpcBRL: number }) {
  const cid = c.customer;
  const B = `customers/${cid}/campaignBudgets/-1`, C = `customers/${cid}/campaigns/-2`, G = `customers/${cid}/adGroups/-3`;
  const micros = (v: number) => String(Math.round(v * 1e6));
  const ops: unknown[] = [
    { campaignBudgetOperation: { create: { resourceName: B, name: `${camp.campaign} · orçamento ${Date.now()}`, amountMicros: micros(opts.budgetBRL), deliveryMethod: "STANDARD", explicitlyShared: false } } },
    { campaignOperation: { create: {
      resourceName: C, name: camp.campaign, status: "PAUSED", advertisingChannelType: "SEARCH", campaignBudget: B,
      targetSpend: { cpcBidCeilingMicros: micros(opts.cpcBRL) }, // = Maximizar cliques com teto de CPC
      networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
      containsEuPoliticalAdvertising: "DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING",
    } } },
    { campaignCriterionOperation: { create: { campaign: C, location: { geoTargetConstant: GEO_BRAZIL } } } },
    { campaignCriterionOperation: { create: { campaign: C, language: { languageConstant: LANG_PT } } } },
    ...camp.google.negatives.map((n) => ({ campaignCriterionOperation: { create: { campaign: C, negative: true, keyword: { text: n, matchType: "BROAD" } } } })),
    { adGroupOperation: { create: { resourceName: G, name: camp.adGroup, campaign: C, status: "ENABLED", type: "SEARCH_STANDARD", cpcBidMicros: micros(opts.cpcBRL) } } },
    ...camp.google.keywords.map((k) => ({ adGroupCriterionOperation: { create: { adGroup: G, status: "ENABLED", keyword: { text: k.text, matchType: k.match.toUpperCase() } } } })),
    { adGroupAdOperation: { create: { adGroup: G, status: "ENABLED", ad: { finalUrls: [camp.google.finalUrl], responsiveSearchAd: { headlines: camp.google.headlines.map((text) => ({ text })), descriptions: camp.google.descriptions.map((text) => ({ text })), path1: "pneu" } } } } },
  ];
  const j = await call<{ mutateOperationResponses?: { campaignResult?: { resourceName: string } }[] }>(c, "/googleAds:mutate", { mutateOperations: ops, partialFailure: false });
  const rn = j.mutateOperationResponses?.find((r) => r.campaignResult)?.campaignResult?.resourceName || "";
  return { id: rn.split("/").pop() || "", resourceName: rn, operations: ops.length };
}

export type KwIdea = { text: string; searches: number; competition: string; lowBid: number | null; highBid: number | null };
/** Planejador de palavras-chave: volume mensal, concorrência (LOW/MEDIUM/HIGH) e lances de topo (R$) para os termos dados. pt-BR, Brasil. */
export async function keywordIdeas(c: AdsConfig, keywords: string[]): Promise<KwIdea[]> {
  const body = { keywordSeed: { keywords: keywords.slice(0, 20) }, language: "languageConstants/1014", geoTargetConstants: ["geoTargetConstants/2076"], keywordPlanNetwork: "GOOGLE_SEARCH", includeAdultKeywords: false, pageSize: 60 };
  const j = await call<{ results?: { text: string; keywordIdeaMetrics?: { avgMonthlySearches?: string; competition?: string; lowTopOfPageBidMicros?: string; highTopOfPageBidMicros?: string } }[] }>(c, ":generateKeywordIdeas", body);
  return (j.results || []).map((r) => ({ text: r.text, searches: +(r.keywordIdeaMetrics?.avgMonthlySearches || 0), competition: r.keywordIdeaMetrics?.competition || "UNSPECIFIED", lowBid: r.keywordIdeaMetrics?.lowTopOfPageBidMicros ? +r.keywordIdeaMetrics.lowTopOfPageBidMicros / 1e6 : null, highBid: r.keywordIdeaMetrics?.highTopOfPageBidMicros ? +r.keywordIdeaMetrics.highTopOfPageBidMicros / 1e6 : null })).sort((a, b) => b.searches - a.searches);
}
