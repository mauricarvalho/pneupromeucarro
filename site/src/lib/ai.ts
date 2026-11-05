import { getSettings } from "./db";

export type AiConfig = { provider: "anthropic" | "openai" | ""; key: string; model: string };

export async function getAiConfig(): Promise<AiConfig> {
  const s = await getSettings(["ai_provider", "ai_key", "ai_model"]).catch(() => ({} as Record<string, string>));
  // Tolerante: "Claude", "Anthropic ", "OpenAI", "chatgpt"… e, se vazio, deduz pelo prefixo da chave (sk-ant- = Anthropic).
  const raw = (s.ai_provider || "").trim().toLowerCase();
  const key = (s.ai_key || "").trim();
  const provider = (/openai|gpt|chatgpt/.test(raw) ? "openai" : /anthropic|claude/.test(raw) ? "anthropic" : key.startsWith("sk-ant-") ? "anthropic" : key.startsWith("sk-") ? "openai" : "") as AiConfig["provider"];
  return { provider, key, model: (s.ai_model || "").trim() || (provider === "openai" ? "gpt-4o-mini" : "claude-haiku-5-5") };
}

/** Chama o provedor configurado pedindo JSON. Devolve o texto bruto; quem chama faz o parse e valida. */
export async function askJson(cfg: AiConfig, system: string, user: string): Promise<string> {
  if (!cfg.provider || !cfg.key) throw new Error("IA não configurada: defina provedor e chave em Admin → IA.");
  if (cfg.provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": cfg.key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: cfg.model, max_tokens: 2000, system, messages: [{ role: "user", content: user }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Anthropic ${r.status}: ${j?.error?.message || ""}`);
    return (j.content || []).map((c: { text?: string }) => c.text || "").join("");
  }
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.key}`, "content-type": "application/json" },
    body: JSON.stringify({ model: cfg.model, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${j?.error?.message || ""}`);
  return j.choices?.[0]?.message?.content || "";
}
