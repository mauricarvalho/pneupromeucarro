import type { Metadata } from "next";
import Link from "next/link";
import InchConverter from "@/components/InchConverter";
import { allSizes } from "@/lib/vehicles";
import { inchToMetric, label, slugOf } from "@/lib/tireCalc";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Conversor de medida de pneu: polegadas (31x10.5 R15) para métrico (265/75 R15) e vice-versa",
  description: "Converta medidas de pneu de picape e 4x4 em polegadas (ex.: 31x10.50R15, 33x12.5R15) para o padrão métrico e o contrário, com a conta explicada e a diferença de diâmetro.",
  alternates: { canonical: "./" },
};

const INCH: [number, number, number][] = [[27, 8.5, 14], [29, 9.5, 15], [30, 9.5, 15], [31, 10.5, 15], [32, 11.5, 15], [33, 12.5, 15], [31, 10.5, 16], [32, 11.5, 16], [33, 12.5, 16], [31, 10.5, 17], [33, 12.5, 17], [35, 12.5, 17], [33, 12.5, 18], [35, 12.5, 18], [33, 12.5, 20], [35, 12.5, 20]];
const f1 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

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
          <div className="tablewrap"><table><thead><tr><th>Polegadas</th><th>Métrica mais próxima</th><th>Δ diâmetro</th><th>Alternativa</th><th>Δ</th></tr></thead>
            <tbody>{INCH.map(([od, w, r]) => { const { options } = inchToMetric(od, w, r); const [a, b] = options; const cell = (o: typeof a) => o ? (known.includes(slugOf(o.dim)) ? <Link href={`/pneu/${slugOf(o.dim)}`}>{label(o.dim)}</Link> : label(o.dim)) : "—"; return <tr key={`${od}x${w}R${r}`}><td className="m">{od}x{w}R{r}</td><td className="m">{cell(a)}</td><td>{a ? `${a.delta > 0 ? "+" : ""}${f1(a.delta)}%` : ""}</td><td className="m">{cell(b)}</td><td>{b ? `${b.delta > 0 ? "+" : ""}${f1(b.delta)}%` : ""}</td></tr>; })}</tbody></table></div>
          <p className="muted">Calculado pela geometria, não copiado de tabela: largura comercial mais próxima e os dois perfis vizinhos, com a diferença de diâmetro real. Dentro de ±3% velocímetro e ABS não sentem; confira tala da roda e folga na caixa de roda.</p>
        </details>
        <p className="trust">Para comparar duas medidas em detalhe (velocímetro, rotações, tala), use a <Link href="/calculadora">calculadora</Link>.</p>
      </div></main>
    </>
  );
}
