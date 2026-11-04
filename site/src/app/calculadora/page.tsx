import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import TireCalc from "@/components/TireCalc";
import { allSizes } from "@/lib/vehicles";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Calculadora de pneus: compare medidas, diâmetro, velocímetro e equivalentes",
  description: "Compare duas medidas de pneu: diferença de diâmetro e circunferência, rotações por km, velocidade real no velocímetro, tala recomendada e lista de medidas equivalentes dentro de ±3%.",
  alternates: { canonical: "./" },
};

export default async function Calculadora({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const { a, b } = await searchParams;
  const known = allSizes().map((s) => s.slug);
  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
    { "@type": "Question", name: "Qual a tolerância para trocar a medida do pneu?", acceptedAnswer: { "@type": "Answer", text: "A prática do setor aceita até cerca de 3% de diferença no diâmetro externo em relação ao original. Acima disso o velocímetro, o odômetro e sistemas como ABS e controle de estabilidade passam a trabalhar com erro perceptível, e o pneu pode tocar na caixa de roda." } },
    { "@type": "Question", name: "Como calcular o diâmetro do pneu?", acceptedAnswer: { "@type": "Answer", text: "Diâmetro = aro × 25,4 + 2 × (largura × perfil ÷ 100). Em 185/65 R15: 15 × 25,4 + 2 × (185 × 0,65) = 381 + 240,5 = 621,5 mm." } },
  ] };
  const ld = [faq,
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Calculadora de pneus", item: "/calculadora" }] },
    { "@context": "https://schema.org", "@type": "WebApplication", name: "Calculadora de pneus", applicationCategory: "UtilitiesApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, description: "Compara duas medidas de pneu: diâmetro, circunferência, rotações por km, velocímetro, tala e medidas equivalentes." },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Calculadora</p>
        <h1>Calculadora de pneus</h1>
        <p className="lead">Compare a medida original com uma substituta: diâmetro, velocímetro, rotações por km e tala. E veja quais medidas são equivalentes, com preço quando temos.</p>
      </div></section>
      <main><div className="inner">
        <Suspense><TireCalc a={a} b={b} known={known} /></Suspense>
        <details className="fold">
          <summary>Como a conta é feita</summary>
          <p>Altura do flanco = largura × perfil ÷ 100. Diâmetro = aro em mm (polegadas × 25,4) + 2 × flanco. Circunferência = π × diâmetro. Rotações por km = 1.000.000 ÷ circunferência em mm. Velocidade real = marcada × (diâmetro novo ÷ diâmetro original). A tala recomendada segue a aproximação ETRTO de ~70% da largura (perfis ≥ 50) a ~85% (perfis baixos), com ±0,5" a ±1" de folga.</p>
          <p className="muted">Exemplo: 185/65 R15 tem flanco de 120,3 mm e diâmetro de 621,5 mm. Trocar por 195/55 R16 (diâmetro 620,9 mm) dá −0,1%: a 100 km/h marcados, a velocidade real é 99,9 km/h.</p>
        </details>
      </div></main>
    </>
  );
}
