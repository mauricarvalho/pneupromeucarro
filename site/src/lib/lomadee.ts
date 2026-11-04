// Lomadee: ofertas de várias lojas (PneuStore, Magalu, Americanas…) por palavra-chave, já com link de afiliado.
// API v3: GET https://api.lomadee.com/v3/{appToken}/offer/_search?sourceId=…&keyword=…&size=…
// Os itens entram em ml_items com prefixo "LM-" e o link vai para affiliate_links (store 'lomadee'); o resto do site não muda.
import { getSettings, upsertMlItems, upsertAffiliateLinks } from "./db";
import { parseTireSize, kitQuantity, type TireSize } from "./tireSize";
import { KNOWN } from "./brandTier";

type LmOffer = { id?: string | number; name?: string; link?: string; thumbnail?: string; price?: number | string; priceMin?: number; store?: { id?: number; name?: string; thumbnail?: string }; category?: { name?: string } };

export async function getLomadeeConfig() {
  const s = await getSettings(["aff_lomadee_source", "aff_lomadee_key", "aff_lomadee_stores"]).catch(() => ({} as Record<string, string>));
  return { source: s.aff_lomadee_source || "", token: s.aff_lomadee_key || "", stores: (s.aff_lomadee_stores || "").split(",").map((x) => x.trim()).filter(Boolean) };
}

const brandOf = (title: string) => { const t = title.toUpperCase(); return KNOWN.find((b) => new RegExp(`(^|[^A-Z])${b}([^A-Z]|$)`).test(t)) || null; };

/** Busca ofertas da medida. Devolve contagem e uma amostra bruta para diagnóstico. */
export async function crawlLomadee(size: TireSize, cfg?: Awaited<ReturnType<typeof getLomadeeConfig>>) {
  const c = cfg || (await getLomadeeConfig());
  if (!c.token || !c.source) return { found: 0, items: 0, note: "sem app token/source id" };
  const kw = `pneu ${size.width}/${size.aspect} R${size.rim}`;
  const u = new URL(`https://api.lomadee.com/v3/${c.token}/offer/_search`);
  u.searchParams.set("sourceId", c.source); u.searchParams.set("keyword", kw); u.searchParams.set("size", "100");
  if (c.stores.length) u.searchParams.set("storeId", c.stores.join(","));
  const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const text = await r.text();
  if (!r.ok) throw new Error(`Lomadee ${r.status}: ${text.slice(0, 200)}`);
  let j: { offers?: LmOffer[]; requestInfo?: { status?: string; message?: string } } = {};
  try { j = JSON.parse(text); } catch { throw new Error(`Lomadee: resposta não é JSON: ${text.slice(0, 120)}`); }
  const offers = j.offers || [];
  const rows = offers.flatMap((o) => {
    const title = String(o.name || "");
    const s = parseTireSize(title);
    if (!s || s.canonical !== size.canonical || !o.link) return []; // só o que é da medida pedida
    const price = Number(o.price ?? o.priceMin ?? 0);
    if (!(price > 0)) return [];
    return [{ item_id: `LM-${o.store?.id ?? "x"}-${o.id ?? title.slice(0, 40)}`.replace(/[^A-Za-z0-9-]/g, ""), size: s.canonical, title, brand: brandOf(title), price: price.toFixed(2), quantity: kitQuantity(title), free_shipping: false, permalink: String(o.link), thumbnail: o.thumbnail || null, seller: o.store?.name || "Loja parceira", sold: null }];
  });
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", rows.map((x) => ({ itemId: x.item_id, url: x.permalink })));
  return { found: offers.length, items: rows.length, stores: [...new Set(rows.map((x) => x.seller))], sample: offers.slice(0, 2).map((o) => ({ name: o.name, price: o.price, store: o.store?.name })), status: j.requestInfo?.status, note: j.requestInfo?.message };
}
