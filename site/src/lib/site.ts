import { getSettings } from "./db";

export const SITE_DEFAULT = {
  name: "Pneu pro Meu Carro",
  url: process.env.SITE_URL || "https://pneupromeucarro.com.br",
  description: "Compare o preço por pneu entre Mercado Livre, PneuStore e outras lojas, veja a medida de fábrica do seu carro (marca, modelo, ano) e saiba se hoje é um bom dia para comprar. Grátis, sem cadastro.",
};

export type SiteConfig = typeof SITE_DEFAULT & { title: string; gsc: string; ga4: string; noindexMin: number; homeH1: string; tpl: Record<string, string>; sameAs: string[]; twitter: string; ogImage: string; logo: string; robotsExtra: string[] };

/** Templates de title/description por tipo de página (admin → SEO). Placeholders: {medida} {min} {n} {carros} {marca} {modelo} {ano} {medidas} {marcaPneu} {medidasN} {modelosN} {site}. */
export const TPL_DEFAULT: Record<string, string> = {
  size_title: "Pneu {medida}: preços a partir de {min} por pneu",
  size_desc: "Compare {n} anúncios de pneu {medida} a partir de {min} por pneu. Medida usada em {carros}. Preço por pneu, kit ou unidade, atualizado todo dia.",
  car_title: "Pneu do {modelo} {ano}: medida original e menor preço",
  car_desc: "Medida de pneu de fábrica do {marca} {modelo} {ano} por versão: {medidas}. Veja o menor preço por pneu hoje, com histórico.",
  brand_title: "Pneus {marcaPneu}: preços por medida, a partir de {min}",
  brand_desc: "Pneu {marcaPneu} é bom? Origem, faixa, reviews em vídeo e {modelosN} modelos em {medidasN} medidas com o menor preço por pneu, a partir de {min}.",
};
export { fill } from "./seoTpl";

