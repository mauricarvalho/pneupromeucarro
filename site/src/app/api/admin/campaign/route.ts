import { buildCampaign, type Target, type Theme } from "@/lib/campaign";
import { getAdsConfig, adsReady, keywordIdeas } from "@/lib/ads";
import { getAiConfig, askJson } from "@/lib/ai";
import { getSite } from "@/lib/site";

export const dynamic = "force-dynamic";

/** POST {target} → campanha por template. POST {target, refine: true} → também pede variações à IA e valida limites. */
export async function POST(req: Request) {
  const { target, refine, theme, ideas } = (await req.json().catch(() => ({}))) as { target?: Target; refine?: boolean; theme?: Theme; ideas?: boolean };
  if (!target) return new Response("target obrigatório", { status: 400 });
  const site = await getSite();
  const base = buildCampaign(target, site.url, theme || "preco");
  let kw: unknown = undefined;
  if (ideas) { try { const c = await getAdsConfig(); kw = adsReady(c) ? await keywordIdeas(c, base.google.keywords.map((k) => k.text)) : { error: "Google Ads não conectado" }; } catch (e) { kw = { error: String((e as Error).message) }; } }
  if (!refine) return Response.json({ campaign: base, kw });
  try {
    const cfg = await getAiConfig();
    const system = `Você escreve anúncios em português do Brasil para um comparador de preços de pneus (afiliado; o usuário compra na loja). Regras: nunca prometa preço fixo ("a partir de" é ok), nunca invente marcas ou números além dos fornecidos, sem caixa alta, sem exclamação dupla, sem emojis. Responda SOMENTE um JSON com as chaves: headlines (15 strings, cada uma com no máximo 30 caracteres), descriptions (4 strings, máximo 90 caracteres), primary (3 textos para Instagram/Facebook, 1 a 3 frases, máximo 220 caracteres), metaHeadlines (3 strings, máximo 40), keywordsExtra (até 10 palavras-chave de pesquisa que o rascunho não tem).`;
    const user = `Alvo: ${JSON.stringify(target)}\nRascunho atual: ${JSON.stringify({ headlines: base.google.headlines, descriptions: base.google.descriptions, primary: base.meta.primary })}\nMelhore a variedade e a persuasão mantendo os fatos.`;
    const raw = await askJson(cfg, system, user);
    const m = /\{[\s\S]*\}/.exec(raw);
    const j = m ? JSON.parse(m[0]) : {};
    const str = (xs: unknown, max: number, n: number) => (Array.isArray(xs) ? xs.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter((x) => x && x.length <= max) : []).slice(0, n);
    const ai = {
      headlines: str(j.headlines, 30, 15),
      descriptions: str(j.descriptions, 90, 4),
      primary: str(j.primary, 220, 3),
      metaHeadlines: str(j.metaHeadlines, 40, 3),
      keywordsExtra: str(j.keywordsExtra, 80, 10),
    };
    return Response.json({ campaign: base, ai, kw, model: `${cfg.provider}/${cfg.model}` });
  } catch (e) {
    return Response.json({ campaign: base, kw, error: String((e as Error).message || e) });
  }
}
