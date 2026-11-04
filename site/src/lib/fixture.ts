// Dados sintéticos para rodar o site sem banco (PMC_FIXTURE=1): screenshots, revisão visual, testes de layout.
// Determinístico (seed fixa) para as capturas serem comparáveis entre builds. Nunca ativo em produção.
import type { MlItemRow, BrandSizeRow } from "./db";

export const FIXTURE_ON = process.env.PMC_FIXTURE === "1" && !process.env.DATABASE_URL;

let seed = 7;
const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];

const SIZES = ["175/70 R13", "165/70 R14", "175/65 R14", "175/70 R14", "185/70 R14", "185/60 R15", "185/65 R15", "195/55 R15", "195/55 R16", "195/60 R16", "195/65 R15", "205/55 R16", "205/60 R16", "205/65 R16", "205/50 R17", "215/55 R17", "215/60 R17", "215/65 R16", "225/45 R17", "225/50 R17", "225/55 R18", "265/65 R17", "265/70 R16", "235/60 R18", "245/70 R16"];
const BRANDS: [string, string[], number][] = [
  ["PIRELLI", ["Cinturato P1", "Cinturato P7", "Scorpion ATR", "P400 Evo", "Powergy"], 1.25], ["GOODYEAR", ["Assurance MaxLife", "EfficientGrip Performance", "Kelly Edge Touring", "Wrangler AT"], 1.2],
  ["BRIDGESTONE", ["Ecopia EP150", "Turanza T005", "Dueler H/T"], 1.22], ["MICHELIN", ["Primacy 4", "Pilot Sport 5", "LTX Force"], 1.4], ["CONTINENTAL", ["PowerContact 2", "ContiSportContact 5", "CrossContact"], 1.3],
  ["DUNLOP", ["SP Touring R1", "Sport Maxx 050+"], 1.1], ["FIRESTONE", ["F-700", "F-600", "Destination AT"], 1.0], ["HANKOOK", ["Kinergy Eco2 K435", "Dynapro HP2"], 1.05], ["YOKOHAMA", ["BluEarth ES32", "Geolandar AT G015"], 1.12],
  ["WESTLAKE", ["Zupereco Z-107", "RP18"], 0.75], ["LINGLONG", ["Crosswind HP010", "GreenMax"], 0.72], ["XBRI", ["Fastway F1", "Sport Plus 2", "Premium F1"], 0.68], ["DELINTE", ["DH2", "DS2", "D7 Thunder"], 0.7], ["ITARO", ["IT201", "IT202"], 0.66], ["TRIANGLE", ["TE301", "TR292"], 0.7], ["SAILUN", ["Atrezzo Elite", "Terramax"], 0.74],
];
const SELLERS = ["PNEUSTORE", "CESARIPNEUSLTDA", "LOJAOFICIALPIRELLI", "PODIUMPNEUS03", "DPAULAPNEUS", "MERCADOLIVRE_OFICIAL", "GBGPNEUS", "RODAPNEUS"];
const THUMB = "https://http2.mlstatic.com/D_NQ_NP_2X_600-600-F.webp";
const base = (size: string) => { const [w, a, r] = size.match(/\d+/g)!.map(Number); return 120 + w * 1.1 + (r - 13) * 55 + (70 - a) * 1.2; };

