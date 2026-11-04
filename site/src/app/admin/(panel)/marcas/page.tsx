import { brandSummaries } from "@/lib/brands";
import { logoSlugs, getSettings } from "@/lib/db";
import SettingsForm from "../SettingsForm";
import LogoUpload from "./LogoUpload";
import AutoLogos from "./AutoLogos";

export const dynamic = "force-dynamic";

export default async function Marcas() {
  const [brands, logos, v] = await Promise.all([brandSummaries(), logoSlugs(), getSettings(["site_brandfetch_id"])]);
  return (
    <>
      <h1>Marcas e logos</h1>
      <p className="muted">{brands.length} marcas com anúncio em 2+ medidas. Clique em <b>Buscar logo</b> para ver candidatos (Commons, Brandfetch, Clearbit) já no padrão do site e escolher; ou suba um arquivo. Tudo é normalizado para 600×240 PNG transparente, com bordas recortadas. Sem logo o site usa a foto de um pneu da marca e o nome em texto.</p>
      <AutoLogos slugs={brands.map((b) => b.slug)} missing={brands.filter((b) => !logos.has(b.slug)).map((b) => b.slug)} />
      <details className="fold" style={{ marginBottom: 12 }}>
        <summary>Chave do Brandfetch (opcional, melhora a cobertura das marcas pequenas)</summary>
        <SettingsForm values={v} fields={[{ key: "site_brandfetch_id", label: "Brandfetch client id", type: "password", hint: "Grátis em developers.brandfetch.com → Register → Logo API → Client ID. Sem ela a busca usa só Commons e Clearbit." }]} />
      </details>
      <div className="olist groups">
        {brands.map((b) => <LogoUpload key={b.slug} slug={b.slug} label={b.label} thumb={b.thumb} hasLogo={logos.has(b.slug)} items={b.items} sizes={b.sizes} />)}
      </div>
    </>
  );
}
