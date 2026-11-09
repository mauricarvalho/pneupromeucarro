import { isAdmin } from "@/lib/admin";
import { fetchText, pneustoreCard } from "@/lib/storeCrawl";
import { sql } from "@/lib/db";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Diagnóstico de um anúncio da PneuStore: busca a listagem da medida (de dentro da Vercel, que a loja aceita), acha o card pelo id,
 *  mostra o HTML cru do card, o que o parser decidiu e a linha que está no banco.
 *  GET ?size=275/70R18&id=16000482   (id = número no fim da URL do produto). */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const u = new URL(req.url);
  const size = (u.searchParams.get("size") || "").replace(/\s+/g, ""); const id = (u.searchParams.get("id") || "").replace(/\D/g, "");
  if (!/^\d{3}\/\d{2,3}R\d{2}$/i.test(size) || !id) return Response.json({ erro: "use ?size=275/70R18&id=16000482" }, { status: 400 });
  const db = sql();
  const row = db ? await db`SELECT item_id, size, price, quantity, seen_at, title FROM ml_items WHERE item_id = ${`LS-pneustore-${id}`}` : [];
  const out: Record<string, unknown> = { banco: row[0] || "não está no banco" };
  for (let page = 1; page <= 4; page++) {
    let html = "";
    try { html = await fetchText(`https://www.pneustore.com.br/todos?title=${encodeURIComponent(size)}&page=${page}&pageSize=30&sortBy=Relevance`); } catch (e) { out[`pagina${page}`] = String(e); break; }
    const parts = html.split(/<a\s+[^>]*href="(?=\/pneu-)/).slice(1);
    const withBuy = parts.filter((x) => x.includes("Comprar")).length;
    const hit = parts.find((p) => new RegExp(`^/pneu-[^"]*?-${id}"`).test(p));
    out[`pagina${page}`] = { cards: parts.length, comBotaoComprar: withBuy, achou: !!hit };
    if (hit) {
      out.parser = pneustoreCard(hit, parts.length > 0 && withBuy >= parts.length / 3);
      out.cardHtml = hit.slice(0, 3000);
      out.indisponivelNoTexto = /indispon[ií]vel|esgotad|avise[- ]?me|sem estoque|fora de estoque/i.test(hit.slice(0, 4000));
      break;
    }
    if (parts.length < 30) break;
  }
  if (!out.cardHtml) out.aviso = "o card não está na listagem da medida (a loja pode ter tirado o item da busca)";
  return Response.json(out);
}
