// Lomadee (plataforma nova, 2026): ofertas de várias lojas (PneuStore, Magalu, Americanas…) já com link de afiliado.
// API: GET https://api.lomadee.com.br/affiliate/products?search=…&limit=100&page=N  (header x-api-key, escopo products:read)
//      POST https://api.lomadee.com.br/affiliate/shortener/url {organizationId, type:"Custom", url} (escopo shortener:write)
// Limite: 60 requisições por minuto por chave. Os itens entram em ml_items com prefixo "LM-" e o link em affiliate_links
// (store 'lomadee'); o resto do site não muda. A API antiga (api.lomadee.com/v3 com appToken+sourceId) foi desligada.
import { getSettings, upsertMlItems, upsertAffiliateLinks } from "./db";
import { parseTireSize, kitQuantity, type TireSize } from "./tireSize";
import { resolveBrand, isNotNewTire } from "./brandDict";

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

/** Nome da loja a partir do domínio quando a API não traz seller: magazinemateus.com.br → "Magazine Mateus". */
const STORE_NAMES: Record<string, string> = { pneustore: "PneuStore", magazineluiza: "Magazine Luiza", magazinemateus: "Magazine Mateus", americanas: "Americanas", casasbahia: "Casas Bahia", pontofrio: "Ponto", extra: "Extra", carrefour: "Carrefour", shoptime: "Shoptime", submarino: "Submarino", pneusonline: "Pneus Online", kabum: "KaBuM!", amazon: "Amazon", leroymerlin: "Leroy Merlin" };
function sellerFromUrl(u: string) { try { const h = new URL(u).hostname.replace(/^www\./, ""); const key = h.split(".")[0].toLowerCase(); return STORE_NAMES[key] || key.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); } catch { return ""; } }
const brandOf = (t: string) => resolveBrand(t);
let lastShortenError = "";
export const lastShortenErrorText = () => lastShortenError;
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
/** Tipos que o encurtador aceita. O painel manda "Product" para link de produto (visto na mutation BatchShortenUrl do
 *  link-generator); "Custom" exige aprovação da loja para URL livre, por isso é só o plano B. */
