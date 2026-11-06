import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sidewall from "@/components/Sidewall";
import SidewallPhoto from "@/components/SidewallPhoto";
import CostCalculator from "@/components/CostCalculator";
import Price from "@/components/Price";
import { allVehiclePages, distinctSizes, versionsFor, yearsOf } from "@/lib/vehicles";
import { searchML } from "@/lib/ml";
import { sizeAvg30, logoVersions } from "@/lib/db";
import { sizeDaily } from "@/lib/series";
import { partnerStores } from "@/lib/stores";
import PartnerStores from "@/components/PartnerStores";
import PriceChart from "@/components/PriceChart";
import { sellerName } from "@/lib/brandTier";
import { canonicalModel, modelLabel } from "@/lib/models";
import { getSite, fill } from "@/lib/site";

export const revalidate = 86400;
export const dynamicParams = false;
export function generateStaticParams() { return allVehiclePages(); }

type P = { marca: string; modelo: string; ano: string };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");
const isRemold = (t: string) => /remold|recauchut|reform|recap/i.test(t);
const slugOfSize = (s: string) => s.toLowerCase().replace(/[/ ]+/g, "-");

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
  const site = await getSite();
  const vars = { marca: rows[0].marca, modelo: rows[0].modelo, ano, medidas: sizes, site: site.name };
  return { title: fill(site.tpl.car_title, vars), description: fill(site.tpl.car_desc, vars) };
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
  const [offers, avg30, daily, logoV, stores] = await Promise.all([searchML(main), sizeAvg30(main.canonical).catch(() => null), sizeDaily(main.canonical, 30).catch(() => []), logoVersions().catch(() => ({} as Record<string, number>)), partnerStores()]);
  const fresh = offers.filter((o) => o.price > 0 && !isRemold(o.title)).sort((a, b) => a.price / a.quantity - b.price / b.quantity);
  const best = fresh[0] || offers.filter((o) => o.price > 0).sort((a, b) => a.price / a.quantity - b.price / b.quantity)[0];
  const min = best ? best.price / best.quantity : 0;
  const diff = avg30 && avg30.days >= 3 && min > 0 ? min - avg30.avg : null;
  // 3 marcas mais baratas além da melhor
  const byBrand = new Map<string, number>();
  for (const o of fresh) if (o.brand && o.brand !== best?.brand) { const u = o.price / o.quantity; if (!byBrand.has(o.brand) || u < byBrand.get(o.brand)!) byBrand.set(o.brand, u); }
  const minis = [...byBrand.entries()].sort((a, b) => a[1] - b[1]).slice(0, 3);
  const versionsOfMain = rows.filter((r) => r.medida_original === main.canonical).map((r) => r.versao.split(" / ")[0]);
  const others = sizes.slice(1).map((s) => ({ s, versions: rows.filter((r) => r.medida_original === s.canonical).map((r) => r.versao.split(" / ")[0]) }));

  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
    { "@type": "Question", name: `Qual a medida do pneu do ${v0.marca} ${v0.modelo} ${ano}?`, acceptedAnswer: { "@type": "Answer", text: sizes.length === 1 ? `Todas as versões ${ano} usam ${sizes[0].canonical}.` : `Depende da versão: ${rows.map((r) => `${r.versao}: ${r.medida_original}`).join("; ")}.` } },
    ...(min > 0 ? [{ "@type": "Question", name: `Quanto custa o pneu do ${v0.modelo} ${ano}?`, acceptedAnswer: { "@type": "Answer", text: `Pneus ${main.canonical} a partir de ${brl(min)} por pneu (${offers.length} anúncios, atualizado diariamente).` } }] : []),
  ] };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › {v0.marca} › {v0.modelo}</p>
        <h1>Pneu do {v0.modelo} {ano}</h1>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="seal">{main.canonical}</span>
          <span className="muted">medida de fábrica{versionsOfMain.length ? ` · versões ${[...new Set(versionsOfMain)].slice(0, 3).join(", ")}` : ""}</span>
        </div>
        {others.length ? <p className="years"><span>Outra versão?</span>{others.map(({ s, versions }) => <Link key={s.slug} href={`/pneu/${s.slug}`}>{[...new Set(versions)].slice(0, 2).join(", ")}: {s.canonical}</Link>)}</p> : null}
        <p className="years"><span>Ano:</span>{years.map((yy) => <Link key={yy} href={`/carro/${marca}/${modelo}/${yy}`} aria-current={yy === y ? "page" : undefined}>{yy}</Link>)}</p>
      </div></section>

      <main><div className="inner">
        {best ? (
          <>
            <p className="muted" style={{ margin: 0 }}>Para {main.canonical} achamos <b style={{ color: "var(--fg)" }}>{offers.length} ofertas</b> de {new Set(fresh.map((o) => o.brand).filter(Boolean)).size} marcas, comparadas pelo preço por pneu.{avg30 && avg30.days >= 3 ? ` Média dos últimos ${avg30.days} dias: ${brl(avg30.avg)}.` : ""}</p>
            <div className="bestcard">
              <div className="bh"><span className="lbl">Melhor oferta hoje</span></div>
              <div className="row">
                <span className="thumb">{best.thumbnail ? <img src={best.thumbnail} alt="" /> : <span className="noimg" />}{best.brand ? <img className="blogo" src={`/logos/${best.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")}${logoV[best.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")] ? `?v=${logoV[best.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")]}` : ""}`} alt="" loading="lazy" style={logoV[best.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")] ? undefined : { display: "none" }} /> : null}</span>
                <div className="what"><span className="brand">{cap(best.brand) || "Pneu"}</span><span className="title">{modelLabel(canonicalModel(best.brand, best.title))}</span><span className="meta">{sellerName(best.seller)}{best.freeShipping ? " · frete grátis" : ""}</span></div>
                <div className="price ctx">
                  <Price v={min} size="xl" />
                  <span>por pneu · jogo <b>{brl(min * 4)}</b></span>
                  {diff != null ? (Math.abs(diff) < 2 ? <span className="ctx-avg muted">na média dos últimos {avg30!.days} dias</span> : diff < 0 ? <span className="ctx-avg good">{brl(-diff)} abaixo da média do mês</span> : <span className="ctx-avg bad">{brl(diff)} acima da média do mês</span>) : null}
                  {daily.length >= 7 ? <PriceChart series={daily.map((d) => ({ d: d.d, p: d.med }))} small label={`Mediana de ${main.canonical} nos últimos ${daily.length} dias`} /> : null}
                </div>
              </div>
              <Link className="go with-price" href={`/pneu/${main.slug}`}>Ver as {offers.length} ofertas <span style={{ fontWeight: 600, fontSize: 14, opacity: .9 }}>{main.canonical} →</span></Link>
            </div>
            <PartnerStores stores={stores} size={main.canonical} compact />
            {minis.length ? <div className="minis">{minis.map(([b, u]) => <Link key={b} href={`/pneu/${main.slug}?marca=${b.toLowerCase().replace(/\s+/g, "-")}`}><small>{cap(b)}</small><Price v={u} size="sm" /></Link>)}</div> : null}
          </>
        ) : (
          <div className="offers-empty"><h2>Ofertas de {main.canonical}</h2><p>Medida nova no site: os anúncios desta medida entram na próxima atualização (hoje à noite ou amanhã cedo). <Link href={`/pneu/${main.slug}`}>Ver a página da medida</Link>.</p></div>
        )}

        <details className="fold" open={sizes.length > 1}>
          <summary>Medida por versão do {v0.modelo} {ano}</summary>
          <div className="tablewrap"><table>
            <thead><tr><th>Versão</th><th>Anos</th><th>Original</th><th>Alternativa</th><th>Confiança</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}><td>{r.versao}{r.observacao ? <div className="muted">{r.observacao}</div> : null}</td><td>{r.anos}</td><td className="m">{r.medida_original}</td><td className="m">{r.medida_alternativa || "—"}</td><td><span className={`conf ${r.confianca}`}>{r.confianca}</span></td></tr>)}</tbody>
          </table></div>
          <p className="muted" style={{ marginTop: 10 }}>Alta: medida padrão documentada. Média: varia por versão ou ano, confira o manual. Baixa: em verificação. A confirmação definitiva é a lateral do pneu atual.</p>
        </details>

        <details className="fold">
          <summary>Confira a medida na lateral do pneu atual</summary>
          <SidewallPhoto size={main.canonical} />
          <div style={{ display: "grid", gap: 12 }}>{sizes.map((x) => <Sidewall key={x.slug} size={x} />)}</div>
        </details>

        <details className="fold">
          <summary>Quanto cada pneu custa por km no {v0.modelo}</summary>
          <CostCalculator width={main.width} rim={main.rim} defaultCons={consumoPadrao(v0.modelo)} sizeLabel={main.canonical} basePrice={min || undefined} />
        </details>

        <p className="trust">Medida por versão: confira no manual ou na lateral do pneu atual. Ganhamos comissão da loja; seu preço não muda. <Link href="/como-ganhamos-dinheiro">Como funciona</Link></p>
      </div></main>
    </>
  );
}
