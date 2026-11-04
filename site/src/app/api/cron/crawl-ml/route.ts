import { crawlML, type CrawlStats } from "@/lib/ml";
import { crawlLomadee, getLomadeeConfig } from "@/lib/lomadee";
import { isAdmin } from "@/lib/admin";
import { allSizes } from "@/lib/vehicles";
import { dueAlerts, markNotified, purgeStaleItems, recordCrawlRun } from "@/lib/db";
import { sendEmail, dealHtml } from "@/lib/email";

const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Cron diário (vercel.json): varre as medidas da base e atualiza ml_items. Protegido por CRON_SECRET (padrão da Vercel) ou ADMIN_TOKEN. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  // Cron da Vercel (CRON_SECRET), token (Bearer/?token=) ou sessão do admin (cookie): o botão de Operações usa a sessão.
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (await isAdmin(req));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const startedAt = new Date();
  const sizes = allSizes();
  const results: Record<string, CrawlStats | string> = {};
  // Lotes pequenos em paralelo para caber no limite de tempo da função.
  for (let i = 0; i < sizes.length; i += 5) {
    await Promise.all(sizes.slice(i, i + 5).map(async (s) => {
      try { results[s.canonical] = await crawlML(s); } catch (e) { results[s.canonical] = String(e); }
    }));
  }
  // Lomadee (PneuStore e outras lojas): só quando configurado; erros não derrubam o crawl do ML.
  const lm: Record<string, unknown> = {};
  const lmCfg = await getLomadeeConfig();
  if (lmCfg.token && lmCfg.source) for (let i = 0; i < sizes.length; i += 5) {
    await Promise.all(sizes.slice(i, i + 5).map(async (s) => { try { lm[s.canonical] = await crawlLomadee(s, lmCfg); } catch (e) { lm[s.canonical] = String(e); } }));
  }
  const purged = await purgeStaleItems().catch(() => 0);
  // Alertas de preço: avisa quem pediu e cuja medida ficou abaixo do alvo.
  let alerts = 0;
  try {
    const due = await dueAlerts();
    const sent: number[] = [];
    for (const a of due) {
      const slug = a.size.toLowerCase().replace(/[/ ]+/g, "-");
      if (await sendEmail(a.email, `Pneu ${a.size} abaixo de R$ ${Number(a.target).toFixed(0)}`, dealHtml(SITE, a.size, a.min, slug, a.token))) sent.push(a.id);
    }
    await markNotified(sent);
    alerts = sent.length;
  } catch (e) { console.warn("alertas", e); }
  const all = Object.values(results).filter((r): r is CrawlStats => typeof r !== "string");
  const totals = { items: all.reduce((a, r) => a + r.items, 0), priced: all.reduce((a, r) => a + r.priced, 0), itemsApi: all.find((r) => r.itemsApi)?.itemsApi ?? null };
  await recordCrawlRun({ started_at: startedAt, items: totals.items, priced: totals.priced, purged, errors: Object.values(results).filter((r) => typeof r === "string").length, detail: results }).catch(() => {});
  return Response.json({ sizes: sizes.length, totals, purged, alerts, lomadee: lm, results });
}
