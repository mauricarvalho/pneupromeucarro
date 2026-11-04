import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sidewall from "@/components/Sidewall";
import SidewallPhoto from "@/components/SidewallPhoto";
import TireCalc from "@/components/TireCalc";
import CostCalculator from "@/components/CostCalculator";
import Offers from "@/components/Offers";
import PriceAlert from "@/components/PriceAlert";
import { allSizes, vehiclesUsingSize } from "@/lib/vehicles";
import { sizeFromSlug } from "@/lib/tireSize";
import { searchML } from "@/lib/ml";
import { sizeAvg30, logoVersions } from "@/lib/db";
import { sizeDaily } from "@/lib/series";
import PriceChart from "@/components/PriceChart";
import FromPrice from "@/components/FromPrice";
import { getSite, fill } from "@/lib/site";

export const revalidate = 86400;
export const dynamicParams = false;
export function generateStaticParams() { return allSizes().map((s) => ({ medida: s.slug })); }

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isRemold = (t: string) => /remold|recauchut|reform|recap/i.test(t);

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
  const vars = { medida: s.canonical, min: Number.isFinite(min) ? brl(min) : "", n: offers.length || "", carros: ex ? `${ex}${cars.length > 3 ? " e outros" : ""}` : "vários carros", site: site.name };
  return {
    title: fill(site.tpl.size_title, vars),
    description: fill(site.tpl.size_desc, vars),
    robots: offers.length < site.noindexMin ? { index: false, follow: true } : undefined,
  };
}

