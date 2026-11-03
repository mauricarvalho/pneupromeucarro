import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sidewall from "@/components/Sidewall";
import CostCalculator from "@/components/CostCalculator";
import Offers from "@/components/Offers";
import SidewallPhoto from "@/components/SidewallPhoto";
import { allSizes, vehiclesUsingSize } from "@/lib/vehicles";
import { sizeFromSlug } from "@/lib/tireSize";
import { searchML } from "@/lib/ml";
import { getSite } from "@/lib/site";

export const revalidate = 86400;

export const dynamicParams = false;
export function generateStaticParams() {
  return allSizes().map((s) => ({ medida: s.slug }));
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export async function generateMetadata({ params }: { params: Promise<{ medida: string }> }): Promise<Metadata> {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) return {};
  const cars = vehiclesUsingSize(medida);
  const ex = [...new Set(cars.map((c) => `${c.marca} ${c.modelo}`))].slice(0, 3).join(", ");
  const offers = await searchML(s);
  const min = Math.min(...offers.filter((o) => o.price > 0).map((o) => o.price / o.quantity));
  const from = Number.isFinite(min) ? ` a partir de ${brl(min)} por pneu` : "";
  const site = await getSite();
  return {
    title: `Pneu ${s.canonical}: preços${from}`,
    description: `Compare ${offers.length || ""} anúncios de pneu ${s.canonical}${from}. Medida usada em ${ex}${cars.length > 3 ? " e outros" : ""}.`,
    robots: offers.length < site.noindexMin ? { index: false, follow: true } : undefined,
  };
}

export default async function SizePage({ params }: { params: Promise<{ medida: string }> }) {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) notFound();
  const cars = vehiclesUsingSize(medida);
  const offers = await searchML(s);
  const priced = offers.filter((o) => o.price > 0).map((o) => o.price / o.quantity);
  const min = priced.length ? Math.min(...priced) : 0;
  const byModel = new Map<string, typeof cars>();
  for (const c of cars) {
    const k = `${c.marcaSlug}/${c.modeloSlug}`;
    byModel.set(k, [...(byModel.get(k) || []), c]);
  }
  const models = [...byModel.entries()];
  const site = await getSite();
  const max = priced.length ? Math.max(...priced) : 0;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: site.url },
      { "@type": "ListItem", position: 2, name: "Medidas", item: `${site.url}/pneu` },
      { "@type": "ListItem", position: 3, name: s.canonical, item: `${site.url}/pneu/${s.slug}` },
    ] },
    ...(priced.length ? [{ "@context": "https://schema.org", "@type": "Product", name: `Pneu ${s.canonical}`, description: `Pneus ${s.canonical} de ${[...new Set(offers.map((o) => o.brand).filter(Boolean))].slice(0, 6).map((b) => b.charAt(0) + b.slice(1).toLowerCase()).join(", ")}.`,
      image: offers.find((o) => o.thumbnail)?.thumbnail, offers: { "@type": "AggregateOffer", priceCurrency: "BRL", lowPrice: min.toFixed(2), highPrice: max.toFixed(2), offerCount: priced.length, availability: "https://schema.org/InStock" } }] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="band"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> / <Link href="/pneu">Medidas</Link></p>
        <h1 className="code">{s.width}/{s.aspect} R{s.rim}</h1>
        {min > 0 ? (
          <p className="from">a partir de <strong>{brl(min)}</strong> por pneu <span>{offers.length} anúncios</span></p>
        ) : (
          <p className="from"><span>{offers.length ? `${offers.length} anúncios` : "buscando anúncios"}</span></p>
        )}
        {models.length ? (
          <p className="uses">Medida de fábrica do {models.slice(0, 4).map(([k, l], i) => <span key={k}>{i > 0 ? ", " : ""}<Link href={`/carro/${k}/${l[0].anoFim}`}>{l[0].marca} {l[0].modelo}</Link></span>)}{models.length > 4 ? ` e mais ${models.length - 4}` : ""}.</p>
        ) : null}
      </div></section>

      <main><div className="inner">
        <Suspense><Offers offers={offers} size={s.canonical} /></Suspense>

        {/* <PriceAlert size={s.canonical} min={min || undefined} /> — desligado por ora, até o e-mail (Resend) estar configurado */}

        <details className="fold">
          <summary>Quanto cada pneu {s.canonical} custa por km</summary>
          <CostCalculator width={s.width} rim={s.rim} sizeLabel={s.canonical} basePrice={min || undefined} />
        </details>

        {models.length ? (
          <details className="fold">
            <summary>Carros que usam {s.canonical}</summary>
            <ul className="carlist">
              {models.map(([k, list]) => (
                <li key={k}><Link href={`/carro/${k}/${list[0].anoFim}`}>{list[0].marca} {list[0].modelo}</Link> <span>{Math.min(...list.map((c) => c.anoIni))} a {Math.max(...list.map((c) => c.anoFim))}, {[...new Set(list.map((c) => c.versao.split(" / ")[0]))].slice(0, 3).join(", ")}</span></li>
              ))}
            </ul>
          </details>
        ) : null}

        <details className="fold">
          <summary>O que {s.canonical} quer dizer</summary>
          <SidewallPhoto size={s.canonical} />
          <Sidewall size={s} />
          <p className="muted" style={{ marginTop: 12 }}>Índice de carga e velocidade (ex.: 88H) precisam ser iguais ou maiores que os do pneu atual. Medida diferente da original só com homologação do fabricante: muda velocímetro, ABS e consumo.</p>
        </details>
      </div></main>
    </>
  );
}
