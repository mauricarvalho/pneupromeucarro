// Busca pública do Mercado Livre por medida. Roda no servidor (build/ISR), nunca no navegador.
// Sem MELI_ACCESS_TOKEN tenta anônimo; se a API negar (401/403), devolve lista vazia e a página mostra o aviso.
import { parseTireSize, type TireSize } from "./tireSize";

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
};

const BRANDS = ["PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK","KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE","LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI","LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM","SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL","IRIS","WANLI","ROADX","GREMAX"];

// Links gerados no painel do Mercado Afiliados, mapeados por ID do anúncio (JSON em MELI_AFFILIATE_LINKS).
// Regra: anúncio SEM link de afiliado não é exibido — nenhum clique sem comissão vai ao ar.
function affiliateUrl(itemId: string): string | null {
  try {
    const map = JSON.parse(process.env.MELI_AFFILIATE_LINKS || "{}") as Record<string, string>;
    return map[itemId] || null;
  } catch {
    return null;
  }
}

export async function searchML(size: TireSize, limit = 30): Promise<Offer[]> {
  const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
  const url = `https://api.mercadolibre.com/sites/MLB/search?q=${q}&category=MLB1747&limit=${limit}`;
  const headers: Record<string, string> = {};
  if (process.env.MELI_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.MELI_ACCESS_TOKEN}`;
  try {
    const res = await fetch(url, { headers, next: { revalidate: 60 * 60 * 24 } });
    if (!res.ok) {
      console.warn(`ML search ${res.status} para ${size.canonical}`);
      return [];
    }
    const json = await res.json();
    const out: Offer[] = [];
    for (const r of json.results || []) {
      const up = String(r.title || "").toUpperCase();
      const parsed = parseTireSize(up);
      if (!parsed || parsed.canonical !== size.canonical) continue;
      if (/MOTO|DIANTEIRO|TRASEIRO|CAMARA|CÂMARA|PROTETOR|RODA\b/.test(up) && !/PNEU/.test(up)) continue;
      const link = affiliateUrl(r.id);
      if (!link) continue;
      const kit = /KIT\s*(\d)|(\d)\s*(?:PNEUS|UNID)/.exec(up);
      out.push({
        id: r.id,
        title: r.title,
        brand: BRANDS.find((b) => up.includes(b)) || "",
        price: Number(r.price),
        quantity: kit ? Number(kit[1] || kit[2]) : 1,
        freeShipping: !!r.shipping?.free_shipping,
        url: link,
        thumbnail: String(r.thumbnail || "").replace("-I.jpg", "-O.jpg").replace("http://", "https://"),
        seller: r.seller?.nickname || "",
        sold: r.sold_quantity,
      });
    }
    return out.sort((a, b) => a.price / a.quantity - b.price / b.quantity);
  } catch (e) {
    console.warn("ML search falhou", e);
    return [];
  }
}
