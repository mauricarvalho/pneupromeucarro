import { getSettings } from "./db";

export type AffiliateConfig = { mlTool: string; mlWord: string; pneustoreLink: string; lomadeeSource: string; awinId: string; amazonTag: string };

/** Configuração de afiliados: banco (admin) com fallback para variáveis de ambiente. Cache por 60 s no processo. */
let cache: { at: number; cfg: AffiliateConfig } | null = null;
export async function getAffiliateConfig(): Promise<AffiliateConfig> {
  if (cache && Date.now() - cache.at < 60_000) return cache.cfg;
  const s = await getSettings(["aff_ml_tool", "aff_ml_word", "aff_pneustore_link", "aff_lomadee_source", "aff_awin_id", "aff_amazon_tag"]).catch(() => ({} as Record<string, string>));
  const cfg: AffiliateConfig = {
    mlTool: s.aff_ml_tool || process.env.ML_MATT_TOOL || "",
    mlWord: s.aff_ml_word || process.env.ML_AFFILIATE_ID || "cama8244823",
    pneustoreLink: s.aff_pneustore_link || "",
    lomadeeSource: s.aff_lomadee_source || "",
    awinId: s.aff_awin_id || "",
    amazonTag: s.aff_amazon_tag || "",
  };
  cache = { at: Date.now(), cfg };
  return cfg;
}

/** Link do anúncio do ML com atribuição. Prioridade: link curto gerado pelo painel (comprovadamente contado);
 *  senão direto com matt_word/matt_tool quando configurado; senão permalink puro. */
export function mlAffiliateUrl(cfg: AffiliateConfig, permalink: string, short: string | null): string {
  if (short) return short;
  // Verificado em 04/11/2026: o ML só atribui cliques que passam pela página "social" do link gerado no painel
  // (matt_d2id/matt_tracing_id criados lá). O formato antigo ?matt_word&matt_tool não conta. Fica desligado por padrão.
  if (cfg.mlTool && process.env.ML_DIRECT_LINKS === "1") {
    try { const u = new URL(permalink); u.searchParams.set("matt_word", cfg.mlWord); u.searchParams.set("matt_tool", cfg.mlTool); return u.toString(); } catch { return permalink; }
  }
  return short || permalink;
}
