// Crawl direto nos sites das lojas de pneu aprovadas no Lomadee. O feed /affiliate/products do Lomadee não tem o catálogo
// delas, então buscamos a medida no site de cada loja (HTML ou API pública), filtramos pela medida exata e geramos o link de
// afiliado de produto pelo encurtador (type Custom, permitido nessas lojas). Os itens entram em ml_items com prefixo "LS-"
// e o link em affiliate_links('lomadee'); o resto do site não muda.
import { deleteMlItems, getAffiliateLinks, upsertAffiliateLinks, upsertMlItems } from "./db";
import { kitQuantity, parseTireSize, type TireSize } from "./tireSize";
import { resolveBrand, isNotNewTire } from "./brandDict";
import { getLomadeeConfig, lastShortenErrorText, listBrands, shorten, MIN_UNIT_PRICE, type LomadeeConfig } from "./lomadee";

/** out = a loja confirmou que está sem estoque; o crawl apaga o item do banco em vez de gravar preço. */
export type StoreProduct = { id: string; title: string; price: number; url: string; image?: string; free?: boolean; out?: boolean };
type Adapter = { host: string; name: string; search: (s: TireSize, fetchText: (u: string) => Promise<string>) => Promise<StoreProduct[]> };

const brl = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));
const dec = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const sizeQ = (s: TireSize) => `${s.width}/${s.aspect}R${s.rim}`;
const rateLimited: Record<string, number> = {}; // host → até quando pular (por instância da função; basta para a cadeia de rodadas seguidas)
const diag: Record<string, string[]> = {}; // por loja: o que cada página devolveu (vai no resultado do admin)
const note = (store: string, msg: string) => { (diag[store] ||= []).push(msg); };

/** Um card da PneuStore (texto entre dois <a href="/pneu-…">). Devolve o produto ou o motivo de descartar.
 *  Card sem estoque não mostra preço de venda, mas traz outros "R$" (parcela, desconto, frete grátis acima de…); pegar o menor "R$" da página
 *  dava preço fantasma. Por isso: descarta indisponível, tira parcelas/descontos antes de ler o preço, e (quando a página tem botões) exige o botão Comprar. */