let cache: (MlItemRow & { url: string | null })[] | null = null;
export function fixtureItems(): (MlItemRow & { url: string | null })[] {
  if (cache) return cache;
  seed = 7;
  const out: (MlItemRow & { url: string | null })[] = [];
  let n = 1000;
  for (const size of SIZES) for (const [brand, models, k] of BRANDS) {
    const count = size === "185/65 R15" || size === "205/55 R16" ? 4 : rnd() < 0.55 ? 2 : rnd() < 0.5 ? 1 : 0;
    for (let i = 0; i < count; i++) {
      const model = pick(models); const q = rnd() < 0.3 ? 4 : rnd() < 0.15 ? 2 : 1;
      const unit = Math.round(base(size) * k * (0.85 + rnd() * 0.3)); n++;
      out.push({ item_id: `MLB${n}`, size, title: `${q > 1 ? `Kit ${q} Pneus ` : "Pneu "}${size} ${brand.charAt(0) + brand.slice(1).toLowerCase()} ${model} ${88 + Math.floor(rnd() * 8)}${pick(["H", "T", "V"])}`, brand, price: String(unit * q), quantity: q, free_shipping: rnd() < 0.8, permalink: `https://produto.mercadolivre.com.br/MLB-${n}`, thumbnail: THUMB, seller: pick(SELLERS), sold: rnd() < 0.5 ? Math.floor(rnd() * 400) : null, url: `https://meli.la/${n}` });
    }
  }
  cache = out; return out;
}
const unit = (r: MlItemRow) => Number(r.price) / r.quantity;
const day = (off: number) => new Date(Date.now() - off * 864e5).toISOString().slice(0, 10);

export const fx = {
  mlItemsBySize: (size: string) => fixtureItems().filter((r) => r.size === size).sort((a, b) => unit(a) - unit(b)),
  mlItemsByBrand: (brand: string) => fixtureItems().filter((r) => r.brand === brand).sort((a, b) => unit(a) - unit(b)),
  minPriceBySize: () => { const o: Record<string, { price: number; n: number }> = {}; for (const r of fixtureItems()) { const u = unit(r); o[r.size] = { price: Math.min(o[r.size]?.price ?? Infinity, u), n: (o[r.size]?.n || 0) + 1 }; } return o; },
  topDeals: (limit: number) => fixtureItems().map((r) => ({ ...r, unit: unit(r) })).sort((a, b) => a.unit - b.unit).slice(0, limit),
  priceDrops: (limit: number) => fixtureItems().filter((_, i) => i % 23 === 0).slice(0, limit).map((r) => ({ ...r, unit: unit(r), before: unit(r) * 1.08 })),
  brandSizeStats: (): BrandSizeRow[] => { const m = new Map<string, BrandSizeRow & { titles: Set<string> }>(); for (const r of fixtureItems()) { if (!r.brand) continue; const k = `${r.brand}|${r.size}`; const x = m.get(k) || { brand: r.brand, size: r.size, min: Infinity, models: 0, items: 0, free: 0, titles: new Set() }; x.min = Math.min(x.min, unit(r)); x.items++; x.free += r.free_shipping ? 1 : 0; x.titles.add(r.title); m.set(k, x); } return [...m.values()].map(({ titles, ...x }) => ({ ...x, models: titles.size })); },
  sizeMedians: () => { const by: Record<string, number[]> = {}; for (const r of fixtureItems()) (by[r.size] ||= []).push(unit(r)); return Object.fromEntries(Object.entries(by).map(([s, xs]) => { const a = xs.sort((p, q) => p - q); return [s, a[Math.floor(a.length / 2)]]; })); },
  brandThumbs: () => Object.fromEntries(BRANDS.map(([b]) => [b, THUMB])),
  priceHistoryBySize: (size: string) => Object.fromEntries(fx.mlItemsBySize(size).map((r) => { seed = Number(r.item_id.slice(3)); const u = unit(r); return [r.item_id, Array.from({ length: 30 }, (_, i) => ({ d: day(29 - i), p: Math.round(u * (1 + (rnd() - 0.5) * 0.08)) }))]; })),
  sizeAvg30: (size: string) => { const xs = fx.mlItemsBySize(size); return xs.length ? { avg: xs.reduce((a, r) => a + unit(r), 0) / xs.length * 1.03, days: 30 } : null; },
  inventoryStats: () => ({ items: fixtureItems().length, priced: fixtureItems().length, sizes: SIZES.length, products: 400, sellers: SELLERS.length }),
  logoSlugs: () => new Set<string>(),
};
