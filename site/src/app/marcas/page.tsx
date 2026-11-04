import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { brandSummaries } from "@/lib/brands";
import BrandCompare from "@/components/BrandCompare";
import { logoSlugs, logoVersions } from "@/lib/db";
import { Suspense } from "react";

export const revalidate = 86400;
export async function generateMetadata(): Promise<Metadata> { return pageMeta("marcas"); }

export default async function BrandsPage() {
  const brands = await brandSummaries();
  const logos = await logoSlugs().catch(() => new Set<string>());
  const logoVer = await logoVersions().catch(() => ({} as Record<string, number>));
  const withLogos = brands.map((b) => ({ ...b, thumb: logos.has(b.slug) ? `/logos/${b.slug}?v=${logoVer[b.slug] || 0}` : b.thumb }));
  return (
    <>
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link></p>
        <h1>Qual marca compensa?</h1>
        <p className="lead">Comparamos o menor preço de cada marca com a média da medida, em todas as medidas em que ela vende. Marque até 3 para ver lado a lado.</p>
      </div></section>
      <main><div className="inner">
        {brands.length ? <Suspense><BrandCompare brands={withLogos} /><p className="fine" style={{ marginTop: 8 }}>Bandeiras: país de origem da marca. 🇨🇳🇧🇷 = marca de importador brasileiro, fabricada na China. Passe o mouse na bandeira para ver.</p></Suspense> : <p className="muted">Ainda sem dados de marcas. Volte amanhã.</p>}
      </div></main>
    </>
  );
}
