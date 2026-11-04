import { getSettings } from "./db";

export const SITE_DEFAULT = {
  name: "Pneu pro Meu Carro",
  url: process.env.SITE_URL || "https://pneupromeucarro.com.br",
  description: "Descubra a medida de pneu original do seu carro e compare preços entre lojas, com etiqueta Inmetro e custo por km.",
};

export type SiteConfig = typeof SITE_DEFAULT & { title: string; gsc: string; ga4: string; noindexMin: number; homeH1: string; tpl: Record<string, string>; sameAs: string[]; twitter: string; ogImage: string; logo: string; robotsExtra: string[] };

/** Templates de title/description por tipo de página (admin → SEO). Placeholders: {medida} {min} {n} {carros} {marca} {modelo} {ano} {medidas} {marcaPneu} {medidasN} {modelosN} {site}. */
export const TPL_DEFAULT: Record<string, string> = {
  size_title: "Pneu {medida}: preços a partir de {min} por pneu",
  size_desc: "Compare {n} anúncios de pneu {medida} a partir de {min} por pneu. Medida usada em {carros}. Preço por pneu, kit ou unidade, atualizado todo dia.",
  car_title: "Pneu do {marca} {modelo} {ano}: medida original ({medidas}) e menor preço",
  car_desc: "Medida de pneu de fábrica do {marca} {modelo} {ano} por versão: {medidas}. Veja o menor preço por pneu hoje, com histórico.",
  brand_title: "Pneus {marcaPneu}: preços por medida, a partir de {min}",
  brand_desc: "{modelosN} pneus {marcaPneu} em {medidasN} medidas, com o menor preço por pneu em cada uma e comparação com o mercado.",
};
export function fill(tpl: string, vars: Record<string, string | number | undefined>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null || vars[k] === "" ? "" : String(vars[k]))).replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ").replace(/ a partir de\s*por pneu/g, "").trim();
}

/** Configuração do site (admin → SEO) com fallback. Cache de 60 s por processo. */
let cache: { at: number; cfg: SiteConfig } | null = null;
export async function getSite(): Promise<SiteConfig> {
  if (cache && Date.now() - cache.at < 60_000) return cache.cfg;
  const s = await getSettings(["site_url", "seo_title", "seo_description", "seo_gsc", "seo_ga4", "seo_noindex_min", "seo_home_h1", "seo_sameas", "seo_twitter", "seo_og_image", "seo_logo", "seo_robots_extra", ...Object.keys(TPL_DEFAULT).map((k) => `seo_tpl_${k}`)]).catch(() => ({} as Record<string, string>));
  const cfg: SiteConfig = {
    name: SITE_DEFAULT.name,
    url: (s.site_url || SITE_DEFAULT.url).replace(/\/$/, ""),
    description: s.seo_description || SITE_DEFAULT.description,
    title: s.seo_title || `${SITE_DEFAULT.name}: medida certa e menor preço`,
    gsc: s.seo_gsc || "",
    ga4: s.seo_ga4 || "",
    noindexMin: Number(s.seo_noindex_min) || 5,
    homeH1: s.seo_home_h1 || "Descubra o pneu do seu carro. Pague o menor preço por pneu.",
    tpl: Object.fromEntries(Object.entries(TPL_DEFAULT).map(([k, d]) => [k, s[`seo_tpl_${k}`] || d])),
    sameAs: (s.seo_sameas || "").split(/\n|,/).map((x) => x.trim()).filter((x) => /^https?:\/\//.test(x)),
    twitter: (s.seo_twitter || "").replace(/^@/, ""),
    ogImage: s.seo_og_image || "/og.png",
    logo: s.seo_logo || "/icon.svg",
    robotsExtra: (s.seo_robots_extra || "").split("\n").map((x) => x.trim()).filter(Boolean),
  };
  cache = { at: Date.now(), cfg };
  return cfg;
}
