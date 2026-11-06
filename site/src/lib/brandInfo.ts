// Fatos estáveis por marca (origem, grupo, site, posicionamento) — do dicionário src/data/brands.json.
import { BRANDS, BY_BRAND } from "./brandDict";
export const BRAND_INFO: Record<string, { country: string; group?: string; since?: number; site?: string; note: string }> = Object.fromEntries(
  BRANDS.map((b) => [b.brand.toUpperCase(), { country: b.country, group: b.group || undefined, since: b.since || undefined, site: b.site || undefined, note: b.note || "" }]),
);
/** Bandeira (emoji) por país de origem. "China (marca brasileira)" mostra as duas. */
const FLAG: Record<string, string> = { "Vietnã": "🇻🇳", "Itália": "🇮🇹", "Estados Unidos": "🇺🇸", "Japão": "🇯🇵", "França": "🇫🇷", "Alemanha": "🇩🇪", "Reino Unido": "🇬🇧", "Coreia do Sul": "🇰🇷", "Taiwan": "🇹🇼", "China": "🇨🇳", "Singapura": "🇸🇬", "Índia": "🇮🇳", "República Tcheca": "🇨🇿", "Brasil": "🇧🇷", "Tailândia": "🇹🇭", "Indonésia": "🇮🇩", "Bélgica": "🇧🇪", "Holanda": "🇳🇱", "Países Baixos": "🇳🇱", "Turquia": "🇹🇷", "Polônia": "🇵🇱", "Eslovênia": "🇸🇮", "Sérvia": "🇷🇸", "Argentina": "🇦🇷", "Malásia": "🇲🇾", "Eslováquia": "🇸🇰", "Áustria": "🇦🇹", "Espanha": "🇪🇸", "Luxemburgo": "🇱🇺", "Suécia": "🇸🇪", "Rússia": "🇷🇺", "Finlândia": "🇫🇮", "Canadá": "🇨🇦", "México": "🇲🇽", "Hong Kong": "🇭🇰", "Emirados Árabes": "🇦🇪", "Emirados Árabes Unidos": "🇦🇪" };
export function brandFlag(brand: string): { flag: string; country: string } | null {
  const i = BY_BRAND[brand.toUpperCase()]; if (!i) return null;
  const base = i.country.replace(/ \(.*\)$/, ""); const br = /brasileira/.test(i.country);
  return { flag: (FLAG[base] || "") + (br ? "🇧🇷" : ""), country: br ? `Marca brasileira, fabricada na ${base}` : `Origem: ${i.country}` };
}
export const brandInfo = (brand: string) => BRAND_INFO[brand.toUpperCase()] || null;
