import Link from "next/link";
import { getSettings, minPriceBySize } from "@/lib/db";
import { allSizes, allVehiclePages } from "@/lib/vehicles";
import { brandSummaries } from "@/lib/brands";
import { getSite, TPL_DEFAULT, TPL_EXTRA_DEFAULT, PAGE_META_DEFAULT, pageMetaKeys, fill } from "@/lib/site";
import { getGoogleConfig, gscReport } from "@/lib/google";
import SettingsForm from "../SettingsForm";

export const dynamic = "force-dynamic";

export default async function Seo() {
  const pageKeys = Object.keys(PAGE_META_DEFAULT).flatMap((slug) => [pageMetaKeys(slug).title, pageMetaKeys(slug).desc]);
  const keys = ["site_url", "seo_title", "seo_description", "seo_noindex_min", "seo_home_h1", "seo_sameas", "seo_twitter", "seo_og_image", "seo_logo", "seo_robots_extra", ...Object.keys(TPL_DEFAULT).map((k) => `seo_tpl_${k}`), ...Object.keys(TPL_EXTRA_DEFAULT).map((k) => `seo_tpl_${k}`), ...pageKeys];
  const [saved, site, prices, brands, g] = await Promise.all([getSettings(keys), getSite(), minPriceBySize().catch(() => ({} as Record<string, { price: number; n: number }>)), brandSummaries().catch(() => []), getGoogleConfig()]);
  // Tudo já aparece preenchido com o padrão em uso; ao salvar, vira configuração explícita.
  const defaults: Record<string, string> = { site_url: site.url, seo_title: site.title, seo_description: site.description, seo_noindex_min: String(site.noindexMin), seo_home_h1: site.homeH1, seo_og_image: site.ogImage, seo_logo: site.logo };
  for (const [k, d] of Object.entries(TPL_DEFAULT)) defaults[`seo_tpl_${k}`] = d;
  for (const [k, d] of Object.entries(TPL_EXTRA_DEFAULT)) defaults[`seo_tpl_${k}`] = d;
  for (const [slug, d] of Object.entries(PAGE_META_DEFAULT)) { defaults[pageMetaKeys(slug).title] = d.title; defaults[pageMetaKeys(slug).desc] = d.description; }
  const v: Record<string, string> = { ...defaults, ...Object.fromEntries(Object.entries(saved).filter(([, x]) => x)) };
  const sizes = allSizes();
  const thin = sizes.filter((s) => (prices[s.canonical]?.n || 0) < site.noindexMin);
  const tools = 7, staticPages = 4; // ferramentas + home/pneu/marcas/sobre
  const total = { sizes: sizes.length, cars: allVehiclePages().length, brands: brands.length, trocarAro: sizes.length, tools, staticPages };
  const indexable = total.sizes - thin.length + total.cars + total.brands + total.trocarAro + tools + staticPages;
  const gsc = await gscReport(g, 28).catch(() => null);
  const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const ex = { medida: "185/65 R15", min: brl(289), n: 71, carros: "Chevrolet Onix, Hyundai HB20, Fiat Argo e outros", marca: "Chevrolet", modelo: "Onix", ano: 2020, medidas: "185/65 R15, 195/55 R16", marcaPneu: "Pirelli", medidasN: 24, modelosN: 252, site: site.name, aro: 15, aro1: 16, aro2: 17 };

  return (
    <>
      <h1>SEO</h1>
      <p className="muted">Canonical, sitemap, JSON-LD (Product/Offer, FAQ, Breadcrumb, Organization, WebSite) e OG são automáticos. Aqui você controla textos, templates por tipo de página, identidade da organização e regras de indexação.</p>

      <section className="adm-sec">
        <h2>Status de indexação</h2>
        <div className="adm-cards">
          <div><b>{indexable.toLocaleString("pt-BR")}</b><span>páginas indexáveis no sitemap</span></div>
          <div><b>{thin.length}</b><span>medidas em noindex (menos de {site.noindexMin} anúncios)</span></div>
          <div><b>{total.cars.toLocaleString("pt-BR")}</b><span>páginas de carro</span></div>
          <div><b>{total.trocarAro + tools}</b><span>páginas de ferramentas (incl. trocar aro)</span></div>
          {gsc ? <><div><b>{gsc.totals.clicks}</b><span>cliques no Google (28 d)</span></div><div><b>{gsc.totals.impressions.toLocaleString("pt-BR")}</b><span>impressões · posição média {gsc.totals.position.toFixed(1)}</span></div></> : <div><b>—</b><span>Search Console não conectado (Google → conta de serviço)</span></div>}
        </div>
        <p className="muted"><a href="/sitemap.xml" target="_blank">sitemap.xml</a> · <a href="/robots.txt" target="_blank">robots.txt</a> · teste de resultados ricos: <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener">Google Rich Results</a>{thin.length ? <> · medidas em noindex: {thin.slice(0, 12).map((s) => <Link key={s.slug} href={`/pneu/${s.slug}`} style={{ marginRight: 6 }}>{s.canonical}</Link>)}{thin.length > 12 ? "…" : ""}</> : null}</p>
        {gsc?.queries?.length ? <details className="fold"><summary>Top consultas (28 d)</summary><ul className="plain">{gsc.queries.slice(0, 15).map((q) => <li key={q.keys[0]}><b>{q.keys[0]}</b> · {q.clicks} cliques, {q.impressions} impr., pos. {q.position.toFixed(1)}</li>)}</ul></details> : null}
      </section>

      <section className="adm-sec">
        <h2>Textos do site</h2>
        <SettingsForm values={v} fields={[
          { key: "site_url", label: "URL canônica do site", placeholder: "https://pneupromeucarro.com.br", hint: "Base de canonical, sitemap e OG. Para redirecionar o .vercel.app para cá, ligue REDIRECT_TO_SITE_URL=1 na Vercel." },
          { key: "seo_title", label: "Título padrão (home)", placeholder: "Pneu pro Meu Carro: medida certa e menor preço", hint: "Até ~60 caracteres. As outras páginas usam '<título> | Pneu pro Meu Carro'." },
          { key: "seo_description", label: "Descrição padrão", type: "textarea", placeholder: "Descubra a medida de pneu do seu carro e compare preços...", hint: "Até ~155 caracteres." },
          { key: "seo_home_h1", label: "Título da home (H1)", placeholder: "Descubra o pneu do seu carro. Pague o menor preço por pneu.", hint: "A parte depois do primeiro ponto fica em laranja." },
          { key: "seo_noindex_min", label: "noindex em medidas com menos de N anúncios", placeholder: "5", hint: "Evita que o Google veja páginas vazias como conteúdo fino. Vazio = 5." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Templates de título e descrição</h2>
        <p className="muted">Placeholders: <code>{"{medida} {min} {n} {carros}"}</code> (medida) · <code>{"{marca} {modelo} {ano} {medidas}"}</code> (carro) · <code>{"{marcaPneu} {min} {medidasN} {modelosN}"}</code> (marca) · <code>{"{site}"}</code>. Vazio = padrão. Prévia com dados de exemplo logo abaixo de cada campo.</p>
        <SettingsForm values={v} fields={[...Object.entries(TPL_DEFAULT), ...Object.entries(TPL_EXTRA_DEFAULT)].map(([k, d]) => ({ key: `seo_tpl_${k}`, label: { size_title: "Medida · título", size_desc: "Medida · descrição", car_title: "Carro · título", car_desc: "Carro · descrição", brand_title: "Marca de pneu · título", brand_desc: "Marca de pneu · descrição", trocar_title: "Trocar aro · título", trocar_desc: "Trocar aro · descrição" }[k] || k, placeholder: d, hint: `Prévia: ${fill(v[`seo_tpl_${k}`] || d, ex)} (${fill(v[`seo_tpl_${k}`] || d, ex).length} caracteres)` }))} />
      </section>

      <section className="adm-sec">
        <h2>Páginas fixas (título e descrição)</h2>
        <p className="muted">Ferramentas, índices e institucionais. Título ideal até ~60 caracteres; descrição até ~155. O sufixo " | {site.name}" é adicionado automaticamente.</p>
        <SettingsForm values={v} fields={Object.entries(PAGE_META_DEFAULT).flatMap(([slug]) => [
          { key: pageMetaKeys(slug).title, label: `/${slug} · título`, hint: `${(v[pageMetaKeys(slug).title] || "").length} caracteres` },
          { key: pageMetaKeys(slug).desc, label: `/${slug} · descrição`, type: "textarea" as const, hint: `${(v[pageMetaKeys(slug).desc] || "").length} caracteres` },
        ])} />
      </section>

      <section className="adm-sec">
        <h2>Organização e redes (schema.org, OG, Twitter)</h2>
        <SettingsForm values={v} fields={[
          { key: "seo_logo", label: "URL do logo (quadrado, ≥112 px)", placeholder: "/icon.svg", hint: "Vai no JSON-LD Organization; o Google usa no painel de conhecimento." },
          { key: "seo_og_image", label: "Imagem OG padrão (1200×630)", placeholder: "/og.png", hint: "Aparece ao compartilhar no WhatsApp, Facebook, LinkedIn. Pode ser uma URL externa." },
          { key: "seo_sameas", label: "Perfis oficiais (um por linha)", type: "textarea", placeholder: "https://www.instagram.com/...\nhttps://www.facebook.com/...\nhttps://www.youtube.com/@...", hint: "sameAs no Organization: liga o site aos perfis sociais. Preencha quando criar os perfis." },
          { key: "seo_twitter", label: "Usuário no X/Twitter (sem @)", placeholder: "pneupromeucarro" },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Regras extras do robots.txt</h2>
        <SettingsForm values={v} fields={[
          { key: "seo_robots_extra", label: "Linhas adicionais", type: "textarea", placeholder: "Disallow: /alguma-pasta\nAllow: /outra", hint: "Uma por linha, formato 'Disallow: /caminho' ou 'Allow: /caminho'. /admin, /api e /alerta já estão bloqueados." },
        ]} />
      </section>

      <section className="adm-sec">
        <h2>Checklist</h2>
        <ul className="plain">
          <li>DNS do domínio próprio apontando para a Vercel e certificado emitido.</li>
          <li>Propriedade no Search Console verificada; <code>/sitemap.xml</code> enviado (Admin → Google → Search Console).</li>
          <li>Redirect do .vercel.app para o domínio (<code>REDIRECT_TO_SITE_URL=1</code>).</li>
          <li>URL do site atualizada no Mercado Afiliados, Lomadee e Awin.</li>
          <li>Validar uma página de medida e uma de carro no teste de resultados ricos (link acima).</li>
        </ul>
      </section>
    </>
  );
}
