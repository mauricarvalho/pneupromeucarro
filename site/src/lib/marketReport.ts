// Relatório "Índice de preço de pneus": números citáveis gerados dos dados do site. Puro a partir das consultas.
import { marketIndexSizes, activeUnitPrices } from "./db";
import { brandTier, TIER_LABEL, type Tier } from "./brandTier";
import { FIXTURE_ON, fixtureItems } from "./fixture";

const median = (xs: number[]) => { const a = [...xs].sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : 0; };

export type Report = {
  month: string; items: number; sizes: number; brands: number;
  bySize: { size: string; now: number; before: number | null; delta: number | null; n: number }[];
  byTier: { tier: Tier; label: string; med: number; n: number; vsEntry: number }[];
  brandIdx: { brand: string; idx: number; n: number }[];
  cheapestSizes: { size: string; price: number }[]; priciestSizes: { size: string; price: number }[];
  biggestDrops: { size: string; delta: number; now: number }[]; biggestRises: { size: string; delta: number; now: number }[];
  kit4Share: number; freeShip: number;
};

export async function marketReport(): Promise<Report> {
  const rows = FIXTURE_ON ? fixtureItems().map((r) => ({ brand: r.brand || "?", size: r.size, u: Number(r.price) / r.quantity })) : await activeUnitPrices().catch(() => []);
  const sizesRaw = FIXTURE_ON ? [] : await marketIndexSizes().catch(() => []);
  const sizeMed: Record<string, number> = {};
  const bySizeRows: Record<string, number[]> = {};
  for (const r of rows) (bySizeRows[r.size] ||= []).push(r.u);
  for (const [s, xs] of Object.entries(bySizeRows)) sizeMed[s] = median(xs);
  const bySize = (sizesRaw.length ? sizesRaw : Object.entries(sizeMed).map(([size, now]) => ({ size, now, before: null, n: bySizeRows[size].length })))
    .map((x) => ({ ...x, delta: x.before ? (x.now / x.before - 1) * 100 : null })).sort((a, b) => a.size.localeCompare(b.size, undefined, { numeric: true }));
  const tierRows: Record<Tier, number[]> = { premium: [], intermediaria: [], entrada: [] };
  for (const r of rows) if (sizeMed[r.size]) tierRows[brandTier(r.brand)].push(r.u / sizeMed[r.size]);
  const entryMed = median(tierRows.entrada) || 1;
  const byTier = (["premium", "intermediaria", "entrada"] as Tier[]).map((t) => ({ tier: t, label: TIER_LABEL[t], med: median(tierRows[t]), n: tierRows[t].length, vsEntry: median(tierRows[t]) / entryMed }));
  const byBrand: Record<string, number[]> = {};
  for (const r of rows) if (sizeMed[r.size]) (byBrand[r.brand] ||= []).push(r.u / sizeMed[r.size]);
  const brandIdx = Object.entries(byBrand).filter(([, xs]) => xs.length >= 8).map(([brand, xs]) => ({ brand, idx: median(xs), n: xs.length })).sort((a, b) => a.idx - b.idx);
  const sizesSorted = Object.entries(sizeMed).map(([size, price]) => ({ size, price })).sort((a, b) => a.price - b.price);
  const withDelta = bySize.filter((x) => x.delta != null) as { size: string; delta: number; now: number }[];
  return {
    month: new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
    items: rows.length, sizes: Object.keys(sizeMed).length, brands: Object.keys(byBrand).length,
    bySize, byTier, brandIdx,
    cheapestSizes: sizesSorted.slice(0, 5), priciestSizes: sizesSorted.slice(-5).reverse(),
    biggestDrops: [...withDelta].sort((a, b) => a.delta - b.delta).slice(0, 5), biggestRises: [...withDelta].sort((a, b) => b.delta - a.delta).slice(0, 5),
    kit4Share: 0, freeShip: 0,
  };
}
