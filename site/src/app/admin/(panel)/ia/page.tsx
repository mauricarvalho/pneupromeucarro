import { getSettings } from "@/lib/db";
import { getAiConfig } from "@/lib/ai";
import SettingsForm from "../SettingsForm";
import AiTest from "./AiTest";

export const dynamic = "force-dynamic";

export default async function Ia() {
  const v = await getSettings(["ai_provider", "ai_key", "ai_model"]);
  const cfg = await getAiConfig();
  return (
    <>
      <h1>IA</h1>
      <div className="adm-cards">
        <div><b>{cfg.provider ? (cfg.provider === "anthropic" ? "Anthropic" : "OpenAI") : "—"}</b><span>provedor em uso{cfg.provider && !/openai|anthropic/.test((v.ai_provider || "").toLowerCase()) ? " (deduzido pela chave)" : ""}</span></div>
        <div><b>{cfg.key ? "ok" : "falta"}</b><span>chave de API</span></div>
        <div><b style={{ fontSize: 16 }}>{cfg.model}</b><span>modelo</span></div>
      </div>
      <AiTest />
      <p className="muted">Usada para refinar textos de campanha (e, depois, descrições de páginas). A chave fica no banco e só é enviada ao provedor escolhido. Custo típico: centavos por campanha.</p>
      <section className="adm-sec">
        <SettingsForm values={v} fields={[
          { key: "ai_provider", label: "Provedor", type: "select", options: [["anthropic", "Anthropic (Claude)"], ["openai", "OpenAI (GPT)"]], hint: "Pode deixar em branco: deduzimos pela chave (sk-ant- = Anthropic)." },
          { key: "ai_key", label: "Chave de API", type: "password", hint: "Anthropic: console.anthropic.com → API keys. OpenAI: platform.openai.com → API keys." },
          { key: "ai_model", label: "Modelo", placeholder: "claude-haiku-5-5 (Anthropic) ou gpt-4o-mini (OpenAI)", hint: "Vazio = padrão barato do provedor." },
        ]} />
      </section>
    </>
  );
}
