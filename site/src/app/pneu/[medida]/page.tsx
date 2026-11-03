import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sidewall from "@/components/Sidewall";
import InmetroLabel from "@/components/InmetroLabel";
import CostCalculator from "@/components/CostCalculator";
import { allSizes, vehiclesUsingSize } from "@/lib/vehicles";
import { sizeFromSlug } from "@/lib/tireSize";
import { searchML } from "@/lib/ml";
import OffersList from "@/components/OffersList";

export const revalidate = 86400;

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
    description: `Medida ${s.canonical}: usada em ${ex}${cars.length > 3 ? " e outros" : ""}. O que a medida significa, a etiqueta Inmetro e quanto cada pneu custa por km.`,
  };
}

export default async function SizePage({ params }: { params: Promise<{ medida: string }> }) {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) notFound();
  const cars = vehiclesUsingSize(medida);
  const offers = await searchML(s);
  const byModel = new Map<string, typeof cars>();
  for (const c of cars) {
    const k = `${c.marcaSlug}/${c.modeloSlug}`;
    byModel.set(k, [...(byModel.get(k) || []), c]);
  }

  return (
    <>
      <section className="hero"><div className="inner">
        <p className="breadcrumb"><Link href="/">Início</Link> › <Link href="/pneu">Medidas</Link> › {s.canonical}</p>
        <h1>Pneu {s.canonical}</h1>
        <p className="lead">Usado em {byModel.size} modelo{byModel.size > 1 ? "s" : ""} na nossa base. Abaixo: o que a medida significa, quais carros usam e como escolher entre pneus desse tamanho.</p>
      </div></section>
      <main><div className="inner">
        <section className="two">
          <div>
            <h2>O que está gravado</h2>
            <Sidewall size={s} />
          </div>
          <div>
            <h2>Carros que usam {s.canonical}</h2>
            <div className="cars">
              {[...byModel.entries()].map(([k, list]) => (
                <Link className="car" key={k} href={`/carro/${k}/${list[0].anoFim}`}>
                  <b>{list[0].marca} {list[0].modelo}</b>
                  <span>{[...new Set(list.map((c) => c.versao.split(" / ")[0]))].slice(0, 3).join(", ")}{list.length > 3 ? "…" : ""}</span>
                  <span>{Math.min(...list.map((c) => c.anoIni))}–{Math.max(...list.map((c) => c.anoFim))}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <OffersList offers={offers} size={s.canonical} />

        <CostCalculator width={s.width} rim={s.rim} sizeLabel={s.canonical} />

        <section>
          <h2>Como escolher entre pneus {s.canonical}</h2>
          <div className="guide">
            <article><InmetroLabel title="Aderência no molhado" /><p className="muted">A freia em menos metros na chuva. Se chove muito onde você roda, não desça de B.</p></article>
            <article><InmetroLabel title="Resistência ao rolamento" /><p className="muted">A gasta menos combustível. Entre A e G a diferença de consumo chega a ~7%.</p></article>
            <article><h3>Treadwear e índices</h3><p className="muted">Treadwear é o índice de durabilidade gravado na lateral (ex.: 400): maior dura mais, mas compare só dentro da mesma marca. Índice de carga e velocidade (ex.: 88H) precisam ser iguais ou superiores aos do pneu atual.</p><p className="muted">Medida diferente da original só se o fabricante do carro homologar: muda velocímetro, ABS e consumo.</p></article>
          </div>
        </section>
      </div></main>
    </>
  );
}