export default async function SizePage({ params }: { params: Promise<{ medida: string }> }) {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) notFound();
  const cars = vehiclesUsingSize(medida);
  const [offers, avg30, site, daily, logoV] = await Promise.all([searchML(s), sizeAvg30(s.canonical).catch(() => null), getSite(), sizeDaily(s.canonical, 30).catch(() => []), logoVersions().catch(() => ({} as Record<string, number>))]);
  const fresh = offers.filter((o) => o.price > 0 && !isRemold(o.title));
  const priced = (fresh.length ? fresh : offers.filter((o) => o.price > 0)).map((o) => o.price / o.quantity);
  // Mínimo por marca: o topo (client) usa quando a URL tem ?marca=, para o "a partir de" bater com a lista filtrada. A página continua estática.
  const minByBrand: Record<string, number> = {};
  for (const o of fresh) { const u = o.price / o.quantity; if (o.brand && (!minByBrand[o.brand] || u < minByBrand[o.brand])) minByBrand[o.brand] = u; }
  const min = priced.length ? Math.min(...priced) : 0;
  const max = priced.length ? Math.max(...priced) : 0;
  const brands = new Set(offers.map((o) => o.brand).filter(Boolean)).size;
  const byModel = new Map<string, typeof cars>();
  for (const c of cars) { const k = `${c.marcaSlug}/${c.modeloSlug}`; byModel.set(k, [...(byModel.get(k) || []), c]); }
  const models = [...byModel.entries()];
  const diff = avg30 && avg30.days >= 3 && min > 0 ? min - avg30.avg : null;
  const alerts = !!process.env.RESEND_API_KEY;

  const jsonLd = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: site.url }, { "@type": "ListItem", position: 2, name: "Medidas", item: `${site.url}/pneu` }, { "@type": "ListItem", position: 3, name: s.canonical, item: `${site.url}/pneu/${s.slug}` } ] },
    ...(priced.length ? [{ "@context": "https://schema.org", "@type": "Product", name: `Pneu ${s.canonical}`, image: offers.find((o) => o.thumbnail)?.thumbnail,
      offers: { "@type": "AggregateOffer", priceCurrency: "BRL", lowPrice: min.toFixed(2), highPrice: max.toFixed(2), offerCount: priced.length, availability: "https://schema.org/InStock" } }] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="band"><div className="inner">
        <div className="ctx">
          <small>{models.length ? `Medida de fábrica do ${models.slice(0, 2).map(([, l]) => `${l[0].marca} ${l[0].modelo}`).join(", ")}${models.length > 2 ? ` e mais ${models.length - 2}` : ""}` : "Medida de pneu"}</small>
          <h1 className="code">{s.canonical}<Link href="/">trocar</Link></h1>
        </div>
        {min > 0 ? <Suspense fallback={<p className="from"><small>a partir de</small><strong>{brl(min)}</strong></p>}><FromPrice min={min} byBrand={minByBrand} /></Suspense> : null}
      </div></section>

      <section className="readout"><div className="inner readout-grid">
        {daily.length >= 7 ? <Link href={`/precos?medida=${s.slug}`} className="readout-spark" title="Ver o gráfico de 90 dias"><PriceChart series={daily.map((d) => ({ d: d.d, p: d.med }))} small label={`Mediana de ${s.canonical} nos últimos ${daily.length} dias`} /><span>{daily.length} dias · gráfico →</span></Link> : null}
        {offers.length ? (
          <p><b>{offers.length} ofertas{brands ? ` de ${brands} marcas` : ""}</b>, comparadas pelo preço por pneu.{" "}
            {diff != null ? (diff < -2 ? <>Hoje está <b className="up">{brl(-diff)} abaixo</b> da média dos últimos {avg30!.days} dias: bom momento para comprar.</> : diff > 2 ? <>Hoje está <b className="down">{brl(diff)} acima</b> da média dos últimos {avg30!.days} dias; se puder, vale esperar.</> : <>Hoje está na média dos últimos {avg30!.days} dias.</>) : "Guardamos o preço todo dia; em alguns dias dizemos se vale comprar agora ou esperar."}
          </p>
        ) : <p>Ainda não temos ofertas desta medida. Buscamos novos anúncios todo dia.</p>}
      </div></section>

      <main><div className="inner">
        <Suspense><Offers offers={offers} size={s.canonical} alerts={alerts} logoV={logoV} /></Suspense>

        {alerts ? <div id="alerta"><PriceAlert size={s.canonical} min={min || undefined} /></div> : null}

        {models.length ? (
          <details className="fold">
            <summary>Carros que usam {s.canonical}</summary>
            <ul className="carlist">{models.map(([k, list]) => <li key={k}><Link href={`/carro/${k}/${list[0].anoFim}`}>{list[0].marca} {list[0].modelo}</Link><span>{Math.min(...list.map((c) => c.anoIni))} a {Math.max(...list.map((c) => c.anoFim))}, {[...new Set(list.map((c) => c.versao.split(" / ")[0]))].slice(0, 3).join(", ")}</span></li>)}</ul>
          </details>
        ) : null}

        <details className="fold" id="custo">
          <summary>Quanto cada pneu {s.canonical} custa por km</summary>
          <CostCalculator width={s.width} rim={s.rim} sizeLabel={s.canonical} basePrice={min || undefined} />
        </details>

        <details className="fold">
          <summary>Trocar {s.canonical} por outra medida? Calculadora</summary>
          <TireCalc a={s.slug} compact />
          <p className="muted" style={{ marginTop: 10 }}><Link href={`/precos?medida=${s.slug}`}>Histórico de preço de {s.canonical} (gráfico de 90 dias) →</Link></p>
          <p className="muted" style={{ marginTop: 10 }}><Link href={`/trocar-aro/${s.slug}`}>Trocar {s.canonical} por aro {s.rim + 1} ou {s.rim + 2}: medidas equivalentes →</Link> · <Link href={`/calculadora?a=${s.slug}`}>calculadora completa</Link></p>
        </details>

        <details className="fold">
          <summary>Confira a medida na lateral do pneu atual</summary>
          <SidewallPhoto size={s.canonical} />
          <Sidewall size={s} />
          <p className="muted" style={{ marginTop: 12 }}>Índice de carga e velocidade (ex.: 88H) precisam ser iguais ou maiores que os do pneu atual. Medida diferente da original só com homologação do fabricante.</p>
        </details>
        <script id="hash-open" dangerouslySetInnerHTML={{ __html: "if(location.hash==='#custo'){var d=document.getElementById('custo');if(d){d.open=true;d.scrollIntoView()}}" }} />
      </div></main>
    </>
  );
}
