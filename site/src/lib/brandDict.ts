// Dicionário de marcas (fonte única): src/data/brands.json, pesquisado marca a marca (origem, grupo, site, faixa, modelos).
// Tudo que classifica marca no site passa por aqui: ML, feed do Lomadee, crawl das lojas e a reclassificação do admin.
import raw from "@/data/brands.json";
import modelMap from "@/data/model-to-brand.json";

export type BrandEntry = { brand: string; label: string; aliases?: string[]; country: string; group?: string | null; since?: number | null; site?: string | null; tier: "premium" | "intermediaria" | "entrada" | "remold"; models?: string[]; note?: string };
const DATA = (raw as { brands: BrandEntry[] }).brands;
export const BRANDS: BrandEntry[] = DATA;
export const BY_BRAND: Record<string, BrandEntry> = Object.fromEntries(DATA.map((b) => [b.brand.toUpperCase(), b]));

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9+/\- ]/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]*");

// Nome/apelido → marca canônica. Apelidos mais longos primeiro ("KELLY BY GOODYEAR" antes de "GOODYEAR").
const ALIASES: { re: RegExp; brand: string; len: number }[] = [];
for (const b of DATA) for (const a of [b.brand, ...(b.aliases || [])]) ALIASES.push({ re: new RegExp(`(?:^|[^A-Z0-9])${esc(norm(a))}(?=$|[^A-Z0-9])`), brand: b.brand.toUpperCase(), len: a.length });
ALIASES.sort((x, y) => y.len - x.len);
// Modelo que costuma aparecer sem a marca ("Argos 215/45 R17") → marca. Também os modelos listados no dicionário.
const MODEL_TO_BRAND: { re: RegExp; brand: string; len: number }[] = [];
for (const [m, b] of Object.entries(modelMap as Record<string, string>)) MODEL_TO_BRAND.push({ re: new RegExp(`(?:^|[^A-Z0-9])${esc(norm(m))}(?=$|[^A-Z0-9])`), brand: b.toUpperCase(), len: m.length });
for (const b of DATA) for (const m of b.models || []) if (m.length >= 5 && !/^\d/.test(m)) MODEL_TO_BRAND.push({ re: new RegExp(`(?:^|[^A-Z0-9])${esc(norm(m))}(?=$|[^A-Z0-9])`), brand: b.brand.toUpperCase(), len: m.length });
MODEL_TO_BRAND.sort((x, y) => y.len - x.len);

/** Marca pelo título: o apelido que aparece PRIMEIRO no texto ("Kit 4 Pneu Barum by Continental" é Barum). */
export function brandFromTitle(title: string | null | undefined): string | null {
  const t = norm(String(title || ""));
  let best: { b: string; i: number; len: number } | null = null;
  for (const a of ALIASES) { const m = a.re.exec(t); if (m && (!best || m.index < best.i || (m.index === best.i && a.len > best.len))) best = { b: a.brand, i: m.index, len: a.len }; }
  return best?.b || null;
}
/** Marca pelo modelo, quando o título não cita a marca ("Pneu Argos 215/45 R17" → ROADKING). */
export function brandFromModel(title: string | null | undefined): string | null {
  const t = norm(String(title || ""));
  for (const m of MODEL_TO_BRAND) if (m.re.test(t)) return m.brand;
  return null;
}
/** Atributo "marca" vindo da loja/ML: só vale se for uma marca do dicionário (ou apelido); senão é lixo de vendedor. */
export function brandFromAttr(attr: string | null | undefined): string | null {
  const a = norm(String(attr || "")); if (!a) return null;
  if (BY_BRAND[a]) return a;
  const hit = brandFromTitle(a); // "GENERAL TIRE", "KELLY BY GOODYEAR": o atributo É o nome (curto), não uma frase com a marca dentro
  return hit && a.length <= norm(hit).length + 14 ? hit : null;
}
/** Ordem de confiança: título (marca) → título (modelo) → atributo da loja. */
export function resolveBrand(title: string, attr?: string | null): string | null {
  return brandFromTitle(title) || brandFromModel(title) || brandFromAttr(attr);
}
/** Não é pneu novo de carro: remold/recauchutado, câmara de ar, protetor, roda. Fica fora do banco. */
export function isNotNewTire(title: string | null | undefined): boolean {
  return /\b(REMOLD\w*|RECAUCHUT\w*|RECAPAD\w*|REFORMAD\w*|CAMARA DE AR|C[ÂA]MARA|PROTETOR|RODA DE LIGA|JOGO DE RODAS|ESTEPE USADO|USADO)\b/i.test(norm(String(title || "")));
}
export const brandLabelOf = (b: string) => BY_BRAND[b.toUpperCase()]?.label || b.split(" ").map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
