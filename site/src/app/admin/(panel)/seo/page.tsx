import { getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";

export const dynamic = "force-dynamic";

export default async function Seo() {
  const v = await getSettings(["site_url", "seo_title", "seo_description", "seo_gsc", "seo_ga4", "seo_noindex_min", "seo_home_h1"]);
  return (
    <>
      <h1>SEO</h1>
      <p className="muted">Canonical, dados estruturados e sitemap já são automáticos. Aqui ficam os textos e as verificações.</p>
      <section className="adm-sec">
        <SettingsForm values={v} fields={[
          { key: "site_url", label: "URL canônica do site", placeholder: "https://pneupromeucarro.com.br", hint: "Base de canonical, sitemap e OG. Troque só quando o domínio próprio estiver resolvendo; para redirecionar o .vercel.app para cá, ligue REDIRECT_TO_SITE_URL=1 na Vercel." },
          { key: "seo_title", label: "Título padrão (home)", placeholder: "Pneu pro Meu Carro: medida certa e menor preço" },
          { key: "seo_description", label: "Descrição padrão", type: "textarea", placeholder: "Descubra a medida de pneu do seu carro e compare preços..." },
          { key: "seo_home_h1", label: "Título da home (H1)", placeholder: "Qual pneu serve no seu carro e onde está mais barato" },
          { key: "seo_gsc", label: "Google Search Console: código de verificação", hint: "Search Console → Adicionar propriedade (prefixo de URL) → Tag HTML → copie só o conteúdo de content=\"...\"." },
          { key: "seo_ga4", label: "Google Analytics 4: ID de medição", placeholder: "G-XXXXXXXXXX" },
          { key: "seo_noindex_min", label: "noindex em medidas com menos de N anúncios", placeholder: "5", hint: "Evita que o Google veja páginas vazias como conteúdo fino. Vazio = 5." },
        ]} />
      </section>
      <section className="adm-sec">
        <h2>Checklist</h2>
        <ul className="plain">
          <li>DNS do domínio próprio apontando para a Vercel (CNAME www / A apex) e certificado emitido.</li>
          <li>Propriedade no Search Console verificada com o código acima; enviar <code>/sitemap.xml</code>.</li>
          <li>Ligar o redirect do .vercel.app para o domínio (variável <code>REDIRECT_TO_SITE_URL=1</code>).</li>
          <li>Atualizar a URL do site no Mercado Afiliados, Lomadee e Awin.</li>
        </ul>
      </section>
    </>
  );
}
