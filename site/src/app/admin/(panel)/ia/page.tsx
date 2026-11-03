import { getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";

export const dynamic = "force-dynamic";

export default async function Ia() {
  const v = await getSettings(["ai_provider", "ai_key", "ai_model"]);
  return (
    <>
      <h1>IA</h1>
      <p className="muted">Usada para refinar textos de campanha (e, depois, descrições de páginas). A chave fica no banco e só é enviada ao provedor escolhido. Custo típico: centavos por campanha.</p>
      <section className="adm-sec">
        <SettingsForm values={v} fields={[
          { key: "ai_provider", label: "Provedor", hint: "anthropic ou openai", placeholder: "anthropic" },
          { key: "ai_key", label: "Chave de API", type: "password", hint: "Anthropic: console.anthropic.com → API keys. OpenAI: platform.openai.com → API keys." },
          { key: "ai_model", label: "Modelo", placeholder: "claude-haiku-5-5 (Anthropic) ou gpt-4o-mini (OpenAI)", hint: "Vazio = padrão barato do provedor." },
        ]} />
      </section>
    </>
  );
}
