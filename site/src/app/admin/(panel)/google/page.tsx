import { getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";
import GoogleTest from "./GoogleTest";
import AdsConnect from "./AdsConnect";
import AdminTabs from "../AdminTabs";
import { ADS_KEYS } from "@/lib/ads";

export const dynamic = "force-dynamic";

export default async function Google({ searchParams }: { searchParams: Promise<{ ads?: string }> }) {
  const { ads } = await searchParams;
  const v = await getSettings(["seo_ga4", "g_gtm", "seo_gsc", "g_ads_id", "g_ads_label", "g_sa_json", "g_gsc_site", "g_ga4_property", ...ADS_KEYS]);
  return (
    <>
      <h1>Google</h1>
      <p className="muted">Tudo do Google num lugar: medição (GA4/Tag Manager), Search Console, Google Ads e a conta de serviço que permite ler os relatórios aqui no admin.</p>

      <AdminTabs initial={ads ? "google-ads-api" : undefined} tabs={[{ id: "medi-o-no-site", label: "Medição no site" }, { id: "google-ads", label: "Google Ads" }, { id: "google-ads-api", label: "Google Ads API" }, { id: "search-console", label: "Search Console" }, { id: "conta-de-servi-o", label: "Conta de serviço" }]}>
        <div className="seo-fields" key="medi-o-no-site">
        <SettingsForm values={v} fields={[
          { key: "seo_ga4", label: "GA4: ID de medição", placeholder: "G-XXXXXXXXXX", hint: "Analytics → Admin → Fluxos de dados → Web. Todo clique em oferta vira o evento click_offer (loja, anúncio, medida, página)." },
          { key: "g_gtm", label: "Tag Manager: ID do contêiner (opcional)", placeholder: "GTM-XXXXXXX", hint: "Se preencher, o GTM é carregado e o evento click_offer vai para o dataLayer; configure o GA4 dentro do GTM e deixe o campo acima vazio para não medir duas vezes." },
        ]} />
        </div>
        <div className="seo-fields" key="google-ads">
        <SettingsForm values={v} fields={[
          { key: "g_ads_id", label: "ID de conversão", placeholder: "AW-123456789", hint: "DEIXE VAZIO se a conversão do Ads é importada do GA4 (click_offer) — é o caso atual. Só preencha se criar uma ação de conversão 'Site → instalar a tag você mesmo'; com os dois caminhos, cada clique conta duas vezes." },
          { key: "g_ads_label", label: "Rótulo da conversão", placeholder: "AbCdEfGhIj-123", hint: "A parte depois da barra em send_to. Deixe vazio enquanto a conversão vier do GA4." },
        ]} />
        </div>
        <div className="seo-fields" key="google-ads-api">
        <p className="muted">1) Google Cloud → ative a <b>Google Ads API</b> no projeto e, na página da API, suba o nível de acesso para <b>Explorer</b> (automático; "Test" só funciona em contas de teste). 2) Tela de consentimento OAuth publicada ("Em produção"). 3) Credenciais → ID do cliente OAuth → Aplicativo da Web → URI de redirecionamento <code>/api/admin/ads/callback</code> no domínio do site. 4) Preencha abaixo, salve e clique em Conectar.</p>
        <SettingsForm values={v} fields={[
          { key: "g_ads_client_id", label: "ID do cliente OAuth", placeholder: "1234-abcd.apps.googleusercontent.com" },
          { key: "g_ads_client_secret", label: "Chave secreta do cliente", type: "password" },
          { key: "g_ads_customer", label: "ID da conta de anúncios", placeholder: "838-150-0909", hint: "A conta onde as campanhas são criadas (não a administradora)." },
          { key: "g_ads_login_customer", label: "ID da conta administradora (se a conta acima está dentro de uma)", placeholder: "739-489-1460", hint: "Deixe vazio se você acessa a conta diretamente." },
          { key: "g_ads_dev_token", label: "Developer token (opcional)", type: "password", hint: "Não é mais exigido pelo Google desde set/2026; pode deixar vazio." },
        ]} />
        <AdsConnect connected={!!v.g_ads_refresh} note={ads} />
        </div>
        <div className="seo-fields" key="search-console">
        <SettingsForm values={v} fields={[
          { key: "seo_gsc", label: "Código de verificação (meta tag)", hint: "Só o conteúdo de content=\"…\". Não é necessário se a propriedade foi verificada por DNS." },
          { key: "g_gsc_site", label: "Propriedade para relatórios", placeholder: "sc-domain:pneupromeucarro.com.br", hint: "Propriedade de domínio: sc-domain:seudominio. Prefixo de URL: https://seudominio/ (com a barra)." },
        ]} />
        </div>
        <div className="seo-fields" key="conta-de-servi-o">
        <SettingsForm values={v} fields={[
          { key: "g_sa_json", label: "JSON da conta de serviço", type: "textarea", hint: "Google Cloud → IAM → Contas de serviço → criar → Chaves → JSON. Depois: no Search Console, adicione o e-mail da conta como usuário (Restrito); no GA4, Admin → Acesso à propriedade → adicionar como Leitor. Ative as APIs 'Search Console API' e 'Google Analytics Data API' no projeto." },
          { key: "g_ga4_property", label: "GA4: ID da propriedade (número)", placeholder: "123456789", hint: "Analytics → Admin → Detalhes da propriedade." },
        ]} />
        <GoogleTest />
        </div>
      </AdminTabs>
    </>
  );
}
