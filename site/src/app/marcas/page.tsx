import Link from "next/link";
import type { Metadata } from "next";
import { brandSummaries } from "@/lib/brands";
import BrandCompare from "@/components/BrandCompare";

export const revalidate = 86400;
export const metadata: Metadata = { title: "Marcas de pneu: compare preços entre marcas", description: "Quanto cada marca custa em relação ao mercado, medida a medida. Compare até 3 marcas lado a lado." };

export default async function BrandsPage() {
  const brands = await brandSummaries();
  return (
    <>
      <section className="band"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link></p>
        <h1>Compare marcas de pneu</h1>
        <p className="uses">{brands.length} marcas com anúncio ativo. O índice mostra se a marca costuma ficar acima ou abaixo do preço de mercado da medida.</p>
      </div></section>
      <main><div className="inner">
        {brands.length ? <BrandCompare brands={brands} /> : <p className="muted">Ainda sem dados de marcas. Volte amanhã.</p>}
      </div></main>
    </>
  );
}
