// Mercado Livre: busca pública por medida (para alimentar a fila de links) e leitura das ofertas já linkadas.
// Anúncio sem link de afiliado ainda aparece (link direto): página vazia não converte; o link curto substitui o direto quando é gerado.
import { parseTireSize, type TireSize } from "./tireSize";
import { mlItemsBySize, upsertMlItems, type MlItemRow } from "./db";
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
};

const BRANDS = ["PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK","KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE","LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI","LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM","SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL","IRIS","WANLI","ROADX","GREMAX"];

/** Consulta o catálogo de produtos do ML por medida e grava no banco (fila para gerar links).
 *  /sites/MLB/search está restrito a apps homologadas; /products/search continua aberto e devolve
 *  produtos de catálogo (uma página por modelo de pneu, agregando vendedores). */
export type CrawlStats = { items: number; priced: number; itemsApi: number | null; found?: number; candidates?: number; noBuyBox?: number; productApi?: number | null; sample?: string; note?: string };
export async function crawlML(size: TireSize, limit = 50): Promise<CrawlStats> {
  const token = await getAccessToken();
  if (!token) throw new Error("Mercado Livre não autorizado: abra /admin e clique em Autorizar");
  const headers = { Authorization: `Bearer ${token}` };
  const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
  const res = await fetch(`https://api.mercadolibre.com/products/search?status=active&site_id=MLB&q=${q}&limit=${limit}`, { headers, cache: "no-store" });
  if (!res.ok) throw new Error(`ML products ${res.status} para ${size.canonical}`);
  const json = await res.json();
  const found: number = (json.results || []).length;
  const sample = String(json.results?.[0]?.name || "");
  let productApi: number | null = null;
  let noBuyBox = 0;
  const candidates = (json.results || []).filter((r: { name?: string; domain_id?: string }) => {
    if (r.domain_id && !/TIRE/i.test(r.domain_id)) return false;
    const up = String(r.name || "").toUpperCase();
    const parsed = parseTireSize(up);
    return parsed && parsed.canonical === size.canonical && !/MOTO|DIANTEIRO|TRASEIRO/.test(up);
  });
  // Detalhe do produto: buy_box_winner traz preço/frete do melhor vendedor. Em lotes para não estourar rate limit.
  const items: Omit<MlItemRow, "seen_at">[] = [];
  let itemsApi: number | null = null; // status da primeira chamada a /items, para diagnóstico no admin
  for (let i = 0; i < candidates.length; i += 10) {
    await Promise.all(candidates.slice(i, i + 10).map(async (c: { id: string; name: string; pictures?: { url: string }[] }) => {
      try {
        const dRes = await fetch(`https://api.mercadolibre.com/products/${c.id}`, { headers, cache: "no-store" });
        if (productApi === null) productApi = dRes.status;
        const d = dRes.ok ? await dRes.json() : null;
        const bb = d?.buy_box_winner;
        // O programa de afiliados só gera link para ANÚNCIO (item do vendedor), não para a página de catálogo.
        if (!bb?.item_id) { noBuyBox++; return; } // sem vendedor ativo: não entra na fila
        const itemId = String(bb.item_id);
        // Preço, frete, vendedor e vendidos vêm do anúncio; o buy_box nem sempre traz price.
        const itRes = await fetch(`https://api.mercadolibre.com/items/${itemId}?attributes=price,shipping,seller_id,sold_quantity,permalink,thumbnail,status`, { headers, cache: "no-store" });
        if (itemsApi === null) itemsApi = itRes.status;
        const it = itRes.ok ? await itRes.json() : null;
        if (it && it.status && it.status !== "active") return;
        const itemUrl = it?.permalink || `https://produto.mercadolivre.com.br/${itemId.replace(/^MLB/, "MLB-")}`;
        const up = String(c.name).toUpperCase();
        const kit = /KIT\s*(\d)|(\d)\s*(?:PNEUS|UNID)/.exec(up);
        // Marca: atributo BRAND do catálogo é mais confiável que o título (que às vezes nem cita a marca).
        const attrBrand = String((d?.attributes || []).find((a: { id?: string }) => a.id === "BRAND")?.value_name || "").toUpperCase();
        items.push({
          item_id: itemId,
          size: size.canonical,
          title: c.name,
          brand: BRANDS.find((b) => up.includes(b)) || (attrBrand && !/GEN[EÉ]RIC|SEM MARCA|RENAULT|CHEVROLET|FIAT|VOLKSWAGEN|HYUNDAI|TOYOTA|HONDA/.test(attrBrand) ? attrBrand : null),
          price: it?.price != null ? String(it.price) : bb?.price != null ? String(bb.price) : null,
          quantity: kit ? Number(kit[1] || kit[2]) : 1,
          free_shipping: !!(it?.shipping?.free_shipping ?? bb?.shipping?.free_shipping),
          permalink: itemUrl,
          thumbnail: (d?.pictures?.[0]?.url || c.pictures?.[0]?.url || it?.thumbnail || "").replace("http://", "https://") || null,
          seller: it?.seller_id ? String(it.seller_id) : bb?.seller_id ? String(bb.seller_id) : null,
          sold: it?.sold_quantity ?? null,
        });
      } catch { /* ignora produto com falha */ }
    }));
  }
  const sellerIds = [...new Set(items.map((i) => i.seller).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  await Promise.all(sellerIds.map(async (id) => {
    try { const u = await fetch(`https://api.mercadolibre.com/users/${id}`, { headers, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)); if (u?.nickname) names.set(id, u.nickname); } catch {}
  }));
  for (const i of items) if (i.seller && names.has(i.seller)) i.seller = names.get(i.seller)!;
  await upsertMlItems(items);
  return { items: items.length, priced: items.filter((i) => Number(i.price) > 0).length, itemsApi, found, candidates: candidates.length, noBuyBox, productApi, sample, note: itemsApi && itemsApi !== 200 ? "/items bloqueado para esta app: preço só via buy_box" : undefined };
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
    const rows = await mlItemsBySize(size.canonical);
    return rows.map((r) => ({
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
