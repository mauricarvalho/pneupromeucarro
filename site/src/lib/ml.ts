// Mercado Livre: busca pública por medida (para alimentar a fila de links) e leitura das ofertas já linkadas.
// Anúncio sem link de afiliado ainda aparece (link direto): página vazia não converte; o link curto substitui o direto quando é gerado.
import { parseTireSize, kitQuantity, kitFromAttributes, attrSummary, type TireSize } from "./tireSize";
import { mlItemsBySize, upsertMlItems, priceHistoryBySize, type MlItemRow } from "./db";
import { getAccessToken } from "./mlAuth";
import { countTiresInPhoto } from "./photoCount";
import { getAffiliateConfig, mlAffiliateUrl } from "./affiliate";

export type Offer = {
  id: string;
  title: string;
  brand: string;
  price: number;
  quantity: number;
  freeShipping: boolean;
  url: string;
  thumbnail: string;
  seller: string;
  sold?: number;
  affiliate: boolean;
  history: { d: string; p: number }[]; // preço unitário por dia
};

const PREMIUM = ["GOODYEAR", "BRIDGESTONE", "MICHELIN", "PIRELLI", "CONTINENTAL", "DUNLOP", "FIRESTONE", "HANKOOK", "YOKOHAMA"];
const BRANDS = ["PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK","KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE","LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI","LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM","SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL","IRIS","WANLI","ROADX","GREMAX"];

/** Consulta o catálogo de produtos do ML por medida e grava no banco (fila para gerar links).
 *  /sites/MLB/search está restrito a apps homologadas; /products/search continua aberto e devolve
 *  produtos de catálogo (uma página por modelo de pneu, agregando vendedores). */
