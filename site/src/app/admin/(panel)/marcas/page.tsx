import { brandSummaries } from "@/lib/brands";
import { logoSlugs } from "@/lib/db";
import LogoUpload from "./LogoUpload";

export const dynamic = "force-dynamic";

export default async function Marcas() {
  const [brands, logos] = await Promise.all([brandSummaries(), logoSlugs()]);
  return (
    <>
      <h1>Marcas e logos</h1>
      <p className="muted">{brands.length} marcas com anúncio em 2+ medidas. Suba o logo (PNG/SVG/WebP, até 300 KB, fundo transparente ou branco); sem logo o site usa a foto de um pneu da marca e o nome em texto.</p>
      <div className="olist groups">
        {brands.map((b) => <LogoUpload key={b.slug} slug={b.slug} label={b.label} thumb={b.thumb} hasLogo={logos.has(b.slug)} items={b.items} sizes={b.sizes} />)}
      </div>
    </>
  );
}