const SHORTEN_TYPES = ["Product", "Custom"] as const;
export const shortenTypesTried: Record<string, string> = {}; // org → tipo que funcionou (diagnóstico no admin)
export async function shorten(c: LomadeeConfig, organizationId: string, url: string, featureIds: string[] = [], types: readonly string[] = SHORTEN_TYPES): Promise<string | null> {
  const errs: string[] = [];
  // "url can only be used with Custom link type": nos outros tipos o produto é identificado por featureId. A API devolve
  // dois ids por produto (_id do Mongo e id numérico da loja); tentamos cada um até um aceitar.
  const attempts = types.flatMap((type) => type === "Custom" || type === "BrandPage" || type === "Home" ? [{ type, featureId: "" }] : featureIds.filter(Boolean).map((featureId) => ({ type, featureId })));
  for (const { type, featureId } of attempts) {
    const body: Record<string, string> = type === "Custom" ? { organizationId, type, url } : featureId ? { organizationId, type, featureId } : { organizationId, type }; if (c.mdasc) body.mdasc = c.mdasc;
    const r = await fetch(new URL("/affiliate/shortener/url", API), { method: "POST", headers: { ...headers(c), "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const text = await r.text();
    if (!r.ok) { errs.push(`${type}${featureId ? `(${featureId})` : ""} ${r.status}: ${text.slice(0, 160)}`); if (r.status === 429) break; continue; }
    let j: unknown = []; try { j = JSON.parse(text); } catch { errs.push(`${type}: resposta não é JSON: ${text.slice(0, 80)}`); continue; }
    const arr = (Array.isArray(j) ? j : (j as { data?: unknown[] })?.data || []) as { shortUrls?: string[]; shortUrl?: string; message?: string }[];
    const short = arr.flatMap((ch) => ch.shortUrls || (ch.shortUrl ? [ch.shortUrl] : []))[0] || null;
    if (short) { shortenTypesTried[organizationId] = type; return short; }
    errs.push(`${type}: ${arr.map((ch) => ch.message).filter(Boolean).join("; ") || `sem shortUrls em ${text.slice(0, 120)}`}`);
  }
  lastShortenError = errs.join(" | ");
  return null;
}

/** Busca os produtos da medida (até 3 páginas de 100), filtra pela medida exata e grava. Devolve diagnóstico para o admin. */
export async function crawlLomadee(size: TireSize, cfg?: LomadeeConfig, opts: { shortenBudget?: number } = {}) {
  const c = cfg || (await getLomadeeConfig());
  if (!c.key) return { found: 0, items: 0, note: "sem API key (Admin → Afiliados → Lomadee)" };
  // Sem lista manual de lojas, usa só as lojas de pneu já aprovadas para o canal: evita gastar páginas e encurtador com
  // anunciantes que recusam link (ex.: Magazine Mateus, que nem aparece em /affiliate/brands).
  const tireOrgs = c.orgs.length ? c.orgs : await approvedTireOrgs(c);
  if (!tireOrgs.length) return { found: 0, items: 0, note: "nenhuma loja de pneu aprovada no Lomadee (Admin → Afiliados → Lomadee → Marcas)" };
  // A busca é por texto no nome/descrição: "185/65R15" e "185/65 R15" cobrem os dois jeitos de escrever.
  const terms = [`${size.width}/${size.aspect}R${size.rim}`, `${size.width}/${size.aspect} R${size.rim}`];
  const seen = new Map<string, LmProduct>();
  let found = 0, pages = 0;
  for (const search of terms) {
    for (let page = 1; page <= 3; page++) {
      const j = await get<{ data?: LmProduct[]; count?: number }>(c, "/affiliate/products", { search, page: String(page), limit: "100", organizationIds: tireOrgs.join(","), isAvailable: "true" });
      const data = j.data || []; found += data.length; pages++;
      for (const p of data) { const id = String(p.id || p._id || p.url || p.name || ""); if (id && !seen.has(id)) seen.set(id, p); }
      if (data.length < 100) break;
    }
  }
  let budget = opts.shortenBudget ?? 40, shortened = 0, rawLinks = 0, matched = 0; lastShortenError = "";
  const blockedOrgs = new Set<string>(); // lojas sem aprovação: não gastar orçamento do encurtador com elas nesta execução
  const rows: { item_id: string; size: string; title: string; brand: string | null; price: string; quantity: number; free_shipping: boolean; permalink: string; thumbnail: string | null; seller: string; sold: null }[] = [];
  for (const [id, p] of seen) {
    const title = String(p.name || "");
    const s = parseTireSize(title);
    if (!s || s.canonical !== size.canonical || isNotNewTire(title)) continue; // só pneu novo da medida pedida
    matched++;
    const opt = (p.options || []).find((o) => o.available !== false && (o.pricing || []).some((x) => (x.price || 0) > 0)) || (p.options || [])[0];
    const raw = Number(opt?.pricing?.find((x) => (x.price || 0) > 0)?.price || 0);
    const price = Number.isInteger(raw) && raw >= 2000 ? raw / 100 : raw; // a doc fala em centavos; na prática vem em reais com decimais
    if (!(price > 0)) continue;
    let link = String(p.url || "");
    if (!/lmdee\.link|lomadee/i.test(link)) {
      // URL crua da loja: precisa passar pelo encurtador para ter atribuição. Orçamento por execução por causa do limite de 60/min.
      if (!link.startsWith("https://") || !p.organizationId || budget <= 0 || blockedOrgs.has(p.organizationId)) { rawLinks++; continue; }
      const sh = await shorten(c, p.organizationId, link, [String(p._id || ""), String(p.id || "")]); budget--;
      if (!sh) { rawLinks++; if (/approval/i.test(lastShortenError)) blockedOrgs.add(p.organizationId); continue; }
      link = sh; shortened++;
    }
    const seller = opt?.seller || sellerFromUrl(String(p.url || "")) || "Loja parceira";
    rows.push({ item_id: `LM-${id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60), size: s.canonical, title, brand: brandOf(title), price: price.toFixed(2), quantity: kitQuantity(title), free_shipping: false, permalink: link, thumbnail: p.images?.[0]?.url || opt?.images?.[0]?.url || null, seller, sold: null });
  }
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", rows.map((x) => ({ itemId: x.item_id, url: x.permalink })));
  const hosts: Record<string, number> = {};
  for (const p of seen.values()) { try { const h = new URL(String(p.url || "")).hostname.replace(/^www\./, ""); hosts[h] = (hosts[h] || 0) + 1; } catch { /* sem url */ } }
  return { orgs: tireOrgs, found, pages, matched, items: rows.length, shortened, rawLinks, blockedOrgs: [...blockedOrgs], shortenError: lastShortenError || undefined, shortenTypes: { ...shortenTypesTried }, hosts, stores: [...new Set(rows.map((x) => x.seller))], sample: [...seen.values()].slice(0, 2).map((p) => ({ id: p.id, _id: p._id, keys: Object.keys(p).join(","), name: p.name, url: p.url, price: p.options?.[0]?.pricing?.[0]?.price, seller: p.options?.[0]?.seller })) };
}

export type LmBrand = { id: string; name: string; slug?: string; site?: string; segment?: string; logo?: string; commission?: { value?: number; transfer?: number }; network?: { active?: boolean; isPublic?: boolean }; channels?: { id?: string; name?: string; availableChannel?: boolean; shortUrls?: string[]; message?: string }[] };
/** Lista marcas/lojas do Lomadee (paginado de 20) com o estado do canal: se há `message` de aprovação, ainda não estamos afiliados. */
export async function listBrands(c: LomadeeConfig, search = "", maxPages = 10): Promise<LmBrand[]> {
  const out: LmBrand[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const j = await get<{ data?: LmBrand[]; pagination?: { totalPages?: number } }>(c, "/affiliate/brands", { search, page: String(page), limit: "20" });
    out.push(...(j.data || []));
    if (!j.data?.length || page >= (j.pagination?.totalPages || 1)) break;
  }
  return out;
}

/** Sondagem: para um termo, quantos produtos vêm no total e por org (1 página de 100), com um exemplo por org. Diagnóstico do admin. */
export async function probeProducts(c: LomadeeConfig, search: string) {
  const perOrg: Record<string, { n: number; host: string; example: string }> = {};
  const run = async (orgIds: string) => {
    const j = await get<{ data?: LmProduct[]; count?: number; total?: number; pagination?: unknown }>(c, "/affiliate/products", { search, page: "1", limit: "100", organizationIds: orgIds, isAvailable: "true" });
    for (const p of j.data || []) {
      const o = String(p.organizationId || "?"); let host = ""; try { host = new URL(String(p.url)).hostname.replace(/^www\./, ""); } catch { /* sem url */ }
      const e = perOrg[o] || { n: 0, host, example: String(p.name || "") }; e.n++; perOrg[o] = e;
    }
    return { got: (j.data || []).length, count: j.count ?? j.total ?? null, pagination: j.pagination ?? null };
  };
  const all = await run("");
  const byOrg: Record<string, unknown> = {};
  for (const o of c.orgs) byOrg[o] = await run(o).catch((e) => ({ error: String((e as Error).message) }));
  return { search, all, byOrg, perOrg };
}

let tireOrgsCache: { at: number; ids: string[] } | null = null;
/** Lojas aprovadas (sem `message` de aprovação) que vendem pneu: segmento "pneu" ou nome/site com "pneu". Cache de 1 h por instância. */
export async function approvedTireOrgs(c: LomadeeConfig): Promise<string[]> {
  if (tireOrgsCache && Date.now() - tireOrgsCache.at < 3600_000) return tireOrgsCache.ids;
  const brands = await listBrands(c, "", 10);
  const ids = brands.filter((b) => {
    const ch = b.channels || []; const ok = ch.length > 0 && !ch.some((x) => x.message); // mesmo critério de "aprovada" do admin
    const txt = `${b.name || ""} ${b.site || ""} ${b.segment || ""}`;
    return ok && /pneu|tire|hipervarejo/i.test(txt);
  }).map((b) => b.id);
  tireOrgsCache = { at: Date.now(), ids };
  return ids;
}

/** Links gerados no painel (type Product, que a API pública não tem): recebe {nome → lmdee.link}, busca o feed da medida e grava os
 *  produtos cujo nome casa. Nome normalizado (maiúsculas, sem acento/pontuação) porque o painel e o feed diferem em detalhes. */
export async function attachPanelLinks(size: TireSize, links: { name: string; url: string }[], cfg?: LomadeeConfig) {
  const c = cfg || (await getLomadeeConfig());
  if (!c.key) return { error: "sem API key" };
  const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  const byName = new Map(links.filter((l) => /^https:\/\/(lmdee\.link|compre\.vc|acesse\.vc)\//.test(l.url)).map((l) => [key(l.name), l.url]));
  const terms = [`${size.width}/${size.aspect}R${size.rim}`, `${size.width}/${size.aspect} R${size.rim}`];
  const seen = new Map<string, LmProduct>();
  for (const search of terms) for (let page = 1; page <= 3; page++) {
    const j = await get<{ data?: LmProduct[] }>(c, "/affiliate/products", { search, page: String(page), limit: "100", isAvailable: "true" });
    for (const p of j.data || []) { const id = String(p.id || p._id || ""); if (id && !seen.has(id)) seen.set(id, p); }
    if ((j.data || []).length < 100) break;
  }
  const rows: Parameters<typeof upsertMlItems>[0] = []; const unmatched: string[] = [];
  for (const p of seen.values()) {
    const title = String(p.name || ""); const s = parseTireSize(title);
    if (!s || s.canonical !== size.canonical || isNotNewTire(title)) continue;
    const link = byName.get(key(title)); if (!link) { unmatched.push(title); continue; }
    const opt = (p.options || []).find((o) => o.available !== false && (o.pricing || []).some((x) => (x.price || 0) > 0)) || (p.options || [])[0];
    const raw = Number(opt?.pricing?.find((x) => (x.price || 0) > 0)?.price || 0); const price = Number.isInteger(raw) && raw >= 2000 ? raw / 100 : raw;
    if (!(price > 0)) continue;
    rows.push({ item_id: `LM-${p.id || p._id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60), size: s.canonical, title, brand: brandOf(title), price: price.toFixed(2), quantity: kitQuantity(title), free_shipping: false, permalink: String(p.url || ""), thumbnail: p.images?.[0]?.url || opt?.images?.[0]?.url || null, seller: opt?.seller || sellerFromUrl(String(p.url || "")) || "Loja parceira", sold: null });
  }
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", rows.map((r) => ({ itemId: r.item_id, url: byName.get(key(r.title))! })));
  return { feed: seen.size, received: links.length, saved: rows.length, unmatched: unmatched.slice(0, 10), unmatchedCount: unmatched.length };
}

/** Versão em lote de attachPanelLinks: puxa o feed uma vez ("pneu", até 8 páginas de 100) e casa todos os links pelo nome. */
export async function attachPanelLinksBulk(links: { name: string; url: string }[], cfg?: LomadeeConfig) {
  const c = cfg || (await getLomadeeConfig());
  if (!c.key) return { error: "sem API key" };
  const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  const byName = new Map(links.filter((l) => /^https:\/\/(lmdee\.link|compre\.vc|acesse\.vc)\//.test(l.url)).map((l) => [key(l.name), l.url]));
  const seen = new Map<string, LmProduct>(); let pages = 0;
  for (const search of ["pneu aro", "pneu"]) {
    for (let page = 1; page <= 8; page++) {
      const j = await get<{ data?: LmProduct[] }>(c, "/affiliate/products", { search, page: String(page), limit: "100", isAvailable: "true" }); pages++;
      for (const p of j.data || []) { const id = String(p.id || p._id || ""); if (id && !seen.has(id)) seen.set(id, p); }
      if ((j.data || []).length < 100) break;
    }
    if ([...seen.values()].filter((p) => byName.has(key(String(p.name || "")))).length >= byName.size * 0.9) break; // já casou quase tudo
  }
  const rows: Parameters<typeof upsertMlItems>[0] = []; const matchedKeys = new Set<string>();
  for (const p of seen.values()) {
    const title = String(p.name || ""); const k = key(title); const link = byName.get(k); if (!link) continue;
    const s = parseTireSize(title); if (!s || isNotNewTire(title)) continue;
    const opt = (p.options || []).find((o) => o.available !== false && (o.pricing || []).some((x) => (x.price || 0) > 0)) || (p.options || [])[0];
    const raw = Number(opt?.pricing?.find((x) => (x.price || 0) > 0)?.price || 0); const price = Number.isInteger(raw) && raw >= 2000 ? raw / 100 : raw;
    if (!(price > 0)) continue;
    matchedKeys.add(k);
    rows.push({ item_id: `LM-${p.id || p._id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60), size: s.canonical, title, brand: brandOf(title), price: price.toFixed(2), quantity: kitQuantity(title), free_shipping: false, permalink: String(p.url || ""), thumbnail: p.images?.[0]?.url || opt?.images?.[0]?.url || null, seller: opt?.seller || sellerFromUrl(String(p.url || "")) || "Loja parceira", sold: null });
  }
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", rows.map((r) => ({ itemId: r.item_id, url: byName.get(key(r.title))! })));
  const unmatched = [...byName.keys()].filter((k) => !matchedKeys.has(k));
  return { feed: seen.size, pages, received: links.length, saved: rows.length, sizes: new Set(rows.map((r) => r.size)).size, unmatchedCount: unmatched.length, unmatched: unmatched.slice(0, 8) };
}

/** Pedidos/comissões do Lomadee (GET /affiliate/orders, escopo orders:read). `from`/`to` em YYYY-MM-DD. Pagina até 10 páginas de 100.
 *  A API não traz o nome da loja, só organizationId; resolvemos pelo cache de marcas aprovadas. */
export type LmOrder = { id: string; orderId?: string; status: string; value: number; createdAt: string; commission: number; commissionStatus?: string; organizationId?: string; mdasc?: string; items?: { id?: string; name?: string; quantity?: number; price?: number }[] };
export async function lomadeeOrders(c: LomadeeConfig, from: string, to: string): Promise<{ orders: LmOrder[]; total: number; byStatus: Record<string, { n: number; value: number; commission: number }>; stores: Record<string, string>; error?: string }> {
  const empty = { orders: [] as LmOrder[], total: 0, byStatus: {} as Record<string, { n: number; value: number; commission: number }>, stores: {} as Record<string, string> };
  if (!c.key) return { ...empty, error: "sem API key" };
  const orders: LmOrder[] = []; let total = 0;
  try {
    for (let page = 1; page <= 10; page++) {
      const j = await get<{ data?: LmOrder[]; meta?: { total?: number; totalPages?: number } }>(c, "/affiliate/orders", { from, to, page: String(page), limit: "100" });
      orders.push(...(j.data || [])); total = j.meta?.total ?? orders.length;
      if (!j.data?.length || page >= (j.meta?.totalPages || 1)) break;
    }
  } catch (e) {
    const m = String((e as Error).message);
    return { ...empty, error: /403/.test(m) ? "a API key não tem o escopo orders:read — crie uma chave nova no painel Lomadee com esse escopo" : m };
  }
  const byStatus: Record<string, { n: number; value: number; commission: number }> = {};
  for (const o of orders) { const k = (o.commissionStatus || o.status || "?").toLowerCase(); const s = byStatus[k] ||= { n: 0, value: 0, commission: 0 }; s.n++; s.value += Number(o.value) || 0; s.commission += Number(o.commission) || 0; }
  const stores: Record<string, string> = {};
  try { const brands = await listBrands(c, "", 20); for (const b of brands) stores[b.id] = b.name; } catch { /* nome fica como id */ }
  return { orders: orders.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")), total, byStatus, stores };
}
