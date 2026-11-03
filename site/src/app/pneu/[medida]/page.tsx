import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allSizes, vehiclesUsingSize } from "@/lib/vehicles";
import { overallDiameterMm, sizeFromSlug } from "@/lib/tireSize";

export const dynamicParams = false;
export function generateStaticParams() {
  return allSizes().map((s) => ({ medida: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ medida: string }> }): Promise<Metadata> {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) return {};
  const cars = vehiclesUsingSize(medida);
  const ex = [...new Set(cars.map((c) => `${c.marca} ${c.modelo}`))].slice(0, 3).join(", ");
  return {
    title: `Pneu ${s.canonical}: quais carros usam e como escolher`,
    description: `Medida ${s.canonical}: usada em ${ex}${cars.length > 3 ? " e outros" : ""}. Entenda a medida, a etiqueta Inmetro e o que considerar antes de comprar.`,
  };
}

export default async function SizePage({ params }: { params: Promise<{ medida: string }> }) {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) notFound();
  const cars = vehiclesUsingSize(medida);
  const byModel = new Map<string, typeof cars>();
  for (const c of cars) {
    const k = `${c.marcaSlug}/${c.modeloSlug}`;
    byModel.set(k, [...(byModel.get(k) || []), c]);
  }
  const dia = overallDiameterMm(s);
  const sidewall = (s.width * s.aspect) / 100;

  return (
    <main><div className="inner">
      <p className="breadcrumb"><Link href="/">Início</Link> › <Link href="/pneu">Medidas</Link> › {s.canonical}</p>
      <h1 style={{ color: "var(--fg)" }}>Pneu {s.canonical}</h1>
      <section className="card">
        <h3>O que a medida significa</h3>
        <p><span className="m">{s.width}</span> é a largura da banda de rodagem em milímetros; <span className="m">{s.aspect}</span> é a altura do flanco como porcentagem da largura ({sidewall.toFixed(0)} mm); <span className="m">R{s.rim}</span> indica construção radial e aro de {s.rim} polegadas. O diâmetro externo fica em torno de {dia.toFixed(0)} mm. Ao comprar, confira também o índice de carga e de velocidade gravados no pneu atual (ex.: 88H): eles precisam ser iguais ou superiores aos originais.</p>
      </section>
      <section>
        <h2>Carros que usam {s.canonical}</h2>
        <div className="grid3">
          {[...byModel.entries()].map(([k, list]) => (
            <div className="card" key={k}>
              <h3>{list[0].marca} {list[0].modelo}</h3>
              <ul className="plain">{list.map((c, i) => <li key={i}>{c.versao} <span className="muted">({c.anos})</span></li>)}</ul>
              <Link href={`/carro/${k}/${list[0].anoFim}`}>Ver medidas por ano</Link>
            </div>
          ))}
        </div>
      </section>
      <section className="soon">
        <h3>Preços de {s.canonical} nas lojas: em breve</h3>
        <p className="muted" style={{ margin: 0 }}>Aqui vão aparecer as ofertas de Mercado Livre, PneuStore e outras lojas parceiras, com a etiqueta Inmetro de cada modelo e o custo por km para o seu uso.</p>
      </section>
      <section className="card">
        <h3>Como escolher entre pneus da mesma medida</h3>
        <dl className="faq">
          <dt>Etiqueta Inmetro</dt><dd>Compare a nota de aderência no molhado (A é a melhor frenagem na chuva) e de resistência ao rolamento (A consome menos combustível). A diferença entre A e E em rolamento chega a cerca de 7% no consumo.</dd>
          <dt>Treadwear</dt><dd>Número gravado na lateral (ex.: 400). É um índice relativo de durabilidade do fabricante; dentro da mesma marca, maior dura mais. Não compare entre marcas sem cautela.</dd>
          <dt>Índice de carga e velocidade</dt><dd>Use o mesmo do original ou superior. Picapes e utilitários costumam exigir índice de carga maior.</dd>
          <dt>Medida alternativa</dt><dd>Só use uma medida diferente se o fabricante do carro homologar (consta no manual). Diferença de diâmetro altera velocímetro, ABS e consumo.</dd>
        </dl>
      </section>
    </div></main>
  );
}
