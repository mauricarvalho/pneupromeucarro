/** Faixa de marca: usada para não deixar a home virar vitrine de marca de entrada e para etiquetar a lista. */
const PREMIUM = ["PIRELLI","GOODYEAR","BRIDGESTONE","MICHELIN","CONTINENTAL","DUNLOP","FIRESTONE","HANKOOK","YOKOHAMA","KUMHO","TOYO","FALKEN","BFGOODRICH","GENERAL","COOPER","NEXEN","MAXXIS"];
const MID = ["WESTLAKE","LINGLONG","TRIANGLE","SAILUN","GITI","KENDA","NANKANG","LANDSAIL","GOODRIDE","DOUBLESTAR","ROADSTONE","BARUM","SEIBERLING","FORMULA","DELINTE","XBRI","ITARO","APLUS","SUNFULL","HIFLY","ROADX","AUSTONE","ATLAS","SPEEDMAX","CACHLAND","JOYROAD"];
export type Tier = "premium" | "intermediaria" | "entrada";
export function brandTier(brand: string | null | undefined): Tier {
  const b = String(brand || "").toUpperCase();
  if (PREMIUM.includes(b)) return "premium";
  if (MID.includes(b)) return "intermediaria";
  return "entrada";
}
export const TIER_LABEL: Record<Tier, string> = { premium: "marca premium", intermediaria: "intermediária", entrada: "entrada" };
// Marcas de entrada vendidas pelas lojas parceiras: reconhecidas no título (senão o anúncio sai como marca "PNEU").
const ENTRY = ["ROADWING","SUNNY","TORNEL","ONYX","SUZUKA","EASYMAX","GRIPMASTER","IRIS","COTECHOO","BLACKARROW","AUTOGREEN","APTANY","MIRAGE","DURABLE","WANLI","ROADCRUZA","COMFORSER","HABILEAD","LEAO","MINNELL","ZEETEX","LANVIGATOR","GOALSTAR","INVOVIC","ARIVO","FIREMAX","ROADMARCH","ILINK","HAIDA","SPORTRAK","THREE-A","RAPID","HORIZON","TRACMAX","ROTALLA","DAVANTI","EVERGREEN","DOUBLE COIN","AOSEN","OVATION","WINDFORCE","ANTARES","FULLRUN","CHENGSHAN","TORQUE","GREMAX","SONAR","RYDANZ","ZMAX","PACE","BOTO","GRENLANDER","HILO","JINYU","FARROAD","SUNWIDE","TRAZANO","ARMSTRONG","KAPSEN","WESTLAKE PRO","MATADOR","SEMPERIT","UNIROYAL","FORTUNE","FEDERAL","ACHILLES","DEESTONE","MAXTREK","POWERTRAC","ACCELERA","MASSIMO","SUPERIA","HEADWAY","GOODTRIP","SAFERICH","LANDSPIDER","TRIANGLE PRO"];
export const KNOWN = [...PREMIUM, ...MID, ...ENTRY];
/** Marca pelo título: a que aparece PRIMEIRO no texto ("Barum by Continental" é Barum), não a primeira da lista. */
export function brandFromTitle(title: string | null | undefined): string | null {
  const t = String(title || "").toUpperCase();
  let best: { b: string; i: number } | null = null;
  for (const b of KNOWN) { const m = new RegExp(`(^|[^A-Z])${b}(?=[^A-Z]|$)`).exec(t); if (m && (!best || m.index < best.i)) best = { b, i: m.index }; }
  return best?.b || null;
}

/** Apelido do vendedor do ML ("CESARIPNEUSLTDA") em algo legível; lojistas conhecidos pelo nome certo. */
const SELLERS: Record<string, string> = { PNEUSTORE: "PneuStore", PNEUBEST: "PneuBest", PNEUNET: "Pneunet", HIPERVAREJO: "Hipervarejo", PNEUSMAIS: "Pneus Mais", "PNEUS MAIS": "Pneus Mais", MAGAZINELUIZA: "Magazine Luiza", CARREFOUR: "Carrefour", DPASCHOAL: "DPaschoal", "GBG PNEUS": "GBG Pneus" };
export function sellerName(s: string | null | undefined): string {
  if (!s) return "Mercado Livre";
  const up = s.toUpperCase().trim().replace(/[_.-]+/g, " ");
  if (SELLERS[up]) return SELLERS[up];
  if (/^[A-Z0-9 ]+$/.test(up)) {
    const words = up.replace(/(PNEUS?|COMERCIO|LTDA|DISTRIBUIDORA|AUTO|CENTER|SHOP|STORE|IMPORT|EXPORT|OFICIAL|MERCADO|LIVRE|RODAS)/g, " $1 ").replace(/(\d+)([A-Z])/g, "$1 $2").replace(/([A-Z])(\d+)/g, "$1 $2").replace(/\s+/g, " ").trim().split(" ");
    return words.map((w) => (w.length <= 2 ? w : w.charAt(0) + w.slice(1).toLowerCase())).join(" ");
  }
  return s;
}
