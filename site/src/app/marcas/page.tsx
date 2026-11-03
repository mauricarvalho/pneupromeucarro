import Link from "next/link";
import type { Metadata } from "next";
import { brandSummaries } from "@/lib/brands";
import BrandCompare from "@/components/BrandCompare";
import { Suspense } from "react";

export const revalidate = 86400;
export const metadata: Metadata = { title: "Marcas de pneu: compare preços entre marcas", description: "Quanto cada marca custa em relação ao mercado, medida a medida. Compare até 3 marcas lado a lado." };

export default async function BrandsPage() {
  const brands = await brandSummaries();
  return (
    <>
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link></p>
        <h1>Qual marca compensa?</h1>
        <p className="lead">Comparamos o menor preço de cada marca com a média da medida, em todas as medidas em que ela vende. Marque até 3 para ver lado a lado.</p>
      </div></section>
      <main><div className="inner">
        {brands.length ? <Suspense><BrandCompare brands={brands} /></Suspense> : <p className="muted">Ainda sem dados de marcas. Volte amanhã.</p>}
      </div></main>
    </>
  );
}
