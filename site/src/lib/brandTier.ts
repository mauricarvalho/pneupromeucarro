/** Faixa de marca: vem do dicionário (src/data/brands.json). Usada para não deixar a home virar vitrine de marca de entrada e para etiquetar a lista. */
import { BRANDS, BY_BRAND, brandFromTitle as _brandFromTitle } from "./brandDict";
export type Tier = "premium" | "intermediaria" | "entrada";
export function brandTier(brand: string | null | undefined): Tier {
  const t = BY_BRAND[String(brand || "").toUpperCase()]?.tier;
  return t === "premium" || t === "intermediaria" ? t : "entrada";
}
export const TIER_LABEL: Record<Tier, string> = { premium: "marca premium", intermediaria: "intermediária", entrada: "entrada" };
export const PREMIUM = BRANDS.filter((b) => b.tier === "premium").map((b) => b.brand.toUpperCase());
export const KNOWN = BRANDS.filter((b) => b.tier !== "remold").map((b) => b.brand.toUpperCase());
export const brandFromTitle = _brandFromTitle;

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

/** Ordem de exibição das marcas: as famosas (premium) primeiro, da mais anunciada para a menos; depois intermediárias e de
 *  entrada em ordem alfabética — quem não conhece a marca procura pelo nome, não pela quantidade de anúncios. */
export function brandOrder(a: { brand: string; items?: number; label?: string }, b: { brand: string; items?: number; label?: string }): number {
  const rank = { premium: 0, intermediaria: 1, entrada: 2 } as const;
  const ta = brandTier(a.brand), tb = brandTier(b.brand);
  if (ta !== tb) return rank[ta] - rank[tb];
  return (a.label || a.brand).localeCompare(b.label || b.brand, "pt-BR");
}

/** Vendedor + origem: anúncios do Mercado Livre (id MLB…) mostram "· Mercado Livre"; loja direta (PneuStore etc.) já é a origem. */
export function sellerLabel(seller: string | null | undefined, itemId?: string | null): string {
  const n = sellerName(seller);
  return itemId && /^MLB/i.test(itemId) && n !== "Mercado Livre" ? `${n} · Mercado Livre` : n;
}
