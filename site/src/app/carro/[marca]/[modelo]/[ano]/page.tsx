import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VehiclePicker from "@/components/VehiclePicker";
import Sidewall from "@/components/Sidewall";
import CostCalculator from "@/components/CostCalculator";
import { allVehiclePages, distinctSizes, pickerIndex, versionsFor, yearsOf } from "@/lib/vehicles";
import { searchML } from "@/lib/ml";
import OffersList from "@/components/OffersList";

export const revalidate = 86400;

export const dynamicParams = false;
export function generateStaticParams() {
  return allVehiclePages();
}

type P = { marca: string; modelo: string; ano: string };

const consumoPadrao = (m: string) => {
  const s = m.toLowerCase();
  if (/s10|hilux|ranger|amarok|frontier|l200|toro|titano|trailblazer|sw4|pajero|commander/.test(s)) return 9;
  if (/tracker|creta|t-cross|nivus|kicks|hr-v|compass|renegade|duster|captur|corolla cross|2008|aircross|cactus|tiggo|haval|taos|pulse|fastback|kardian|oroch|montana|strada|saveiro|ecosport|outlander|song|yuan|wr-v|hb20x/.test(s)) return 10.5;
  return 13;
};

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const { marca, modelo, ano } = await params;
  const rows = versionsFor(marca, modelo, Number(ano));
  if (!rows.length) return {};
  const sizes = distinctSizes(rows).map((s) => s.canonical).join(", ");
  return {
    title: `Pneu do ${rows[0].marca} ${rows[0].modelo} ${ano}: medida original (${sizes})`,
    description: `Medida de pneu original do ${rows[0].marca} ${rows[0].modelo} ${ano} por versão: ${sizes}. Qual serve no seu, como ler a etiqueta Inmetro e quanto cada pneu custa por km.`,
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
  const main = sizes[0];
  const offers = await searchML(main);

  return (
    <>
      <section className="hero"><div className="inner">
        <p className="breadcrumb"><Link href="/">Início</Link> › {v0.marca} › {v0.modelo} › {ano}</p>
        <h1>Pneu do {v0.marca} {v0.modelo} {ano}</h1>
        <p className="lead">{sizes.length === 1 ? <>Todas as versões de {ano} usam <span className="m" style={{ color: "var(--on-asphalt)" }}>{sizes[0].canonical}</span>.</> : <>Em {ano} o {v0.modelo} usa {sizes.length} medidas conforme a versão. Confira qual é a sua na tabela.</>}</p>
        <VehiclePicker index={pickerIndex()} initial={{ marca: v0.marca, modelo, ano }} />
      </div></section>
      <main><div className="inner">
        <section className="two">
          <div>
            <h2>Medida{sizes.length > 1 ? "s" : ""} de fábrica</h2>
            <div style={{ display: "grid", gap: 12 }}>
              {sizes.map((s) => <Sidewall key={s.slug} size={s} />)}
            </div>
            <div className="chips" style={{ marginTop: 12 }}>{sizes.map((s) => <Link key={s.slug} className="chip" href={`/pneu/${s.slug}`}>Ver pneus {s.canonical}</Link>)}</div>
          </div>
          <div>
            <h2>Por versão</h2>
            <div className="tablewrap">
              <table>
                <thead><tr><th>Versão</th><th>Anos</th><th>Original</th><th>Alternativa</th><th>Confiança</th></tr></thead>
                <tbody>{rows.map((r, i) => (
                  <tr key={i}><td>{r.versao}{r.observacao ? <div className="muted">{r.observacao}</div> : null}</td><td>{r.anos}</td><td className="m">{r.medida_original}</td><td className="m">{r.medida_alternativa || "—"}</td><td><span className={`conf ${r.confianca}`}>{r.confianca}</span></td></tr>
                ))}</tbody>
              </table>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Alta: medida padrão documentada. Média: varia por versão ou ano, confira o manual. Baixa: em verificação, use como ponto de partida. A confirmação definitiva é a lateral do pneu atual.</p>
          </div>
        </section>

        <OffersList offers={offers} size={main.canonical} />

        <CostCalculator width={main.width} rim={main.rim} defaultCons={consumoPadrao(v0.modelo)} sizeLabel={main.canonical} />

        <section>
          <h2>Outros anos do {v0.modelo}</h2>
          <div className="chips">{years.map((yy) => <Link key={yy} className="chip" href={`/carro/${marca}/${modelo}/${yy}`} aria-current={yy === y ? "page" : undefined}>{yy}</Link>)}</div>
        </section>
      </div></main>
    </>
  );
}
