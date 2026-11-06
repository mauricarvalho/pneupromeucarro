import { getSettings, getSetting } from "@/lib/db";
import { authorizeUrl } from "@/lib/mlAuth";
import SettingsForm from "../SettingsForm";
import AdminTabs from "../AdminTabs";
import LomadeeTest from "./LomadeeTest";

export const dynamic = "force-dynamic";

export default async function Afiliados() {
  const v = await getSettings(["aff_ml_tool", "aff_ml_word", "aff_pneustore_link", "aff_lomadee_source", "aff_lomadee_key", "aff_lomadee_stores", "aff_store_links", "aff_awin_id", "aff_awin_token", "aff_amazon_tag"]);
  const mlUser = await getSetting("ml_user_id");
  const mlAuthUrl = process.env.MELI_APP_ID ? authorizeUrl(`${process.env.SITE_URL || "https://pneupromeucarro.vercel.app"}/api/ml/callback`) : null;
  return (
    <>
      <h1>Afiliados e links</h1>
      <p className="muted">O que está aqui vale na hora (sem redeploy) e tem prioridade sobre as variáveis de ambiente. Chaves de API ficam no banco; o segredo da app do ML continua só na Vercel.</p>

      <AdminTabs tabs={[{ id: "mercado-livre", label: "Mercado Livre" }, { id: "lomadee", label: "Lomadee" }, { id: "awin", label: "Awin" }, { id: "amazon", label: "Amazon" }]}>
        <div className="seo-fields" key="mercado-livre">
          <p className="muted" style={{ margin: 0 }}></p>
        <p>{mlUser ? `Conta autorizada (usuário ${mlUser}).` : "Conta ainda não autorizada."} {mlAuthUrl ? <a href={mlAuthUrl}>{mlUser ? "Autorizar de novo" : "Autorizar"}</a> : "Defina MELI_APP_ID e MELI_SECRET na Vercel."}</p>
        <SettingsForm values={v} fields={[
          { key: "aff_ml_word", label: "ID de afiliado (matt_word)", placeholder: "cama8244823", hint: "Seu código no Mercado Afiliados." },
          { key: "aff_ml_tool", label: "Ferramenta (matt_tool)", placeholder: "69502172", hint: "Guardado para referência. Verificado em 04/11/2026: o ML só contabiliza cliques de links gerados no painel (meli.la), que passam pela página social; o link direto com matt_tool não conta e fica desligado. Gere os links pela Fila de links do ML." },
        ]} />
        </div>
        <div className="seo-fields" key="lomadee">
          <p className="muted" style={{ margin: 0 }}>PneuStore, Magalu, Americanas e outras lojas</p>
        <SettingsForm values={v} fields={[
          { key: "aff_lomadee_source", label: "Source ID", hint: "Em Lomadee → Minhas fontes." },
          { key: "aff_lomadee_key", label: "App token (API)", type: "password", hint: "Lomadee → Desenvolvedor → Minhas aplicações → App Token. Com token + Source ID, o crawl diário também busca 'pneu <medida>' na API de ofertas do Lomadee: todas as lojas afiliadas entram no comparador com link já atribuído, identificadas pelo nome da loja." },
          { key: "aff_lomadee_stores", label: "Limitar a lojas (IDs, separados por vírgula; opcional)", placeholder: "5632,5766", hint: "Vazio = todas as lojas em que você está aprovado. Os IDs aparecem em Lomadee → Lojas." },
          { key: "aff_store_links", label: "Lojas parceiras (links de loja)", type: "textarea", placeholder: "PneuStore | https://lmdee.link/xxxx | frete grátis acima de R$ 299\nPneus Online | https://lmdee.link/yyyy", hint: "Uma por linha: Nome | link (lmdee.link ou deeplink) | observação opcional. Aparecem em 'Procure também em' nas páginas de medida e de carro e no rodapé, com rel=sponsored." },
        ]} />
        <LomadeeTest />
        </div>
        <div className="seo-fields" key="awin">
          <p className="muted" style={{ margin: 0 }}>Carrefour e outros</p>
        <SettingsForm values={v} fields={[
          { key: "aff_awin_id", label: "Publisher ID" },
          { key: "aff_awin_token", label: "API token", type: "password" },
        ]} />
        </div>
        <div className="seo-fields" key="amazon">
          <p className="muted" style={{ margin: 0 }}></p>
        <SettingsForm values={v} fields={[{ key: "aff_amazon_tag", label: "Tag de associado", placeholder: "pneupromeucar-20" }]} />
        </div>
      </AdminTabs>
    </>
  );
}