/** Configuração do site (admin → SEO) com fallback. Cache de 60 s por processo. */
let cache: { at: number; cfg: SiteConfig } | null = null;
export async function getSite(): Promise<SiteConfig> {
  if (cache && Date.now() - cache.at < 60_000) return cache.cfg;
  const s = await getSettings(["site_url", "seo_title", "seo_description", "seo_gsc", "seo_ga4", "seo_noindex_min", "seo_home_h1", "seo_sameas", "seo_twitter", "seo_og_image", "seo_logo", "seo_robots_extra", ...Object.keys(TPL_DEFAULT).map((k) => `seo_tpl_${k}`)]).catch(() => ({} as Record<string, string>));
  const cfg: SiteConfig = {
    name: SITE_DEFAULT.name,
    url: (s.site_url || SITE_DEFAULT.url).replace(/\/$/, ""),
    description: s.seo_description || SITE_DEFAULT.description,
    title: s.seo_title || `${SITE_DEFAULT.name}: compare preço de pneu por medida e por carro`,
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

/** Título/descrição das páginas fixas (admin → SEO → Páginas). Chave = slug. */
export const PAGE_META_DEFAULT: Record<string, { title: string; description: string }> = {
  "pneu": { title: "Todas as medidas de pneu", description: "Lista de medidas de pneu de carros vendidos no Brasil, por aro, com os veículos que usam cada uma e o menor preço por pneu." },
  "marcas": { title: "Marcas de pneu: compare preços entre marcas", description: "Quanto cada marca custa em relação ao mercado, medida a medida. Compare até 3 marcas lado a lado." },
  "ferramentas": { title: "Ferramentas de pneu: calculadora de medidas, trocar aro, DOT, índice de carga, pressão e conversor de polegadas", description: "Utilitários gratuitos: compare medidas de pneu, descubra a idade pelo DOT, consulte índice de carga e velocidade, pressão certa e custo por km." },
  "calculadora": { title: "Calculadora de pneus: compare medidas, diâmetro, velocímetro e equivalentes", description: "Compare duas medidas de pneu: diferença de diâmetro e circunferência, rotações por km, velocidade real no velocímetro, tala recomendada e lista de medidas equivalentes dentro de ±3%." },
  "idade-do-pneu": { title: "Idade do pneu pelo DOT: descubra a semana e o ano de fabricação", description: "Digite os 4 últimos dígitos do código DOT e veja quando o pneu foi fabricado, quantos anos tem e se ainda é seguro usar. Regra dos 5, 8 e 10 anos explicada." },
  "indice-carga-velocidade": { title: "Índice de carga e velocidade do pneu: tabela e consulta (88H, 91V, 104T)", description: "Consulte o que significa o código depois da medida do pneu: índice de carga em kg por pneu e símbolo de velocidade em km/h. Tabela completa e regra para trocar." },
  "conversor-polegadas": { title: "Conversor de medida de pneu: polegadas (31x10.5 R15) para métrico (265/75 R15) e vice-versa", description: "Converta medidas de pneu de picape e 4x4 em polegadas (ex.: 31x10.50R15, 33x12.5R15) para o padrão métrico e o contrário, com a conta explicada e a diferença de diâmetro." },
  "pressao-dos-pneus": { title: "Pressão dos pneus: onde ver a calibragem certa, quanto colocar com carga e conversor psi/bar", description: "Como achar a pressão recomendada do seu carro (etiqueta da porta), quanto aumentar com carga ou viagem, por que o pneu quente marca mais, e conversor psi, bar e kPa." },
  "rodizio-alinhamento-balanceamento": { title: "Rodízio, alinhamento e balanceamento: quando fazer, como fazer e quanto custa", description: "Intervalos de rodízio por tipo de tração, esquema de troca (cruzado ou em linha), sinais de desalinhamento e desbalanceamento, e o que cobrar na oficina." },
  "precos": { title: "Painel de preços de pneu: histórico por medida, índice por marca e faixa", description: "Gráficos do preço por pneu no Brasil: mediana e menor preço por dia para cada medida, quais marcas custam mais ou menos que o mercado, e se hoje é um bom dia para comprar. Dados abertos, atualizados diariamente." },
  "sobre": { title: "Como funciona", description: "Como o site encontra a medida de pneu do seu carro e como compara pneus além do preço." },
  "como-ganhamos-dinheiro": { title: "Como ganhamos dinheiro", description: "Transparência: o site é gratuito e remunerado por comissões de afiliado quando você compra em lojas parceiras." },
};
export const TPL_EXTRA_DEFAULT: Record<string, string> = {
  trocar_title: "Trocar {medida} por aro {aro1} ou {aro2}: equivalentes",
  trocar_desc: "Quais pneus substituem {medida} mantendo o diâmetro (±3%): opções em aro {aro}, {aro1} e {aro2}, com diferença no velocímetro e tala recomendada.",
};
const pageKey = (slug: string) => `seo_page_${slug.replace(/[^a-z0-9]+/g, "_")}`;
/** Metadados de uma página fixa, com override do admin. */
export async function pageMeta(slug: string): Promise<{ title: string; description: string; alternates: { canonical: string } }> {
  const d = PAGE_META_DEFAULT[slug] || { title: slug, description: "" };
  const s = await getSettings([`${pageKey(slug)}_title`, `${pageKey(slug)}_desc`]).catch(() => ({} as Record<string, string>));
  return { title: s[`${pageKey(slug)}_title`] || d.title, description: s[`${pageKey(slug)}_desc`] || d.description, alternates: { canonical: "./" } };
}
export const pageMetaKeys = (slug: string) => ({ title: `${pageKey(slug)}_title`, desc: `${pageKey(slug)}_desc` });
export async function extraTpl(): Promise<Record<string, string>> {
  const s = await getSettings(Object.keys(TPL_EXTRA_DEFAULT).map((k) => `seo_tpl_${k}`)).catch(() => ({} as Record<string, string>));
  return Object.fromEntries(Object.entries(TPL_EXTRA_DEFAULT).map(([k, d]) => [k, s[`seo_tpl_${k}`] || d]));
}
