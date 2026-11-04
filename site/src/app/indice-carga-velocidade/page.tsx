import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import Link from "next/link";
import ServiceIndex from "@/components/ServiceIndex";

export const revalidate = 86400;
export async function generateMetadata(): Promise<Metadata> { return pageMeta("indice-carga-velocidade"); }

export default function Indice() {
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "O que significa 88H no pneu?", acceptedAnswer: { "@type": "Answer", text: "88 é o índice de carga: 560 kg por pneu. H é o símbolo de velocidade: até 210 km/h. Os dois vêm logo depois da medida, por exemplo 185/65 R15 88H." } },
      { "@type": "Question", name: "Posso usar índice de carga ou velocidade diferente do original?", acceptedAnswer: { "@type": "Answer", text: "Igual ou maior, sim. Menor, não: compromete segurança, seguro e vistoria. Ex.: original 88H aceita 91H ou 88V, mas não 84H nem 88T." } },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Ferramentas", item: "/ferramentas" }, { "@type": "ListItem", position: 3, name: "Índice de carga e velocidade", item: "/indice-carga-velocidade" }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Índice de carga e velocidade</p>
        <h1>Índice de carga e velocidade</h1>
        <p className="lead">O código depois da medida (ex.: <b>88H</b>) diz quanto peso cada pneu aguenta e a velocidade máxima. Consulte e veja a tabela.</p>
      </div></section>
      <main><div className="inner">
        <ServiceIndex />
        <details className="fold" open>
          <summary>Regra para trocar</summary>
          <p>Pode subir, não pode descer: o pneu novo precisa ter índice de carga e símbolo de velocidade <b>iguais ou maiores</b> que os do manual. Carros com índice de velocidade alto (V, W) aceitam pneu H só se o fabricante permitir. <b>XL</b> (reforçado) tem índice de carga maior na mesma medida; comum em SUVs e carros pesados.</p>
        </details>
        <p className="trust">Na página de cada medida mostramos o índice de cada anúncio quando o vendedor informa. <Link href="/pneu">Ver medidas</Link> · <Link href="/calculadora">Calculadora de medidas</Link></p>
      </div></main>
    </>
  );
}
