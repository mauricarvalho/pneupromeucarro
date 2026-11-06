// Lomadee (plataforma nova, 2026): ofertas de várias lojas (PneuStore, Magalu, Americanas…) já com link de afiliado.
// API: GET https://api.lomadee.com.br/affiliate/products?search=…&limit=100&page=N  (header x-api-key, escopo products:read)
//      POST https://api.lomadee.com.br/affiliate/shortener/url {organizationId, type:"Custom", url} (escopo shortener:write)
// Limite: 60 requisições por minuto por chave. Os itens entram em ml_items com prefixo "LM-" e o link em affiliate_links
// (store 'lomadee'); o resto do site não muda. A API antiga (api.lomadee.com/v3 com appToken+sourceId) foi desligada.
import { getSettings, upsertMlItems, upsertAffiliateLinks } from "./db";
import { parseTireSize, kitQuantity, type TireSize } from "./tireSize";
import { KNOWN } from "./brandTier";

const API = process.env.LOMADEE_API || "https://api.lomadee.com.br";

type LmProduct = {
  id?: string; _id?: string; name?: string; url?: string; organizationId?: string; available?: boolean; images?: { url?: string }[];
  options?: { id?: string; name?: string; available?: boolean; seller?: string; images?: { url?: string }[]; pricing?: { listPrice?: number; price?: number }[]; brands?: string[] }[];
};

export async function getLomadeeConfig() {
  const s = await getSettings(["aff_lomadee_apikey", "aff_lomadee_orgs", "aff_lomadee_mdasc"]).catch(() => ({} as Record<string, string>));
  return { key: (s.aff_lomadee_apikey || "").trim(), orgs: (s.aff_lomadee_orgs || "").split(",").map((x) => x.trim()).filter(Boolean), mdasc: (s.aff_lomadee_mdasc || "").trim(), source: "", token: "" };
}
export type LomadeeConfig = Awaited<ReturnType<typeof getLomadeeConfig>>;

const brandOf = (title: string) => { const t = title.toUpperCase(); return KNOWN.find((b) => new RegExp(`(^|[^A-Z])${b}([^A-Z]|$)`).test(t)) || null; };
const headers = (c: LomadeeConfig) => ({ "x-api-key": c.key, accept: "application/json" });

async function get<T>(c: LomadeeConfig, path: string, params: Record<string, string>): Promise<T> {
  const u = new URL(path, API); for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: headers(c), cache: "no-store", signal: AbortSignal.timeout(15000) });
  const text = await r.text();
  if (r.status === 429) throw new Error(`Lomadee 429: limite de 60 req/min; tente em ${r.headers.get("retry-after") || "60"} s`);
  if (!r.ok) throw new Error(`Lomadee ${r.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text) as T; } catch { throw new Error(`Lomadee: resposta não é JSON: ${text.slice(0, 120)}`); }
}

/** Encurta uma URL de produto com atribuição (só quando a API devolve a URL crua da loja). Devolve o primeiro short link ou null. */
export async function shorten(c: LomadeeConfig, organizationId: string, url: string): Promise<string | null> {
  const body: Record<string, string> = { organizationId, type: "Custom", url }; if (c.mdasc) body.mdasc = c.mdasc;
  const r = await fetch(new URL("/affiliate/shortener/url", API), { method: "POST", headers: { ...headers(c), "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!r.ok) return null;
  const j = (await r.json().catch(() => [])) as { shortUrls?: string[] }[];
  return (Array.isArray(j) ? j : []).flatMap((ch) => ch.shortUrls || [])[0] || null;
}

/** Busca os produtos da medida (até 3 páginas de 100), filtra pela medida exata e grava. Devolve diagnóstico para o admin. */
export async function crawlLomadee(size: TireSize, cfg?: LomadeeConfig, opts: { shortenBudget?: number } = {}) {
  const c = cfg || (await getLomadeeConfig());
  if (!c.key) return { found: 0, items: 0, note: "sem API key (Admin → Afiliados → Lomadee)" };
  // A busca é por texto no nome/descrição: "185/65R15" e "185/65 R15" cobrem os dois jeitos de escrever.
  const terms = [`${size.width}/${size.aspect}R${size.rim}`, `${size.width}/${size.aspect} R${size.rim}`];
  const seen = new Map<string, LmProduct>();
  let found = 0, pages = 0;
  for (const search of terms) {
    for (let page = 1; page <= 3; page++) {
      const j = await get<{ data?: LmProduct[]; count?: number }>(c, "/affiliate/products", { search, page: String(page), limit: "100", organizationIds: c.orgs.join(","), isAvailable: "true" });
      const data = j.data || []; found += data.length; pages++;
      for (const p of data) { const id = String(p.id || p._id || p.url || p.name || ""); if (id && !seen.has(id)) seen.set(id, p); }
      if (data.length < 100) break;
    }
  }
  let budget = opts.shortenBudget ?? 40, shortened = 0, rawLinks = 0;
  const rows: { item_id: string; size: string; title: string; brand: string | null; price: string; quantity: number; free_shipping: boolean; permalink: string; thumbnail: string | null; seller: string; sold: null }[] = [];
  for (const [id, p] of seen) {
    const title = String(p.name || "");
    const s = parseTireSize(title);
    if (!s || s.canonical !== size.canonical) continue; // só o que é da medida pedida
    const opt = (p.options || []).find((o) => o.available !== false && (o.pricing || []).some((x) => (x.price || 0) > 0)) || (p.options || [])[0];
    const cents = opt?.pricing?.find((x) => (x.price || 0) > 0)?.price || 0;
    if (!(cents > 0)) continue;
    let link = String(p.url || "");
    if (!/lmdee\.link|lomadee/i.test(link)) {
      // URL crua da loja: precisa passar pelo encurtador para ter atribuição. Orçamento por execução por causa do limite de 60/min.
      if (!link.startsWith("https://") || !p.organizationId || budget <= 0) { rawLinks++; continue; }
      const sh = await shorten(c, p.organizationId, link); budget--; if (!sh) { rawLinks++; continue; } link = sh; shortened++;
    }
    const seller = opt?.seller || (opt?.brands || [])[0] || "Loja parceira";
    rows.push({ item_id: `LM-${id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60), size: s.canonical, title, brand: brandOf(title), price: (cents / 100).toFixed(2), quantity: kitQuantity(title), free_shipping: false, permalink: link, thumbnail: p.images?.[0]?.url || opt?.images?.[0]?.url || null, seller, sold: null });
  }
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", rows.map((x) => ({ itemId: x.item_id, url: x.permalink })));
  return { found, pages, items: rows.length, shortened, rawLinks, stores: [...new Set(rows.map((x) => x.seller))], sample: [...seen.values()].slice(0, 2).map((p) => ({ name: p.name, url: p.url, price: p.options?.[0]?.pricing?.[0]?.price, seller: p.options?.[0]?.seller })) };
}
