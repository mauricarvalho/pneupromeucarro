import { getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";
import GoogleTest from "./GoogleTest";

export const dynamic = "force-dynamic";

export default async function Google() {
  const v = await getSettings(["seo_ga4", "g_gtm", "seo_gsc", "g_ads_id", "g_ads_label", "g_sa_json", "g_gsc_site", "g_ga4_property"]);
  return (
    <>
      <h1>Google</h1>
      <p className="muted">Tudo do Google num lugar: medição (GA4/Tag Manager), Search Console, Google Ads e a conta de serviço que permite ler os relatórios aqui no admin.</p>

      <section className="adm-sec">
        <h2>Medição no site</h2>
        <SettingsForm values={v} fields={[
          { key: "seo_ga4", label: "GA4: ID de medição", placeholder: "G-XXXXXXXXXX", hint: "Analytics → Admin → Fluxos de dados → Web. Todo clique em oferta vira o evento click_offer (loja, anúncio, medida, página)." },
          { key: "g_gtm", label: "Tag Manager: ID do contêiner (opcional)", placeholder: "GTM-XXXXXXX", hint: "Se preencher, o GTM é carregado e o evento click_offer vai para o dataLayer; configure o GA4 dentro do GTM e deixe o campo acima vazio para não medir duas vezes." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Google Ads</h2>
        <SettingsForm values={v} fields={[
          { key: "g_ads_id", label: "ID de conversão", placeholder: "AW-123456789", hint: "DEIXE VAZIO se a conversão do Ads é importada do GA4 (click_offer) — é o caso atual. Só preencha se criar uma ação de conversão 'Site → instalar a tag você mesmo'; com os dois caminhos, cada clique conta duas vezes." },
          { key: "g_ads_label", label: "Rótulo da conversão", placeholder: "AbCdEfGhIj-123", hint: "A parte depois da barra em send_to. Deixe vazio enquanto a conversão vier do GA4." },
        ]} />
        <p className="muted">Criação de campanhas direto pela API do Google Ads exige um developer token aprovado (processo de semanas). Até lá: Campanhas → baixar CSV → importar no Google Ads Editor.</p>
      </section>

      <section className="adm-sec">
        <h2>Search Console</h2>
        <SettingsForm values={v} fields={[
          { key: "seo_gsc", label: "Código de verificação (meta tag)", hint: "Só o conteúdo de content=\"…\". Não é necessário se a propriedade foi verificada por DNS." },
          { key: "g_gsc_site", label: "Propriedade para relatórios", placeholder: "sc-domain:pneupromeucarro.com.br", hint: "Propriedade de domínio: sc-domain:seudominio. Prefixo de URL: https://seudominio/ (com a barra)." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Conta de serviço (relatórios no painel)</h2>
        <SettingsForm values={v} fields={[
          { key: "g_sa_json", label: "JSON da conta de serviço", type: "textarea", hint: "Google Cloud → IAM → Contas de serviço → criar → Chaves → JSON. Depois: no Search Console, adicione o e-mail da conta como usuário (Restrito); no GA4, Admin → Acesso à propriedade → adicionar como Leitor. Ative as APIs 'Search Console API' e 'Google Analytics Data API' no projeto." },
          { key: "g_ga4_property", label: "GA4: ID da propriedade (número)", placeholder: "123456789", hint: "Analytics → Admin → Detalhes da propriedade." },
        ]} />
        <GoogleTest />
      </section>
    </>
  );
}
