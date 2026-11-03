// Mercado Livre: busca pública por medida (para alimentar a fila de links) e leitura das ofertas já linkadas.
// Regra: anúncio SEM link de afiliado não é exibido no site — nenhum clique sem comissão vai ao ar.
import { parseTireSize, type TireSize } from "./tireSize";
import { linkedMlItemsBySize, upsertMlItems, type MlItemRow } from "./db";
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
};

const BRANDS = ["PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK","KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE","LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI","LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM","SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL","IRIS","WANLI","ROADX","GREMAX"];

/** Consulta a API pública e grava os anúncios da medida no banco (fila para gerar links). */
export async function crawlML(size: TireSize, limit = 50): Promise<number> {
  const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
  const url = `https://api.mercadolibre.com/sites/MLB/search?q=${q}&category=MLB1747&limit=${limit}`;
  const token = await getAccessToken();
  if (!token) throw new Error("Mercado Livre não autorizado: abra /admin e clique em Autorizar");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`ML search ${res.status} para ${size.canonical}`);
  const json = await res.json();
  const items: Omit<MlItemRow, "seen_at">[] = [];
  for (const r of json.results || []) {
    const up = String(r.title || "").toUpperCase();
    const parsed = parseTireSize(up);
    if (!parsed || parsed.canonical !== size.canonical) continue;
    if (/MOTO|DIANTEIRO|TRASEIRO|CAMARA|CÂMARA|PROTETOR/.test(up)) continue;
    const kit = /KIT\s*(\d)|(\d)\s*(?:PNEUS|UNID)/.exec(up);
    items.push({
      item_id: r.id,
      size: size.canonical,
      title: r.title,
      brand: BRANDS.find((b) => up.includes(b)) || null,
      price: String(r.price),
      quantity: kit ? Number(kit[1] || kit[2]) : 1,
      free_shipping: !!r.shipping?.free_shipping,
      permalink: r.permalink,
      thumbnail: String(r.thumbnail || "").replace("-I.jpg", "-O.jpg").replace("http://", "https://") || null,
      seller: r.seller?.nickname || null,
      sold: r.sold_quantity ?? null,
    });
  }
  await upsertMlItems(items);
  return items.length;
}

/** Ofertas exibíveis: só as que têm link de afiliado. */
export async function searchML(size: TireSize): Promise<Offer[]> {
  try {
    const rows = await linkedMlItemsBySize(size.canonical);
    return rows.map((r) => ({
      id: r.item_id,
      title: r.title,
      brand: r.brand || "",
      price: Number(r.price),
      quantity: r.quantity,
      freeShipping: r.free_shipping,
      url: r.url,
      thumbnail: r.thumbnail || "",
      seller: r.seller || "",
      sold: r.sold ?? undefined,
    }));
  } catch (e) {
    console.warn("ML offers falhou", e);
    return [];
  }
}
