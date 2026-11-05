import { getAiConfig, askJson } from "@/lib/ai";
export const dynamic = "force-dynamic";
export async function POST() {
  const cfg = await getAiConfig();
  if (!cfg.key) return new Response("Falta a chave de API.", { status: 400 });
  if (!cfg.provider) return new Response("Não reconheci o provedor: escolha Anthropic ou OpenAI.", { status: 400 });
  try {
    const t = await askJson(cfg, "Responda só com JSON.", 'Devolva {"ok":true,"modelo":"<seu nome>"}');
    return new Response(`OK (${cfg.provider} · ${cfg.model}): ${t.slice(0, 120)}`);
  } catch (e) { return new Response(`Falhou (${cfg.provider} · ${cfg.model}): ${String((e as Error).message).slice(0, 300)}`, { status: 502 }); }
}
