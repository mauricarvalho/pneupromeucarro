import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VehiclePicker from "@/components/VehiclePicker";
import Sidewall from "@/components/Sidewall";
import CostCalculator from "@/components/CostCalculator";
import { allVehiclePages, distinctSizes, pickerIndex, versionsFor, yearsOf } from "@/lib/vehicles";
import { searchML } from "@/lib/ml";
import Offers from "@/components/Offers";
import SidewallPhoto from "@/components/SidewallPhoto";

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

  const priced = offers.filter((o) => o.price > 0).map((o) => o.price / o.quantity);
  const min = priced.length ? Math.min(...priced) : 0;
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
    { "@type": "Question", name: `Qual a medida do pneu do ${v0.marca} ${v0.modelo} ${ano}?`, acceptedAnswer: { "@type": "Answer", text: sizes.length === 1 ? `Todas as versões ${ano} usam ${sizes[0].canonical}.` : `Depende da versão: ${rows.map((r) => `${r.versao}: ${r.medida_original}`).join("; ")}.` } },
    ...(min > 0 ? [{ "@type": "Question", name: `Quanto custa o pneu do ${v0.modelo} ${ano}?`, acceptedAnswer: { "@type": "Answer", text: `Pneus ${main.canonical} a partir de ${brl(min)} por pneu no Mercado Livre (${offers.length} anúncios, atualizado diariamente).` } }] : []),
  ] };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <section className="band"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> / {v0.marca} / {v0.modelo}</p>
        <h1>Pneu do {v0.marca} {v0.modelo} {ano}</h1>
        <p className="code small">{sizes.map((x) => x.canonical).join("  ou  ")}</p>
        {min > 0 ? <p className="from">a partir de <strong>{brl(min)}</strong> por pneu <span>{offers.length} anúncios de {main.canonical}</span></p> : null}
        {sizes.length > 1 ? <p className="uses">A medida muda com a versão: confira a sua na tabela abaixo.</p> : null}
        <VehiclePicker index={pickerIndex()} initial={{ marca: v0.marca, modelo, ano }} compact />
      </div></section>

      <main><div className="inner">
        <Suspense><Offers offers={offers} size={main.canonical} /></Suspense>
        {sizes.length > 1 ? <p className="muted">Mostrando {main.canonical}. Outras medidas deste modelo: {sizes.slice(1).map((x, i) => <span key={x.slug}>{i > 0 ? ", " : ""}<Link href={`/pneu/${x.slug}`}>{x.canonical}</Link></span>)}.</p> : null}

        {/* <PriceAlert size={main.canonical} min={min || undefined} /> — desligado por ora, até o e-mail (Resend) estar configurado */}

        <details className="fold" open={sizes.length > 1}>
          <summary>Medida por versão do {v0.modelo} {ano}</summary>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Versão</th><th>Anos</th><th>Original</th><th>Alternativa</th><th>Confiança</th></tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i}><td>{r.versao}{r.observacao ? <div className="muted">{r.observacao}</div> : null}</td><td>{r.anos}</td><td className="m">{r.medida_original}</td><td className="m">{r.medida_alternativa || "—"}</td><td><span className={`conf ${r.confianca}`}>{r.confianca}</span></td></tr>
              ))}</tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 10 }}>Alta: medida padrão documentada. Média: varia por versão ou ano, confira o manual. Baixa: em verificação. A confirmação definitiva é a lateral do pneu atual.</p>
        </details>

        <details className="fold">
          <summary>Quanto cada pneu custa por km no {v0.modelo}</summary>
          <CostCalculator width={main.width} rim={main.rim} defaultCons={consumoPadrao(v0.modelo)} sizeLabel={main.canonical} basePrice={min || undefined} />
        </details>

        <details className="fold">
          <summary>O que {main.canonical} quer dizer</summary>
          <SidewallPhoto size={main.canonical} />
          <div style={{ display: "grid", gap: 12 }}>{sizes.map((x) => <Sidewall key={x.slug} size={x} />)}</div>
        </details>

        <p className="years">Outros anos: {years.map((yy) => <Link key={yy} href={`/carro/${marca}/${modelo}/${yy}`} aria-current={yy === y ? "page" : undefined}>{yy}</Link>)}</p>
      </div></main>
    </>
  );
}
