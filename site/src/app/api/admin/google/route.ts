import { getGoogleConfig, gscReport, ga4Report } from "@/lib/google";
export const dynamic = "force-dynamic";
export async function POST() {
  const cfg = await getGoogleConfig();
  const out: Record<string, unknown> = { sa: cfg.sa ? cfg.sa.client_email : "sem conta de serviço" };
  try { const g = await gscReport(cfg, 7); out.searchConsole = g ? { clicks: g.totals.clicks, impressions: g.totals.impressions } : "sem propriedade"; } catch (e) { out.searchConsole = String((e as Error).message); }
  try { const a = await ga4Report(cfg, 7); out.ga4 = a ? { sessions: a.rows.reduce((s, r) => s + r.sessions, 0), offerClicks: a.offerClicks } : "sem propriedade"; } catch (e) { out.ga4 = String((e as Error).message); }
  return Response.json(out);
}
