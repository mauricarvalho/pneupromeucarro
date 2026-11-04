import { allPricedItems } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Busca de anúncios para curadoria manual: título, marca, vendedor, medida ou item_id. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  if (q.length < 2) return Response.json({ items: [] });
  const terms = q.split(/\s+/).filter(Boolean);
  const rows = (await allPricedItems()).filter((r) => { const hay = `${r.title} ${r.brand || ""} ${r.seller || ""} ${r.size} ${r.item_id}`.toLowerCase(); return terms.every((t) => hay.includes(t)); });
  const qty = (r: { quantity: number; qty_override: number | null }) => r.qty_override || r.quantity;
  rows.sort((a, b) => Number(a.price) / qty(a) - Number(b.price) / qty(b));
  return Response.json({ items: rows.slice(0, 40).map((r) => ({ item_id: r.item_id, title: r.title, brand: r.brand, seller: r.seller, size: r.size, price: Number(r.price), quantity: qty(r), unit: Number(r.price) / qty(r), corrected: !!r.qty_override, thumb: r.thumbnail, url: r.url || r.permalink, hidden: r.hidden, reviewed: r.reviewed })) });
}
