import { getSettings } from "./db";

export const SITE_DEFAULT = {
  name: "Pneu pro Meu Carro",
  url: process.env.SITE_URL || "https://pneupromeucarro.com.br",
  description: "Descubra a medida de pneu original do seu carro e compare preços entre lojas, com etiqueta Inmetro e custo por km.",
};

export type SiteConfig = typeof SITE_DEFAULT & { title: string; gsc: string; ga4: string; noindexMin: number; homeH1: string };

/** Configuração do site (admin → SEO) com fallback. Cache de 60 s por processo. */
let cache: { at: number; cfg: SiteConfig } | null = null;
export async function getSite(): Promise<SiteConfig> {
  if (cache && Date.now() - cache.at < 60_000) return cache.cfg;
  const s = await getSettings(["site_url", "seo_title", "seo_description", "seo_gsc", "seo_ga4", "seo_noindex_min", "seo_home_h1"]).catch(() => ({} as Record<string, string>));
  const cfg: SiteConfig = {
    name: SITE_DEFAULT.name,
    url: (s.site_url || SITE_DEFAULT.url).replace(/\/$/, ""),
    description: s.seo_description || SITE_DEFAULT.description,
    title: s.seo_title || `${SITE_DEFAULT.name}: medida certa e menor preço`,
    gsc: s.seo_gsc || "",
    ga4: s.seo_ga4 || "",
    noindexMin: Number(s.seo_noindex_min) || 5,
    homeH1: s.seo_home_h1 || "Descubra o pneu do seu carro. Pague o menor preço por pneu.",
  };
  cache = { at: Date.now(), cfg };
  return cfg;
}
