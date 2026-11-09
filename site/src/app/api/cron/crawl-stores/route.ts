import { after } from "next/server";
import { getLomadeeConfig } from "@/lib/lomadee";
import { crawlStores } from "@/lib/storeCrawl";
import { isAdmin } from "@/lib/admin";
import { allSizes } from "@/lib/vehicles";
import { getSettings, setSettings } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";
const MAX_STEPS = 8; // 8 execuções encadeadas × ~10 medidas ≈ 80 medidas por disparo do cron

/** Crawl das lojas parceiras (PneuStore, Pneunet, PneuBest, Hipervarejo) em rodízio próprio, com cursor separado do ML.
 *  Cada execução varre medidas por ~45 s e, se ainda houver passos, dispara a próxima (self-chaining via after()):
 *  a função da Vercel tem 60 s, e 4 lojas × 100+ medidas não cabem numa só. ?step=N controla a cadeia; ?steps=1 roda uma vez. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (await isAdmin(req));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const cfg = await getLomadeeConfig();
  if (!cfg.key) return Response.json({ skipped: "sem API key do Lomadee" });
  const url = new URL(req.url);
  const step = Number(url.searchParams.get("step") || 1), steps = Number(url.searchParams.get("steps") || MAX_STEPS);
  const started = Date.now(); const hardStop = started + 45000;
  const all = allSizes();
  const cursor = Number((await getSettings(["site_stores_cursor"]).catch(() => ({} as Record<string, string>))).site_stores_cursor || 0) % all.length;
  const order = [...all.slice(cursor), ...all.slice(0, cursor)];
  const out: Record<string, unknown> = {}; let done = 0, items = 0;
  for (let i = 0; i < order.length && Date.now() < hardStop - 6000; i += 2) {
    await Promise.all(order.slice(i, i + 2).map(async (s) => {
      try { const r = await crawlStores(s, cfg, { shortenBudget: 20, deadline: Math.min(hardStop, Date.now() + 18000) }); items += r.items; out[s.canonical] = r.results.map((x) => `${x.store}:${x.items}${x.skipped ? ` (-${x.skipped} preço implausível)` : ""}${x.removed ? ` (${x.removed} sem estoque apagados)` : ""}${x.error ? ` (${x.error.slice(0, 40)})` : ""}`).join(" | "); }
      catch (e) { out[s.canonical] = String(e); }
    }));
    done = Math.min(order.length, i + 2);
  }
  await setSettings({ site_stores_cursor: String((cursor + done) % all.length) }).catch(() => {});
  const next = step < steps && done < all.length ? step + 1 : null;
  if (next) {
    // Próximo passo depois de responder; o token do cron/admin passa adiante para a cadeia se autenticar sozinha.
    const nextUrl = `${SITE}/api/cron/crawl-stores?step=${next}&steps=${steps}`;
    const headers: Record<string, string> = process.env.CRON_SECRET ? { authorization: `Bearer ${process.env.CRON_SECRET}` } : { authorization: `Bearer ${process.env.ADMIN_TOKEN || ""}` };
    after(async () => { try { await fetch(nextUrl, { headers, cache: "no-store", signal: AbortSignal.timeout(8000) }); } catch { /* a próxima execução já começou no servidor; o timeout aqui é só do cliente */ } });
  }
  return Response.json({ step, next, sizes: done, items, ms: Date.now() - started, detail: out });
}
