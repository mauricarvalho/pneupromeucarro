import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VehiclePicker from "@/components/VehiclePicker";
import { allVehiclePages, distinctSizes, pickerIndex, versionsFor, yearsOf } from "@/lib/vehicles";

export const dynamicParams = false;
export function generateStaticParams() {
  return allVehiclePages();
}

type P = { marca: string; modelo: string; ano: string };

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const { marca, modelo, ano } = await params;
  const rows = versionsFor(marca, modelo, Number(ano));
  if (!rows.length) return {};
  const sizes = distinctSizes(rows).map((s) => s.canonical).join(", ");
  return {
    title: `Pneu do ${rows[0].marca} ${rows[0].modelo} ${ano}: medida original (${sizes})`,
    description: `Medida de pneu original do ${rows[0].marca} ${rows[0].modelo} ${ano} por versão: ${sizes}. Veja qual serve no seu e como comparar preços.`,
  };
}

export default async function CarPage({ params }: { params: Promise<P> }) {
  const { marca, modelo, ano } = await params;
  const y = Number(ano);
  const rows = versionsFor(marca, modelo, y);
  if (!rows.length) notFound();
  const sizes = distinctSizes(rows);
  const years = yearsOf(marca, modelo);
  const v0 = rows[0];

  return (
    <>
      <section className="hero band"><div className="inner">
        <p className="breadcrumb" style={{ color: "var(--ink-muted)" }}><Link href="/">Início</Link> › {v0.marca} › {v0.modelo} › {ano}</p>
        <h1>Pneu do {v0.marca} {v0.modelo} {ano}</h1>
        <p className="lead">Medida original de fábrica por versão. Confira o índice de carga e velocidade na lateral do pneu atual antes de comprar.</p>
        <VehiclePicker index={pickerIndex()} initial={{ marca: v0.marca, modelo, ano }} />
      </div></section>
      <main><div className="inner">
        <section>
          <h2>Medidas usadas em {ano}</h2>
          <div className="chips">{sizes.map((s) => <Link key={s.slug} className="chip" href={`/pneu/${s.slug}`}>{s.canonical}</Link>)}</div>
        </section>
        <section className="card tablewrap">
          <table>
            <thead><tr><th>Versão</th><th>Geração</th><th>Anos</th><th>Medida original</th><th>Alternativa homologada</th><th>Confiança</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i}><td>{r.versao}{r.observacao ? <div className="muted">{r.observacao}</div> : null}</td><td>{r.geracao}</td><td>{r.anos}</td><td className="m">{r.medida_original}</td><td className="m">{r.medida_alternativa || "—"}</td><td><span className={`conf ${r.confianca}`}>{r.confianca}</span></td></tr>
            ))}</tbody>
          </table>
          <p className="muted" style={{ marginTop: 10 }}>Confiança <b>alta</b>: medida padrão amplamente documentada. <b>Média</b>: varia por versão ou ano; confira o manual. <b>Baixa</b>: em verificação; use só como ponto de partida.</p>
        </section>
        <section className="soon">
          <h3>Preços para o {v0.marca} {v0.modelo} nas lojas: em breve</h3>
          <p className="muted" style={{ margin: 0 }}>Ofertas de lojas parceiras com etiqueta Inmetro e custo por km para o seu uso.</p>
        </section>
        <section>
          <h3>Outros anos do {v0.modelo}</h3>
          <div className="chips">{years.map((yy) => <Link key={yy} className="chip" href={`/carro/${marca}/${modelo}/${yy}`} aria-current={yy === y ? "page" : undefined}>{yy}</Link>)}</div>
        </section>
      </div></main>
    </>
  );
}
