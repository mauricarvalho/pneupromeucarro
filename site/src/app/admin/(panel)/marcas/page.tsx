import { brandSummaries, hiddenBrandSlugs } from "@/lib/brands";
import { logoSlugs, getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";
import BrandList from "./BrandList";
import AdminTabs from "../AdminTabs";
import MediaCurator from "./MediaCurator";
import { mediaCounts } from "@/lib/media";
import GoogleImagesTest from "./GoogleImagesTest";
import AutoLogos from "./AutoLogos";

export const dynamic = "force-dynamic";

export default async function Marcas() {
  const mc = await mediaCounts().catch(() => ({} as Record<string, { video: number; link: number }>));
  const [brands, logos, v, hidden] = await Promise.all([brandSummaries({ includeHidden: true }), logoSlugs(), getSettings(["site_brandfetch_id", "g_cse_key", "g_cse_cx"]), hiddenBrandSlugs()]);
  return (
    <>
      <h1>Marcas e logos</h1>
      <p className="muted"><a href="/api/admin/brands?format=txt" target="_blank">lista de nomes</a> · <a href="/api/admin/brands">exportar CSV</a> (para pedir logos a outra ferramenta). {brands.length} marcas com anúncio em 2+ medidas. Clique em <b>Buscar logo</b> para ver candidatos (Wikidata, Commons, Google Imagens) e escolher; ou suba um arquivo ou cole a URL de uma imagem. Tudo é normalizado para 600×240 PNG transparente. Sem logo o site usa a foto de um pneu da marca e o nome em texto.</p>
      <AdminTabs tabs={[{ id: "marcas", label: "Marcas e logos" }, { id: "auto", label: "Buscar automaticamente" }, { id: "reviews", label: "Reviews e vídeos" }, { id: "fontes", label: "Fontes de busca" }]}>
        <div key="marcas">
      <BrandList brands={brands.map((b) => ({ slug: b.slug, label: b.label, brand: b.brand, thumb: b.thumb, items: b.items, sizes: b.sizes, hasLogo: logos.has(b.slug) }))} hiddenInit={[...hidden]} />
        </div>
        <div key="auto">
      <AutoLogos slugs={brands.map((b) => b.slug)} missing={brands.filter((b) => !logos.has(b.slug)).map((b) => b.slug)} />
        </div>
        <div key="reviews"><MediaCurator brands={brands.map((b) => ({ slug: b.slug, label: b.label, video: mc[b.slug]?.video || 0, link: mc[b.slug]?.link || 0 }))} /></div>
        <div key="fontes" className="seo-fields">

        <SettingsForm values={v} fields={[
          { key: "g_cse_key", label: "Google: chave de API (Custom Search JSON API)", type: "password", hint: "Google Cloud → APIs e serviços → Credenciais → Criar chave de API; ative a 'Custom Search API' no projeto. 100 buscas/dia grátis." },
          { key: "g_cse_cx", label: "Google: ID do mecanismo de pesquisa (cx)", hint: "programmablesearchengine.google.com → Adicionar → 'Pesquisar em toda a web' ligado → Pesquisa de imagens ligada → copie o ID (cx). Com os dois, a busca de logo mostra os mesmos resultados do Google Imagens." },
          { key: "site_brandfetch_id", label: "Brandfetch client id (opcional)", type: "password", hint: "Se a prévia do Brandfetch der 403, a chave está errada ou a conta não tem acesso ao Logo Link; pode deixar vazio." },
        ]} />
        <GoogleImagesTest />
        </div>
      </AdminTabs>
    </>
  );
}
