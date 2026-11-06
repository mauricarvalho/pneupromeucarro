import { getSettings } from "./db";
import { brandOrder } from "./brandTier";
import { brandSizeStats, sizeMedians, brandThumbs, type BrandSizeRow } from "./db";

export const brandSlug = (b: string) => b.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const brandLabel = (b: string) => b.split(" ").map((w) => (w ? w.charAt(0) + w.slice(1).toLowerCase() : w)).join(" ");

export type BrandSummary = {
  brand: string; slug: string; label: string; thumb: string | null;
  sizes: number; models: number; items: number; min: number; freePct: number;
  /** Índice de preço: mediana, entre as medidas, de (menor preço da marca ÷ mediana da medida). 1,00 = preço de mercado; 0,80 = 20% abaixo. */
  index: number | null;
  perSize: { size: string; min: number; models: number; rel: number | null }[];
};

const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

/** Resumo de todas as marcas, ordenado por quantidade de anúncios. Só marcas com 2+ medidas (uma medida só não é "marca", é um anúncio). */
export async function hiddenBrandSlugs(): Promise<Set<string>> {
  const s = await getSettings(["site_hidden_brands"]).catch(() => ({} as Record<string, string>));
  return new Set((s.site_hidden_brands || "").split(",").map((x) => x.trim()).filter(Boolean));
}

/** includeHidden também traz marcas com 1 medida só (o admin precisa vê-las para dar logo); o site exige ≥ 2 medidas. */
export async function brandSummaries(opts: { includeHidden?: boolean } = {}): Promise<BrandSummary[]> {
  const [rows, med, thumbs] = await Promise.all([brandSizeStats(), sizeMedians(), brandThumbs()]).catch(() => [[], {}, {}] as [BrandSizeRow[], Record<string, number>, Record<string, string>]);
  const hidden = opts.includeHidden ? new Set<string>() : await hiddenBrandSlugs();
  const by = new Map<string, BrandSizeRow[]>();
  for (const r of rows) by.set(r.brand, [...(by.get(r.brand) || []), r]);
  const out: BrandSummary[] = [];
  for (const [brand, rs] of by) {
    const perSize = rs.map((r) => ({ size: r.size, min: r.min, models: r.models, rel: med[r.size] ? r.min / med[r.size] : null }))
      .sort((a, b) => a.size.localeCompare(b.size, undefined, { numeric: true }));
    const items = rs.reduce((a, r) => a + r.items, 0);
    out.push({
      brand, slug: brandSlug(brand), label: brandLabel(brand), thumb: thumbs[brand] || null,
      sizes: rs.length, models: rs.reduce((a, r) => a + r.models, 0), items,
      min: Math.min(...rs.map((r) => r.min)), freePct: Math.round((rs.reduce((a, r) => a + r.free, 0) / items) * 100),
      index: median(perSize.map((p) => p.rel).filter((x): x is number => x != null)),
      perSize,
    });
  }
  return out.filter((b) => (opts.includeHidden || b.sizes >= 2) && !hidden.has(b.slug)).sort(brandOrder);
}