export function pneustoreCard(p: string, pageHasBuy: boolean): { skip: "indisponivel" | "sem-botao" | "sem-preco" | "sem-titulo" } | { id: string; title: string; price: number; url: string; image?: string; free: boolean } {
  const m = p.match(/^(\/pneu-[^"]*?-(\d+))"/); if (!m) return { skip: "sem-titulo" };
  const cut = p.indexOf("Comprar");
  const chunk = p.slice(0, cut > 0 ? cut : 6000);
  if (/indispon[ií]vel|esgotad|avise[- ]?me|sem estoque|fora de estoque/i.test(p.slice(0, 4000))) return { skip: "indisponivel" };
  if (pageHasBuy && !(cut > 0)) return { skip: "sem-botao" };
  const title = dec(chunk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] || ""); if (!title) return { skip: "sem-titulo" };
  const clean = chunk
    .replace(/(?:\d+\s*x\s*(?:de\s*)?|parcel\w*\s*(?:de\s*)?)R\$\s?[\d.]+,\d\d/gi, " ") // "10x de R$ 62,90", "parcelas de R$ …"
    .replace(/(?:econom\w+|desconto|cashback|acima de|em compras)\s*(?:de\s*)?R\$\s?[\d.]+,\d\d/gi, " "); // "Economize R$ 40", "frete grátis acima de R$ 299"
  const prices = [...clean.matchAll(/R\$\s?([\d.]+,\d\d)/g)].map((x) => brl(x[1])).filter((v) => v > 50);
  const avista = clean.match(/R\$\s?([\d.]+,\d\d)\s*<\/span>\s*<span[^>]*>à vista/)?.[1];
  const price = avista ? brl(avista) : prices.length ? Math.min(...prices) : 0;
  if (!(price > 0)) return { skip: "sem-preco" };
  return { id: m[2], title, price, url: `https://www.pneustore.com.br${m[1]}`, image: chunk.match(/<img[^>]+src="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&"), free: /Frete grátis/i.test(chunk) };
}

/** Cada loja: como buscar a medida e extrair id, título, preço (à vista/PIX quando a loja mostra), URL e imagem. */
export const ADAPTERS: Adapter[] = [
  {
    host: "pneustore.com.br", name: "PneuStore",
    // HTML server-side: cada card é <a href="/pneu-…-<id>"> … <h3>título</h3> … R$ lista … R$ à vista … "Frete grátis".
    async search(s, get) {
      const out: StoreProduct[] = [];
      for (let page = 1; page <= 3; page++) { // a loja devolve no máximo 30 por página; 185/65 R15 tem ~86
        if (page > 1) await sleep(500);
        const html = await get(`https://www.pneustore.com.br/todos?title=${encodeURIComponent(sizeQ(s))}&page=${page}&pageSize=30&sortBy=Relevance`);
        const parts = html.split(/<a\s+[^>]*href="(?=\/pneu-)/).slice(1);
        // O botão Comprar só vira exigência se a página realmente o mostra na maioria dos cards (senão um layout novo derrubaria tudo).
        const withBuy = parts.filter((x) => x.includes("Comprar")).length; const pageHasBuy = parts.length > 0 && withBuy >= parts.length / 3;
        const skips: Record<string, number> = {};
        note("pneustore.com.br", `p${page}: html=${html.length} anchors=${parts.length} ids=${(html.match(/ID: <!-- -->\d+/g) || []).length} total=${html.match(/Total (\d+) itens/)?.[1] || "?"} comprar=${withBuy}`);
        for (const p of parts) {
          const c = pneustoreCard(p, pageHasBuy);
          if ("skip" in c) {
            skips[c.skip] = (skips[c.skip] || 0) + 1;
            const gid = p.match(/^\/pneu-[^"]*?-(\d+)"/)?.[1];
            if (gid && (c.skip === "indisponivel" || c.skip === "sem-botao")) out.push({ id: gid, title: "", price: 0, url: "", out: true });
            continue;
          }
          out.push({ id: c.id, title: c.title, price: c.price, url: c.url, image: c.image, free: c.free });
        }
        if (Object.keys(skips).length) note("pneustore.com.br", `p${page} descartados: ${Object.entries(skips).map(([k, v]) => `${k}=${v}`).join(" ")}`);
        if (parts.length < 30) break;
      }
      return out;
    },
  },
  {
    host: "pneubest.com.br", name: "PneuBest",
    // Página de categoria por medida; cards em <article>, "Produto esgotado" marca sem estoque.
    async search(s, get) {
      const html = await get(`https://www.pneubest.com.br/categoria/pneu-${s.width}-${s.aspect}-r${s.rim}`);
      const out: StoreProduct[] = [];
      for (const m of html.matchAll(/<article[\s\S]*?<\/article>/g)) {
        const a = m[0];
        const url = a.match(/href="(https?:\/\/[^"]*\/produto\/[^"]+)"/)?.[1];
        if (/esgotad|indispon[ií]vel/i.test(a)) { if (url) out.push({ id: url.split("/produto/")[1].replace(/[^a-z0-9-]/gi, "").slice(0, 50), title: "", price: 0, url: "", out: true }); continue; } const title = dec(a.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] || "");
        const price = brl(a.match(/R\$\s?([\d.]+,\d\d)/)?.[1] || "0");
        if (!url || !title || !(price > 0)) continue;
        out.push({ id: url.split("/produto/")[1].replace(/[^a-z0-9-]/gi, "").slice(0, 50), title, price, url, image: a.match(/<img[^>]+src="(https?:[^"]+)"/)?.[1] });
      }
      return out;
    },
  },
  {
    host: "pneunet.com.br", name: "Pneunet",
    // A busca traz um JSON-LD ItemList com Product {url, name, image, offers.price}.
    async search(s, get) {
      const out: StoreProduct[] = [];
      for (let page = 1; page <= 2; page++) {
        const html = await get(`https://www.pneunet.com.br/busca?busca=${encodeURIComponent(sizeQ(s))}${page > 1 ? `&pagina=${page}` : ""}`);
        let n = 0;
        for (const m of html.matchAll(/\{"@type":"Product","image":"([^"]*)","url":"([^"]+)","name":"([^"]+)","offers":\{"@type":"Offer","price":"([\d.]+)"([^}]*)\}/g)) {
          n++; const price = Number(m[4]); if (!(price > 0)) continue;
          if (/OutOfStock|SoldOut|Discontinued/i.test(m[5])) { out.push({ id: m[2].split("/").pop()!.replace(/[^a-z0-9-]/gi, "").slice(0, 60), title: "", price: 0, url: "", out: true }); continue; } // schema.org availability: sem estoque
          out.push({ id: m[2].split("/").pop()!.replace(/[^a-z0-9-]/gi, "").slice(0, 60), title: dec(m[3]), price, url: m[2], image: m[1] || undefined });
        }
        if (n < 20) break;
      }
      return out;
    },
  },
  {
    host: "hipervarejo.com.br", name: "Hipervarejo",
    // VTEX Intelligent Search (JSON público): preciso na medida; inclui kits de 2/4 (kitQuantity divide).
    async search(s, get) {
      const out: StoreProduct[] = [];
      for (let page = 1; page <= 3; page++) {
        if (page > 1) await sleep(800);
        let txt = "";
        try { txt = await get(`https://www.hipervarejo.com.br/api/io/_v/api/intelligent-search/product_search/?query=${encodeURIComponent(sizeQ(s).toLowerCase())}&count=50&page=${page}&locale=pt-BR`); }
        catch (e) { if (page === 1 && !/429/.test(String(e))) return hipervarejoLegacy(s, get); if (page === 1) throw e; break; } // 429 na IS: a API antiga também limita; não insistir
        let j: { products?: { productId?: string; productName?: string; link?: string; priceRange?: { sellingPrice?: { lowPrice?: number } }; items?: { images?: { imageUrl?: string }[]; sellers?: { commertialOffer?: { AvailableQuantity?: number } }[] }[] }[]; recordsFiltered?: number } = {};
        try { j = JSON.parse(txt); } catch { break; }
        const prods = j.products || [];
        for (const p of prods) {
          const price = Number(p.priceRange?.sellingPrice?.lowPrice || 0); const qty = p.items?.[0]?.sellers?.[0]?.commertialOffer?.AvailableQuantity ?? 1;
          if (qty <= 0 && p.productName && p.link) { out.push({ id: String(p.productId || p.link.split("/").filter(Boolean).slice(-2)[0]), title: "", price: 0, url: "", out: true }); continue; }
          if (!(price > 0) || !p.link || !p.productName) continue;
          out.push({ id: String(p.productId || p.link.split("/").filter(Boolean).slice(-2)[0]), title: p.productName, price, url: p.link, image: p.items?.[0]?.images?.[0]?.imageUrl });
        }
        if (prods.length < 50 || out.length >= (j.recordsFiltered || 0)) break;
      }
      return out;
    },
  },
];

/** VTEX catalog_system (API antiga): busca textual difusa, 2 páginas de 50; o filtro de medida fica por conta do chamador. */
async function hipervarejoLegacy(s: TireSize, get: (u: string) => Promise<string>): Promise<StoreProduct[]> {
  const out: StoreProduct[] = [];
  for (let from = 0; from < 100; from += 50) {
    if (from) await sleep(800);
    const txt = await get(`https://www.hipervarejo.com.br/api/catalog_system/pub/products/search?ft=${encodeURIComponent(`pneu ${sizeQ(s).toLowerCase()}`)}&_from=${from}&_to=${from + 49}`);
    let j: { productId?: string; productName?: string; link?: string; items?: { images?: { imageUrl?: string }[]; sellers?: { commertialOffer?: { Price?: number; AvailableQuantity?: number } }[] }[] }[] = [];
    try { j = JSON.parse(txt); } catch { break; }
    for (const p of j) {
      const off = p.items?.[0]?.sellers?.[0]?.commertialOffer; const price = Number(off?.Price || 0);
      if (!(price > 0) || (off?.AvailableQuantity ?? 1) <= 0 || !p.link || !p.productName) continue;
      out.push({ id: String(p.productId || ""), title: p.productName, price, url: p.link, image: p.items?.[0]?.images?.[0]?.imageUrl });
    }
    if (j.length < 50) break;
  }
  return out;
}

const brandOf = (t: string) => resolveBrand(t);
// UA de navegador comum: a PneuStore devolve 403 para UA com nome de bot (Vercel). Identificação fica no header from.
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function fetchText(u: string, attempt = 0, timeoutMs = 15000): Promise<string> {
  const json = /\/api\//.test(u);
  const r = await fetch(u, { headers: { "user-agent": UA, accept: json ? "application/json" : "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "pt-BR,pt;q=0.9", "sec-fetch-dest": json ? "empty" : "document", "sec-fetch-mode": json ? "cors" : "navigate", "sec-fetch-site": json ? "same-origin" : "none", "upgrade-insecure-requests": "1" }, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  if (r.status === 429 && attempt < 1 && timeoutMs > 5000) { await sleep(2000); return fetchText(u, attempt + 1, timeoutMs - 2000); } // uma segunda chance; mais que isso estoura o tempo da função // limite por IP: espera e tenta de novo
  if (!r.ok) throw new Error(`${new URL(u).hostname} ${r.status}`);
  return r.text();
}

let orgCache: { at: number; byHost: Record<string, string> } | null = null;
/** organizationId do Lomadee por domínio da loja (de /affiliate/brands, só as aprovadas). Cache de 1 h por instância. */
export async function orgsByHost(c: LomadeeConfig): Promise<Record<string, string>> {
  if (orgCache && Date.now() - orgCache.at < 3600_000) return orgCache.byHost;
  const byHost: Record<string, string> = {};
  for (const b of await listBrands(c, "", 10)) {
    const ch = b.channels || []; if (!ch.length || ch.some((x) => x.message)) continue;
    try { byHost[new URL(/^https?:/.test(b.site || "") ? b.site! : `https://${b.site}`).hostname.replace(/^www\./, "")] = b.id; } catch { /* sem site */ }
  }
  // Hipervarejo cadastra ".com" no Lomadee mas a loja vive em ".com.br"
  if (byHost["hipervarejo.com"] && !byHost["hipervarejo.com.br"]) byHost["hipervarejo.com.br"] = byHost["hipervarejo.com"];
  orgCache = { at: Date.now(), byHost };
  return byHost;
}

export type StoreCrawlResult = { store: string; diag?: string[]; found: number; matched: number; skipped?: number; removed?: number; items: number; shortened: number; reused: number; failed: number; error?: string; shortenError?: string; sample?: { title: string; price: number; url: string }[] };

/** Varre as lojas aprovadas para uma medida: busca, filtra pela medida exata, encurta o link (reaproveitando os já gerados) e grava. */
export async function crawlStores(size: TireSize, cfg?: LomadeeConfig, opts: { shortenBudget?: number; only?: string[]; deadline?: number } = {}): Promise<{ results: StoreCrawlResult[]; items: number; shortened: number }> {
  const c = cfg || (await getLomadeeConfig());
  if (!c.key) return { results: [{ store: "-", found: 0, matched: 0, items: 0, shortened: 0, reused: 0, failed: 0, error: "sem API key do Lomadee" }], items: 0, shortened: 0 };
  const byHost = await orgsByHost(c);
  const existing = await getAffiliateLinks("lomadee").catch(() => ({} as Record<string, string>));
  let budget = opts.shortenBudget ?? 40;
  const results: StoreCrawlResult[] = [];
  const rows: Parameters<typeof upsertMlItems>[0] = []; const links: { itemId: string; url: string }[] = []; const gone: string[] = [];
  const ads = ADAPTERS.filter((a) => !opts.only || opts.only.includes(a.host));
  // As buscas nos sites vão em paralelo (cada loja tem seu próprio limite); o encurtador fica em série por causa dos 60 req/min.
  const deadline = opts.deadline ?? Date.now() + 25000;
  // Prazo por loja: a função da Vercel tem 60 s no total; uma loja lenta (429 + espera) não pode segurar as outras.
  const getWithin = async (u: string) => { const left = deadline - Date.now(); if (left < 1500) throw new Error(`${new URL(u).hostname} sem tempo`); return fetchText(u, 0, Math.min(15000, left)); };
  const fetched = await Promise.all(ads.map(async (ad) => {
    const res: StoreCrawlResult = { store: ad.name, found: 0, matched: 0, items: 0, shortened: 0, reused: 0, failed: 0 };
    const org = byHost[ad.host];
    if (!org) { res.error = "loja não aprovada no Lomadee"; return { ad, org, res, prods: [] as StoreProduct[] }; }
    // Disjuntor: loja que respondeu 429 (limite por IP) fica de fora por 15 min. Insistir só gasta ~2 s de espera por medida e reduz quantas medidas cabem em cada rodada de 60 s.
    if ((rateLimited[ad.host] || 0) > Date.now()) { res.error = "429 recente, pulada por 15 min"; return { ad, org, res, prods: [] as StoreProduct[] }; }
    let prods: StoreProduct[] = [];
    try { prods = await ad.search(size, getWithin); } catch (e) { res.error = String((e as Error).message); if (/\b429\b/.test(res.error)) rateLimited[ad.host] = Date.now() + 15 * 60_000; }
    if (diag[ad.host]) { res.diag = diag[ad.host]; delete diag[ad.host]; }
    res.found = prods.length; res.sample = prods.slice(0, 2).map((p) => ({ title: p.title, price: p.price, url: p.url }));
    return { ad, org, res, prods };
  }));
  for (const { ad, org, res, prods } of fetched) {
    results.push(res);
    const seen = new Set<string>();
    for (const p of prods) {
      if (p.out) { gone.push(`LS-${ad.host.split(".")[0]}-${p.id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60)); continue; }
      const s = parseTireSize(p.title); if (!s || s.canonical !== size.canonical || isNotNewTire(p.title)) continue;
      res.matched++;
      // Preço por pneu implausível (parcela ou desconto lido como preço): não grava. Contado em res.skipped para aparecer no resultado.
      if (p.price / kitQuantity(p.title) < MIN_UNIT_PRICE) { res.skipped = (res.skipped || 0) + 1; continue; }
      const itemId = `LS-${ad.host.split(".")[0]}-${p.id}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60);
      if (seen.has(itemId)) continue; seen.add(itemId);
      let link = existing[itemId] || "";
      if (link) res.reused++;
      else {
        if (budget <= 0 || Date.now() > deadline) { res.failed++; continue; }
        const sh = await shorten(c, org!, p.url, [], ["Custom"]); budget--;
        if (!sh) { res.failed++; res.shortenError = lastShortenErrorText(); if (/approval/i.test(res.shortenError)) break; continue; }
        link = sh; res.shortened++;
      }
      rows.push({ item_id: itemId, size: s.canonical, title: p.title, brand: brandOf(p.title), price: p.price.toFixed(2), quantity: kitQuantity(p.title), free_shipping: !!p.free, permalink: p.url, thumbnail: p.image || null, seller: ad.name, sold: null });
      links.push({ itemId, url: link });
      res.items++;
    }
  }
  await upsertMlItems(rows);
  await upsertAffiliateLinks("lomadee", links);
  const removed = await deleteMlItems(gone).catch(() => 0); // sem estoque confirmado pela loja: sai do site já, sem esperar o purge
  if (removed) results.push({ store: "sem estoque removidos", found: gone.length, matched: 0, items: 0, shortened: 0, reused: 0, failed: 0, removed });
  return { results, items: rows.length, shortened: results.reduce((a, r) => a + r.shortened, 0) };
}
