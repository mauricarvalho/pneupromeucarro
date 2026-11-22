import { crawlML, type CrawlStats } from "@/lib/ml";
import { getLomadeeConfig } from "@/lib/lomadee";
import { after } from "next/server";
import { isAdmin } from "@/lib/admin";
import { allSizes } from "@/lib/vehicles";
import { dueAlerts, markNotified, purgeHistory, purgeStaleItems, recordCrawlRun, getSettings, setSettings, minPriceBySize, cheapestBySize, sizeAvg30, purgeOldClicks } from "@/lib/db";
import { canonicalModel } from "@/lib/models";
import { sellerName } from "@/lib/brandTier";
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
  const allS = allSizes();
  // Rodízio com orçamento de tempo: começa de onde a última execução parou e avança até ~40 s; com 2 crons/dia todas as medidas
  // são revisitadas a cada 1–2 dias (anúncios só expiram após 7 dias sem serem vistos).
  const cursor = Number((await getSettings(["site_crawl_cursor"]).catch(() => ({} as Record<string, string>))).site_crawl_cursor || 0) % allS.length;
  // Medidas sem nenhum anúncio (recém-adicionadas à base) vão na frente, fora do rodízio; ?only=new limita a elas (botão do admin).
  const have = await minPriceBySize().catch(() => ({} as Record<string, { n: number }>));
  const fresh = allS.filter((s) => !have[s.canonical]);
  const onlyNew = new URL(req.url).searchParams.get("only") === "new";
  const rot = [...allS.slice(cursor), ...allS.slice(0, cursor)].filter((s) => have[s.canonical]);
  const sizes = onlyNew ? fresh : [...fresh, ...rot];
  const results: Record<string, CrawlStats | string> = {};
  let done = 0;
  const lmCfg = await getLomadeeConfig();
  // Com lojas parceiras configuradas, o ML fica com 30 s e as lojas com o resto até ~50 s (função de 60 s).
  const budgetMs = (Number(process.env.CRAWL_BUDGET_SEC) || 40) * 1000;
  for (let i = 0; i < sizes.length && Date.now() - startedAt.getTime() < budgetMs; i += 5) {
    await Promise.all(sizes.slice(i, i + 5).map(async (s) => {
      try { results[s.canonical] = await crawlML(s); } catch (e) { results[s.canonical] = String(e); }
    }));
    done = Math.min(sizes.length, i + 5);
  }
  if (!onlyNew) await setSettings({ site_crawl_cursor: String((cursor + Math.max(0, done - fresh.length)) % allS.length) }).catch(() => {});
  // Lojas parceiras (PneuStore, Pneunet, PneuBest, Hipervarejo) rodam em /api/cron/crawl-stores, com rodízio próprio e
  // execuções encadeadas; aqui só disparamos a cadeia depois de responder (a função tem 60 s e o ML já usa ~40).
  const lm: Record<string, unknown> = {};
  if (lmCfg.key && !onlyNew) {
    const headers: Record<string, string> = process.env.CRON_SECRET ? { authorization: `Bearer ${process.env.CRON_SECRET}` } : { authorization: `Bearer ${process.env.ADMIN_TOKEN || ""}` };
    after(async () => { try { await fetch(`${SITE}/api/cron/crawl-stores?step=1`, { headers, cache: "no-store", signal: AbortSignal.timeout(8000) }); } catch { /* cadeia já iniciada */ } });
    lm.stores = "cadeia iniciada em /api/cron/crawl-stores";
  }
  const purged = await purgeStaleItems().catch(() => 0);
  await purgeOldClicks().catch(() => {});
  await purgeHistory().catch(() => {}); // histórico de anúncios que já saíram + tentativas de login antigas
  // Alertas de preço: avisa quem pediu e cuja medida ficou abaixo do alvo.
  let alerts = 0;
  try {
    const due = await dueAlerts();
    const sent: number[] = [];
    const cheap = due.length ? await cheapestBySize().catch(() => ({} as Awaited<ReturnType<typeof cheapestBySize>>)) : {};
    for (const a of due) {
      const slug = a.size.toLowerCase().replace(/[/ ]+/g, "-");
      const c = cheap[a.size]; const m = c ? canonicalModel(c.brand, c.title) : null; const avg = await sizeAvg30(a.size).catch(() => null);
      const extra = { brand: c?.brand ? c.brand.charAt(0) + c.brand.slice(1).toLowerCase() : null, model: m?.model || null, seller: c ? sellerName(c.seller) : null, avg: avg?.avg || null, n: c?.n || null };
      if (await sendEmail(a.email, `Pneu ${a.size} baixou: ${Number(a.min).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por pneu`, dealHtml(SITE, a.size, a.min, slug, a.token, extra))) sent.push(a.id);
    }
    await markNotified(sent);
    alerts = sent.length;
  } catch (e) { console.warn("alertas", e); }
  const all = Object.values(results).filter((r): r is CrawlStats => typeof r !== "string");
  const totals = { items: all.reduce((a, r) => a + r.items, 0), priced: all.reduce((a, r) => a + r.priced, 0), itemsApi: all.find((r) => r.itemsApi)?.itemsApi ?? null };
  await recordCrawlRun({ started_at: startedAt, items: totals.items, priced: totals.priced, purged, errors: Object.values(results).filter((r) => typeof r === "string").length, detail: results }).catch(() => {});
  return Response.json({ sizes: sizes.length, totals, purged, alerts, lomadee: lm, results });
}