export type CrawlStats = { items: number; priced: number; itemsApi: number | null; found?: number; candidates?: number; noBuyBox?: number; productApi?: number | null; pItemsApi?: number | null; pItemsKeys?: string; sample?: string; note?: string };
export async function crawlML(size: TireSize, limit = 50): Promise<CrawlStats> {
  const token = await getAccessToken();
  if (!token) throw new Error("Mercado Livre não autorizado: abra /admin e clique em Autorizar");
  const headers = { Authorization: `Bearer ${token}` };
  const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
  let found = 0, sample = "";
  let productApi: number | null = null;
  let pItemsApi: number | null = null;
  let pItemsKeys = "";
  let noBuyBox = 0;
  const items: Omit<MlItemRow, "seen_at">[] = [];
  let itemsApi: number | null = null; // status da primeira chamada a /items, para diagnóstico no admin
  const candidates: { id: string; name: string; pictures?: { url: string }[] }[] = [];
  // Pagina o catálogo até juntar 40 anúncios com preço (máx. 3 páginas): medidas raras precisam ir mais fundo.
  for (let offset = 0; offset < limit * 3; offset += limit) {
    if (offset > 0 && items.filter((i) => Number(i.price) > 0).length >= 40) break;
    const res = await fetch(`https://api.mercadolibre.com/products/search?status=active&site_id=MLB&q=${q}&limit=${limit}&offset=${offset}`, { headers, cache: "no-store" });
    if (!res.ok) { if (offset === 0) throw new Error(`ML products ${res.status} para ${size.canonical}`); break; }
    const json = await res.json();
    const page = (json.results || []) as { id: string; name: string; domain_id?: string; pictures?: { url: string }[] }[];
    if (!page.length) break;
    found += page.length;
    if (!sample) sample = String(page[0]?.name || "");
    const pageCands = page.filter((r) => {
      if (r.domain_id && !/TIRE/i.test(r.domain_id)) return false;
      const up = String(r.name || "").toUpperCase();
      const parsed = parseTireSize(up);
      return parsed && parsed.canonical === size.canonical && !/MOTO|DIANTEIRO|TRASEIRO/.test(up);
    });
    candidates.push(...pageCands);
    await processCandidates(pageCands);
    if (page.length < limit) break;
  }
  // A busca genérica é dominada por marcas de entrada; as premium ficam fora das 3 páginas. Busca dirigida por marca quando faltou.
  const seenBrands = new Set(candidates.map((c) => BRANDS.find((b) => String(c.name).toUpperCase().includes(b))).filter(Boolean));
  for (const b of PREMIUM.filter((x) => !seenBrands.has(x))) {
    try {
      const r = await fetch(`https://api.mercadolibre.com/products/search?status=active&site_id=MLB&q=${encodeURIComponent(`pneu ${b.toLowerCase()} ${size.width}/${size.aspect} r${size.rim}`)}&limit=10`, { headers, cache: "no-store" });
      if (!r.ok) continue;
      const page = (((await r.json()).results || []) as typeof candidates).filter((x) => { const up = String(x.name || "").toUpperCase(); const parsed = parseTireSize(up); return up.includes(b) && parsed && parsed.canonical === size.canonical && !/MOTO|DIANTEIRO|TRASEIRO/.test(up) && !candidates.some((c) => c.id === x.id); });
      if (page.length) { found += page.length; candidates.push(...page); await processCandidates(page); }
    } catch { /* uma marca a menos não derruba a medida */ }
  }
  async function processCandidates(cands: typeof candidates) {
  for (let i = 0; i < cands.length; i += 10) {
    await Promise.all(cands.slice(i, i + 10).map(async (c: { id: string; name: string; pictures?: { url: string }[] }) => {
      try {
        const dRes = await fetch(`https://api.mercadolibre.com/products/${c.id}`, { headers, cache: "no-store" });
        if (productApi === null) productApi = dRes.status;
        const d = dRes.ok ? await dRes.json() : null;
        const up = String(c.name).toUpperCase();
        // Marca: atributo BRAND do catálogo é mais confiável que o título (que às vezes nem cita a marca).
        const attrBrand = String((d?.attributes || []).find((a: { id?: string }) => a.id === "BRAND")?.value_name || "").toUpperCase();
        const brand = BRANDS.find((b) => up.includes(b)) || (attrBrand && !/GEN[EÉ]RIC|SEM MARCA|RENAULT|CHEVROLET|FIAT|VOLKSWAGEN|HYUNDAI|TOYOTA|HONDA/.test(attrBrand) ? attrBrand : null);
        const thumb = (d?.pictures?.[0]?.url || c.pictures?.[0]?.url || "").replace("http://", "https://") || null;

        // Anúncios (vendedores) do produto de catálogo. O programa de afiliados só gera link para ANÚNCIO, não para a página /p/.
        // 1) buy_box_winner (vencedor), quando o ML entrega; 2) /products/{id}/items: todos os vendedores, com preço.
        type Src = { item_id: string; price?: number; shipping?: { free_shipping?: boolean }; seller_id?: number | string; sold_quantity?: number; permalink?: string; thumbnail?: string; title?: string; attributes?: { id?: string; value_name?: string | null }[] };
        let sources: Src[] = [];
        const bb = d?.buy_box_winner;
        if (bb?.item_id) sources = [bb];
        else {
          noBuyBox++;
          const piRes = await fetch(`https://api.mercadolibre.com/products/${c.id}/items?limit=10`, { headers, cache: "no-store" });
          if (pItemsApi === null) pItemsApi = piRes.status;
          const pi = piRes.ok ? await piRes.json() : null;
          const list: Src[] = Array.isArray(pi?.results) ? pi.results : Array.isArray(pi) ? pi : [];
          if (!pItemsKeys && list[0]) pItemsKeys = Object.keys(list[0]).join(",");
          sources = list.filter((x) => x?.item_id);
        }
        // Até 5 vendedores por produto para caber no tempo da função (50 medidas × ~25 produtos).
        for (const src of sources.slice(0, 5)) {
          const itemId = String(src.item_id);
          // Preço, frete, vendedor e vendidos: só chama /items se a fonte não trouxe preço (poupa chamadas e evita bloqueio).
          let it: Src & { status?: string; title?: string; attributes?: { id?: string; value_name?: string | null }[] } | null = null;
          // Sempre busca o anúncio: título e ficha técnica (unidades por kit) só existem nele.
          {
            const itRes = await fetch(`https://api.mercadolibre.com/items/${itemId}?attributes=price,shipping,seller_id,sold_quantity,permalink,thumbnail,status,title,attributes`, { headers, cache: "no-store" });
            if (itemsApi === null) itemsApi = itRes.status;
            it = itRes.ok ? await itRes.json() : null;
          }
          if (it && it.status && it.status !== "active") continue;
          const itemUrl = it?.permalink || src.permalink || `https://produto.mercadolivre.com.br/${itemId.replace(/^MLB/, "MLB-")}`;
          const price = it?.price ?? src.price ?? null;
          items.push({
            item_id: itemId,
            size: size.canonical,
            title: it?.title && kitQuantity(it.title) > kitQuantity(c.name) ? it.title : c.name,
            brand,
            price: price != null ? String(price) : null,
            // Quantidade: 1) ficha técnica do anúncio ou do catálogo; 2) título do vendedor; 3) nome do catálogo. Sanidade por preço depois.
            quantity: kitFromAttributes(it?.attributes) || kitFromAttributes(src.attributes) || kitFromAttributes(d?.attributes) || Math.max(kitQuantity(it?.title), kitQuantity(src.title), kitQuantity(c.name)),
            free_shipping: !!(it?.shipping?.free_shipping ?? src.shipping?.free_shipping),
            permalink: itemUrl,
            thumbnail: thumb || it?.thumbnail?.replace("http://", "https://") || src.thumbnail?.replace("http://", "https://") || null,
            seller: it?.seller_id ? String(it.seller_id) : src.seller_id ? String(src.seller_id) : null,
            sold: it?.sold_quantity ?? src.sold_quantity ?? null,
            attrs: (() => { const a = { ...attrSummary(d?.attributes), ...attrSummary(src.attributes), ...attrSummary(it?.attributes) }; return Object.keys(a).length ? a : null; })(),
          });
        }
      } catch { /* ignora produto com falha */ }
    }));
  }
  }
  // Só anúncios com preço entram: sem preço não serve para comparar e some do site.
  const priced = items.filter((i) => Number(i.price) > 0);
  // Sanidade: kit não declarado no título. Se o preço "unitário" de um anúncio com quantity 1 for > 2,5× a mediana
  // dos unitários da medida, é um jogo de 4 vendido como 1; se for < 40%, é 1 pneu marcado como kit. Corrige a quantidade.
  const units = priced.map((i) => Number(i.price) / i.quantity).sort((a, b) => a - b);
  const median = units.length ? units[Math.floor(units.length / 2)] : 0;
  if (median > 0) {
    const suspicious = priced.filter((i) => { const u = Number(i.price) / i.quantity; return (i.quantity === 1 && u > median * 1.6) || (i.quantity > 1 && u < median * 0.45); });
    // Foto como desempate só nos suspeitos (poucas dezenas por crawl), em paralelo limitado.
    const photo = new Map<string, number>();
    for (let k = 0; k < suspicious.length; k += 8) {
      await Promise.all(suspicious.slice(k, k + 8).map(async (i) => { if (i.thumbnail) photo.set(i.item_id, await countTiresInPhoto(i.thumbnail)); }));
    }
    for (const i of suspicious) {
      const u = Number(i.price) / i.quantity;
      const ph = photo.get(i.item_id) || 0;
      // Foto dizendo 2 ou 4 é sinal forte; foto dizendo 1 é fraco (pneus sobrepostos viram um blob) e cede ao preço.
      if (i.quantity === 1) {
        if (ph === 4 && u > median * 2.5) i.quantity = 4;
        else if (ph === 2 && u > median * 1.6) i.quantity = 2;
        else if (u > median * 2.5 && u < median * 5.5) i.quantity = 4;
        else if (u > median * 1.7 && u < median * 2.5 && /\bPAR\b|\b2\b/i.test(i.title)) i.quantity = 2;
      } else if (u < median * 0.4) i.quantity = 1;
    }
  }
  items.length = 0; items.push(...priced);
  const sellerIds = [...new Set(items.map((i) => i.seller).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  await Promise.all(sellerIds.map(async (id) => {
    try { const u = await fetch(`https://api.mercadolibre.com/users/${id}`, { headers, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)); if (u?.nickname) names.set(id, u.nickname); } catch {}
  }));
  for (const i of items) if (i.seller && names.has(i.seller)) i.seller = names.get(i.seller)!;
  await upsertMlItems(items);
  return { items: items.length, priced: items.filter((i) => Number(i.price) > 0).length, itemsApi, found, candidates: candidates.length, noBuyBox, productApi, pItemsApi, pItemsKeys, sample, note: itemsApi && itemsApi !== 200 ? "/items bloqueado: título do vendedor e ficha técnica indisponíveis (preço vem do catálogo)" : undefined };
}

/** Ofertas da medida, mais baratas por pneu primeiro. */
export async function searchML(size: TireSize): Promise<Offer[]> {
  try {
    const [rows, hist, cfg] = await Promise.all([mlItemsBySize(size.canonical), priceHistoryBySize(size.canonical).catch(() => ({} as Record<string, { d: string; p: number }[]>)), getAffiliateConfig()]);
    return rows.map((r) => ({
      history: hist[r.item_id] || [],
      id: r.item_id,
      title: r.title,
      brand: r.brand || "",
      price: Number(r.price),
      quantity: r.quantity,
      freeShipping: r.free_shipping,
      url: mlAffiliateUrl(cfg, r.permalink, r.url),
      thumbnail: r.thumbnail || "",
      seller: r.seller || "",
      sold: r.sold ?? undefined,
      affiliate: !!r.url || (!!cfg.mlTool && process.env.ML_DIRECT_LINKS === "1"),
    }));
  } catch (e) {
    console.warn("ML offers falhou", e);
    return [];
  }
}
