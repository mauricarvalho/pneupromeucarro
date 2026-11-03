import { getSettings, getSetting } from "@/lib/db";
import { authorizeUrl } from "@/lib/mlAuth";
import SettingsForm from "../SettingsForm";

export const dynamic = "force-dynamic";

export default async function Afiliados() {
  const v = await getSettings(["aff_ml_tool", "aff_ml_word", "aff_pneustore_link", "aff_lomadee_source", "aff_lomadee_key", "aff_awin_id", "aff_awin_token", "aff_amazon_tag"]);
  const mlUser = await getSetting("ml_user_id");
  const mlAuthUrl = process.env.MELI_APP_ID ? authorizeUrl(`${process.env.SITE_URL || "https://pneupromeucarro.vercel.app"}/api/ml/callback`) : null;
  return (
    <>
      <h1>Afiliados e links</h1>
      <p className="muted">O que está aqui vale na hora (sem redeploy) e tem prioridade sobre as variáveis de ambiente. Chaves de API ficam no banco; o segredo da app do ML continua só na Vercel.</p>

      <section className="adm-sec">
        <h2>Mercado Livre</h2>
        <p>{mlUser ? `Conta autorizada (usuário ${mlUser}).` : "Conta ainda não autorizada."} {mlAuthUrl ? <a href={mlAuthUrl}>{mlUser ? "Autorizar de novo" : "Autorizar"}</a> : "Defina MELI_APP_ID e MELI_SECRET na Vercel."}</p>
        <SettingsForm values={v} fields={[
          { key: "aff_ml_word", label: "ID de afiliado (matt_word)", placeholder: "cama8244823", hint: "Seu código no Mercado Afiliados." },
          { key: "aff_ml_tool", label: "Ferramenta (matt_tool)", placeholder: "69502172", hint: "Número que aparece nos links gerados pelo painel do Mercado Afiliados. Com ele, todo anúncio sai com link direto de afiliado; vazio = usa os links meli.la da fila." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Lomadee (PneuStore)</h2>
        <SettingsForm values={v} fields={[
          { key: "aff_lomadee_source", label: "Source ID", hint: "Em Lomadee → Minhas fontes." },
          { key: "aff_lomadee_key", label: "App token (API)", type: "password", hint: "Para importar o feed de ofertas da PneuStore (próxima fase)." },
          { key: "aff_pneustore_link", label: "Deeplink da PneuStore", placeholder: "https://redir.lomadee.com/v2/deeplink?...&url=", hint: "Prefixo do deeplink; a URL do produto é anexada no fim. Quando preenchido, cada medida ganha 'ver na PneuStore'." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Awin (Carrefour e outros)</h2>
        <SettingsForm values={v} fields={[
          { key: "aff_awin_id", label: "Publisher ID" },
          { key: "aff_awin_token", label: "API token", type: "password" },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Amazon</h2>
        <SettingsForm values={v} fields={[{ key: "aff_amazon_tag", label: "Tag de associado", placeholder: "pneupromeucar-20" }]} />
      </section>
    </>
  );
}
