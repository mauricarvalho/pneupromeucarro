import type { Metadata } from "next";
import Link from "next/link";
import InchConverter from "@/components/InchConverter";
import { allSizes } from "@/lib/vehicles";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Conversor de medida de pneu: polegadas (31x10.5 R15) para métrico (265/75 R15) e vice-versa",
  description: "Converta medidas de pneu de picape e 4x4 em polegadas (ex.: 31x10.50R15, 33x12.5R15) para o padrão métrico e o contrário, com a conta explicada e a diferença de diâmetro.",
  alternates: { canonical: "./" },
};

const TABLE: [string, string][] = [["27x8.5R14", "205/75 R14"], ["29x9.5R15", "235/75 R15"], ["30x9.5R15", "245/75 R15"], ["31x10.5R15", "265/75 R15"], ["32x11.5R15", "295/75 R15"], ["33x12.5R15", "315/75 R15"], ["31x10.5R16", "265/70 R16"], ["32x11.5R16", "285/70 R16"], ["33x12.5R16", "305/70 R16"], ["31x10.5R17", "265/65 R17"], ["33x12.5R17", "305/65 R17"], ["35x12.5R17", "315/70 R17"], ["33x12.5R18", "305/60 R18"], ["35x12.5R18", "315/65 R18"], ["33x12.5R20", "305/55 R20"], ["35x12.5R20", "315/60 R20"]];

export default function Conversor() {
  const known = allSizes().map((s) => s.slug);
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "31x10.5 R15 é igual a qual medida métrica?", acceptedAnswer: { "@type": "Answer", text: "265/75 R15. Largura 10,5\" = 266,7 mm (arredonda para 265); altura do flanco (31 − 15) × 25,4 ÷ 2 = 203 mm, que é 76% de 266,7 (arredonda para 75)." } },
      { "@type": "Question", name: "Como converter a medida do pneu de polegadas para milímetros?", acceptedAnswer: { "@type": "Answer", text: "Largura em mm = largura em polegadas × 25,4. Perfil = altura do flanco ÷ largura × 100, onde altura do flanco = (diâmetro total − aro) × 25,4 ÷ 2. Arredonde largura para múltiplo de 5 mm e perfil para múltiplo de 5." } },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Ferramentas", item: "/ferramentas" }, { "@type": "ListItem", position: 3, name: "Conversor de polegadas", item: "/conversor-polegadas" }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Conversor de polegadas</p>
        <h1>Conversor: polegadas ↔ métrico</h1>
        <p className="lead">Pneu de picape e 4x4 costuma vir em polegadas (31x10.50R15). Converta para o padrão métrico, que é como as lojas anunciam, e veja a diferença real de diâmetro.</p>
      </div></section>
      <main><div className="inner">
        <InchConverter known={known} />
        <details className="fold" open>
          <summary>Equivalências mais usadas</summary>
          <div className="tablewrap"><table><thead><tr><th>Polegadas</th><th>Métrico mais próximo</th><th>Ofertas</th></tr></thead>
            <tbody>{TABLE.map(([i, m]) => { const slug = m.toLowerCase().replace(/[/ ]+/g, "-"); return <tr key={i}><td className="m">{i}</td><td className="m">{m}</td><td>{known.includes(slug) ? <Link href={`/pneu/${slug}`}>ver preços</Link> : <span className="muted">—</span>}</td></tr>; })}</tbody></table></div>
          <p className="muted">"Mais próximo" significa ±2% de diâmetro; dentro disso velocímetro e ABS não sentem. Confira sempre a tala da roda e a folga na caixa de roda.</p>
        </details>
        <p className="trust">Para comparar duas medidas em detalhe (velocímetro, rotações, tala), use a <Link href="/calculadora">calculadora</Link>.</p>
      </div></main>
    </>
  );
}
