// Mercado Livre: busca pública por medida (para alimentar a fila de links) e leitura das ofertas já linkadas.
// Anúncio sem link de afiliado ainda aparece (link direto): página vazia não converte; o link curto substitui o direto quando é gerado.
import { parseTireSize, type TireSize } from "./tireSize";
import { mlItemsBySize, upsertMlItems, priceHistoryBySize, type MlItemRow } from "./db";
import { getAccessToken } from "./mlAuth";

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

const BRANDS = ["PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK","KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE","LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI","LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM","SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL","IRIS","WANLI","ROADX","GREMAX"];

/** Consulta o catálogo de produtos do ML por medida e grava no banco (fila para gerar links).
 *  /sites/MLB/search está restrito a apps homologadas; /products/search continua aberto e devolve
 *  produtos de catálogo (uma página por modelo de pneu, agregando vendedores). */
export type CrawlStats = { items: number; priced: number; itemsApi: number | null; found?: number; candidates?: number; noBuyBox?: number; productApi?: number | null; pItemsApi?: number | null; sample?: string; note?: string };
export async function crawlML(size: TireSize, limit = 50): Promise<CrawlStats> {
  const token = await getAccessToken();
  if (!token) throw new Error("Mercado Livre não autorizado: abra /admin e clique em Autorizar");
  const headers = { Authorization: `Bearer ${token}` };
  const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
  let found = 0, sample = "";
  let productApi: number | null = null;
  let pItemsApi: number | null = null;
  let noBuyBox = 0;
  const items: Omit<MlItemRow, "seen_at">[] = [];
  let itemsApi: number | null = null; // status da primeira chamada a /items, para diagnóstico no admin
  const candidates: { id: string; name: string; pictures?: { url: string }[] }[] = [];
  // Pagina o catálogo até juntar 20 anúncios com preço (máx. 3 páginas): medidas raras precisam ir mais fundo.
  for (let offset = 0; offset < limit * 3; offset += limit) {
    if (offset > 0 && items.filter((i) => Number(i.price) > 0).length >= 20) break;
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
  async function processCandidates(cands: typeof candidates) {
  for (let i = 0; i < cands.length; i += 10) {
    await Promise.all(cands.slice(i, i + 10).map(async (c: { id: string; name: string; pictures?: { url: string }[] }) => {
      try {
        const dRes = await fetch(`https://api.mercadolibre.com/products/${c.id}`, { headers, cache: "no-store" });
        if (productApi === null) productApi = dRes.status;
        const d = dRes.ok ? await dRes.json() : null;
        const up = String(c.name).toUpperCase();
        const kit = /KIT\s*(\d)|(\d)\s*(?:PNEUS|UNID)/.exec(up);
        // Marca: atributo BRAND do catálogo é mais confiável que o título (que às vezes nem cita a marca).
        const attrBrand = String((d?.attributes || []).find((a: { id?: string }) => a.id === "BRAND")?.value_name || "").toUpperCase();
        const brand = BRANDS.find((b) => up.includes(b)) || (attrBrand && !/GEN[EÉ]RIC|SEM MARCA|RENAULT|CHEVROLET|FIAT|VOLKSWAGEN|HYUNDAI|TOYOTA|HONDA/.test(attrBrand) ? attrBrand : null);
        const thumb = (d?.pictures?.[0]?.url || c.pictures?.[0]?.url || "").replace("http://", "https://") || null;

        // Anúncios (vendedores) do produto de catálogo. O programa de afiliados só gera link para ANÚNCIO, não para a página /p/.
        // 1) buy_box_winner (vencedor), quando o ML entrega; 2) /products/{id}/items: todos os vendedores, com preço.
        type Src = { item_id: string; price?: number; shipping?: { free_shipping?: boolean }; seller_id?: number | string; sold_quantity?: number; permalink?: string; thumbnail?: string };
        let sources: Src[] = [];
        const bb = d?.buy_box_winner;
        if (bb?.item_id) sources = [bb];
        else {
          noBuyBox++;
          const piRes = await fetch(`https://api.mercadolibre.com/products/${c.id}/items?limit=10`, { headers, cache: "no-store" });
          if (pItemsApi === null) pItemsApi = piRes.status;
          const pi = piRes.ok ? await piRes.json() : null;
          const list: Src[] = Array.isArray(pi?.results) ? pi.results : Array.isArray(pi) ? pi : [];
          sources = list.filter((x) => x?.item_id);
        }
        // Até 5 vendedores por produto para caber no tempo da função (50 medidas × ~25 produtos).
        for (const src of sources.slice(0, 5)) {
          const itemId = String(src.item_id);
          // Preço, frete, vendedor e vendidos: só chama /items se a fonte não trouxe preço (poupa chamadas e evita bloqueio).
          let it: Src & { status?: string } | null = null;
          if (src.price == null) {
            const itRes = await fetch(`https://api.mercadolibre.com/items/${itemId}?attributes=price,shipping,seller_id,sold_quantity,permalink,thumbnail,status`, { headers, cache: "no-store" });
            if (itemsApi === null) itemsApi = itRes.status;
            it = itRes.ok ? await itRes.json() : null;
          }
          if (it && it.status && it.status !== "active") continue;
          const itemUrl = it?.permalink || src.permalink || `https://produto.mercadolivre.com.br/${itemId.replace(/^MLB/, "MLB-")}`;
          const price = it?.price ?? src.price ?? null;
          items.push({
            item_id: itemId,
            size: size.canonical,
            title: c.name,
            brand,
            price: price != null ? String(price) : null,
            quantity: kit ? Number(kit[1] || kit[2]) : 1,
            free_shipping: !!(it?.shipping?.free_shipping ?? src.shipping?.free_shipping),
            permalink: itemUrl,
            thumbnail: thumb || it?.thumbnail?.replace("http://", "https://") || src.thumbnail?.replace("http://", "https://") || null,
            seller: it?.seller_id ? String(it.seller_id) : src.seller_id ? String(src.seller_id) : null,
            sold: it?.sold_quantity ?? src.sold_quantity ?? null,
          });
        }
      } catch { /* ignora produto com falha */ }
    }));
  }
  }
  // Só anúncios com preço entram: sem preço não serve para comparar e some do site.
  const priced = items.filter((i) => Number(i.price) > 0);
  items.length = 0; items.push(...priced);
  const sellerIds = [...new Set(items.map((i) => i.seller).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  await Promise.all(sellerIds.map(async (id) => {
    try { const u = await fetch(`https://api.mercadolibre.com/users/${id}`, { headers, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)); if (u?.nickname) names.set(id, u.nickname); } catch {}
  }));
  for (const i of items) if (i.seller && names.has(i.seller)) i.seller = names.get(i.seller)!;
  await upsertMlItems(items);
  return { items: items.length, priced: items.filter((i) => Number(i.price) > 0).length, itemsApi, found, candidates: candidates.length, noBuyBox, productApi, pItemsApi, sample, note: itemsApi && itemsApi !== 200 ? "/items bloqueado para esta app: preço só via buy_box" : undefined };
}

/** Link de afiliado. Com ML_MATT_TOOL definido, monta o link direto do anúncio com os parâmetros de atribuição
 *  (é a URL para onde a página "social" do meli.la redireciona), sem página intermediária e sem depender do gerador.
 *  Sem a variável, usa o link curto gerado (meli.la) quando existir; senão, o permalink puro. */
function affiliateUrl(permalink: string, short: string | null): string {
  const tool = process.env.ML_MATT_TOOL;
  const word = process.env.ML_AFFILIATE_ID || "cama8244823";
  if (tool) {
    const u = new URL(permalink);
    u.searchParams.set("matt_word", word);
    u.searchParams.set("matt_tool", tool);
    return u.toString();
  }
  return short || permalink;
}

/** Ofertas da medida, mais baratas por pneu primeiro. */
export async function searchML(size: TireSize): Promise<Offer[]> {
  try {
    const [rows, hist] = await Promise.all([mlItemsBySize(size.canonical), priceHistoryBySize(size.canonical).catch(() => ({} as Record<string, { d: string; p: number }[]>))]);
    return rows.map((r) => ({
      history: hist[r.item_id] || [],
      id: r.item_id,
      title: r.title,
      brand: r.brand || "",
      price: Number(r.price),
      quantity: r.quantity,
      freeShipping: r.free_shipping,
      url: affiliateUrl(r.permalink, r.url),
      thumbnail: r.thumbnail || "",
      seller: r.seller || "",
      sold: r.sold ?? undefined,
      affiliate: !!r.url || !!process.env.ML_MATT_TOOL,
    }));
  } catch (e) {
    console.warn("ML offers falhou", e);
    return [];
  }
}
