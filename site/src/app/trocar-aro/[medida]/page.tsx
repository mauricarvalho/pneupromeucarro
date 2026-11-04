import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allSizes } from "@/lib/vehicles";
import { sizeFromSlug } from "@/lib/tireSize";
import { alternatives, geometry, label, slugOf, rimWidths } from "@/lib/tireCalc";

export const revalidate = 86400;
export const dynamicParams = false;
export function generateStaticParams() { return allSizes().map((s) => ({ medida: s.slug })); }

const f = (v: number, d = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (v: number) => { const r = Math.round(v * 10) / 10 || 0; return `${r > 0 ? "+" : ""}${f(r)}%`; };

export async function generateMetadata({ params }: { params: Promise<{ medida: string }> }): Promise<Metadata> {
  const s = sizeFromSlug((await params).medida);
  if (!s) return {};
  return { title: `Trocar ${s.canonical} por aro ${s.rim + 1} ou ${s.rim + 2}: medidas equivalentes`, description: `Quais pneus substituem ${s.canonical} mantendo o diâmetro (±3%): opções em aro ${s.rim}, ${s.rim + 1} e ${s.rim + 2}, com diferença no velocímetro e tala recomendada.`, alternates: { canonical: "./" } };
}

export default async function TrocarAro({ params }: { params: Promise<{ medida: string }> }) {
  const s = sizeFromSlug((await params).medida);
  if (!s) notFound();
  const A = { width: s.width, aspect: s.aspect, rim: s.rim };
  const known = new Set(allSizes().map((x) => x.slug));
  const groups = [s.rim, s.rim + 1, s.rim + 2].map((rim) => ({ rim, list: alternatives(A, 3, rim).filter((x) => Math.abs(x.dim.width - A.width) <= 20).slice(0, 6) }));
  const g = geometry(A), t = rimWidths(A);
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: `Posso trocar ${s.canonical} por aro ${s.rim + 1}?`, acceptedAnswer: { "@type": "Answer", text: groups[1].list.length ? `Sim, com uma medida de perfil mais baixo que mantenha o diâmetro: ${groups[1].list.slice(0, 3).map((x) => `${label(x.dim)} (${pct(x.delta)})`).join(", ")}. Precisa de rodas aro ${s.rim + 1} com tala compatível e índices de carga/velocidade iguais ou maiores.` : `Não há medida comum em aro ${s.rim + 1} dentro de ±3% do diâmetro de ${s.canonical}.` } },
      { "@type": "Question", name: `Qual o diâmetro do pneu ${s.canonical}?`, acceptedAnswer: { "@type": "Answer", text: `${f(g.diameter)} mm (${f(g.diameter / 25.4, 2)}"), circunferência ${f(g.circumference)} mm, ${f(g.revsPerKm, 0)} rotações por km.` } },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: s.canonical, item: `/pneu/${s.slug}` }, { "@type": "ListItem", position: 3, name: "Trocar aro", item: `/trocar-aro/${s.slug}` }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href={`/pneu/${s.slug}`}>{s.canonical}</Link> › Trocar aro</p>
        <h1>Trocar {s.canonical} por outro aro</h1>
        <p className="lead">{s.canonical} tem {f(g.diameter)} mm de diâmetro e pede tala de {f(t.min)}" a {f(t.max)}". Para subir de aro sem mexer no velocímetro, o perfil tem que descer na mesma proporção. As opções abaixo ficam dentro de ±3%.</p>
      </div></section>
      <main><div className="inner">
        {groups.map(({ rim, list }) => (
          <section key={rim}>
            <div className="sec-head"><h2>{rim === s.rim ? `Mesmo aro ${rim}` : `Aro ${rim}`}</h2><Link href={`/calculadora?a=${s.slug}${list[0] ? `&b=${slugOf(list[0].dim)}` : ""}`}>comparar na calculadora</Link></div>
            {list.length ? <ul className="tc-altlist">{list.map(({ dim, delta }) => <li key={slugOf(dim)}><Link href={`/calculadora?a=${s.slug}&b=${slugOf(dim)}`} style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 16, textDecoration: "none", color: "var(--fg)" }}>{label(dim)}</Link><span className={Math.abs(delta) <= 1.5 ? "good" : ""}>{pct(delta)}</span>{known.has(slugOf(dim)) ? <Link href={`/pneu/${slugOf(dim)}`}>ver preços →</Link> : <span className="muted">—</span>}</li>)}</ul> : <p className="muted">Nenhuma medida comum dentro de ±3% neste aro.</p>}
          </section>
        ))}
        <details className="fold" open>
          <summary>O que muda ao subir de aro</summary>
          <ul className="plain">
            <li><b>Conforto e buracos:</b> flanco mais baixo absorve menos; risco maior de bolha em buraco.</li>
            <li><b>Preço:</b> aro maior costuma custar mais por pneu, e a roda nova é um custo à parte.</li>
            <li><b>Documento e seguro:</b> aro diferente do original pode exigir homologação; consulte o manual e a seguradora.</li>
            <li><b>Tala da roda:</b> a roda nova precisa ter largura dentro da faixa da medida escolhida.</li>
            <li><b>Índices:</b> carga e velocidade iguais ou maiores que o original (<Link href="/indice-carga-velocidade">tabela</Link>).</li>
          </ul>
        </details>
        <p className="trust">Referência geométrica, não homologação. <Link href={`/pneu/${s.slug}`}>Ver preços de {s.canonical}</Link> · <Link href="/calculadora">Calculadora</Link></p>
      </div></main>
    </>
  );
}
