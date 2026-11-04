import Link from "next/link";
import CarSearch, { type CarEntry } from "@/components/CarSearch";
import HomeCompare from "@/components/HomeCompare";
import BrandTile from "@/components/BrandTile";
import SidewallPhoto from "@/components/SidewallPhoto";
import { allSizes, loadVehicles } from "@/lib/vehicles";
import { minPriceBySize, priceDrops, topDeals, logoSlugs } from "@/lib/db";
import { brandSummaries } from "@/lib/brands";
import { searchML } from "@/lib/ml";
import { getAffiliateConfig, mlAffiliateUrl } from "@/lib/affiliate";
import { sizeFromSlug } from "@/lib/tireSize";
import { getSite } from "@/lib/site";
import { KNOWN } from "@/lib/brandTier";

export const revalidate = 86400;

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");

export default async function Home() {
  const sizes = allSizes();
  const seen = new Map<string, CarEntry>();
  for (const v of loadVehicles()) {
    const k = `${v.marcaSlug}/${v.modeloSlug}`;
    const c = seen.get(k);
    if (!c) seen.set(k, { marca: v.marca, modelo: v.modelo, marcaSlug: v.marcaSlug, modeloSlug: v.modeloSlug, anoIni: v.anoIni, anoFim: v.anoFim });
    else { c.anoIni = Math.min(c.anoIni, v.anoIni); c.anoFim = Math.max(c.anoFim, v.anoFim); }
  }
  const cars = [...seen.values()].sort((a, b) => a.marca.localeCompare(b.marca) || a.modelo.localeCompare(b.modelo));
  const [prices, drops, deals, brands, logos, cfg, site] = await Promise.all([
    minPriceBySize().catch(() => ({} as Record<string, { price: number; n: number }>)),
    priceDrops(8, KNOWN).catch(() => []),
    topDeals(6, KNOWN).catch(() => []),
    brandSummaries().catch(() => []),
    logoSlugs().catch(() => new Set<string>()),
    getAffiliateConfig(),
    getSite(),
  ]);
  const linkOf = (permalink: string, short: string | null) => mlAffiliateUrl(cfg, permalink, short);
  const demoSize = sizeFromSlug("185-65-r15")!;
  const demoOffers = await searchML(demoSize);
  const pricedEntries = Object.entries(prices).filter(([, p]) => p.price > 0);
  const totalOffers = pricedEntries.reduce((a, [, p]) => a + p.n, 0);
  const pricedSizes = pricedEntries.length;
  const cheapestEntry = pricedEntries.filter(([k]) => !/^1[3-5]5\//.test(k)).sort((a, b) => a[1].price - b[1].price)[0];
  const cheapest = cheapestEntry?.[1].price || 0, cheapestSize = cheapestEntry?.[0] || "";
  const popular = ["185-65-r15", "175-70-r14", "205-55-r16", "175-65-r14", "185-60-r15", "195-55-r16"].map((s) => sizes.find((x) => x.slug === s)).filter(Boolean) as typeof sizes;
  const slugOfSize = (s: string) => s.toLowerCase().replace(/[/ ]+/g, "-");
  const showcase = drops.length ? drops.map((d) => ({ id: d.item_id, size: d.size, brand: d.brand, unit: d.unit, delta: d.unit - d.before, thumb: d.thumbnail!, url: linkOf(d.permalink, d.url) }))
    : deals.map((d) => ({ id: d.item_id, size: d.size, brand: d.brand, unit: d.unit, delta: 0, thumb: d.thumbnail!, url: linkOf(d.permalink, d.url) }));

  return (
    <>
      <section className="hero home"><div className="inner">
        <h1>{site.homeH1.includes(".") ? <>{site.homeH1.split(".")[0]}.<br /><span>{site.homeH1.split(".").slice(1).join(".").trim()}</span></> : site.homeH1}</h1>
        <p className="lead">Medida certa de fábrica, preço por pneu comparado entre lojas e marcas, e histórico para saber se hoje está bom.</p>
        <CarSearch cars={cars} />
        <aside className="hero-side" aria-label="Números de hoje">
          {cheapest > 0 ? <div className="stat accent"><b>{brl(cheapest)}</b><span>menor preço por pneu hoje{cheapestSize ? ` (${cheapestSize})` : ""}</span></div> : null}
          {totalOffers > 0 ? <div className="stat"><b>{totalOffers.toLocaleString("pt-BR")}</b><span>anúncios com preço, em {pricedSizes} medidas</span></div> : null}
          <div className="stat"><b>{drops.length ? drops.length : "24h"}</b><span>{drops.length ? "pneus caíram de preço nos últimos 7 dias" : "preços conferidos todo dia"}</span></div>
          <Link className="stat" href="/calculadora" style={{ textDecoration: "none" }}><b style={{ fontSize: 18 }}>Vai trocar de medida?</b><span>Calculadora: diâmetro, velocímetro e equivalentes →</span></Link>
        </aside>
        <div className="sizechips"><span>ou a medida:</span>{popular.slice(0, 3).map((s) => <Link key={s.slug} href={`/pneu/${s.slug}`}>{s.canonical}</Link>)}<Link href="/pneu" style={{ fontFamily: "var(--body)", fontSize: 13, border: 0, padding: 0, color: "var(--accent-text)", fontWeight: 600 }}>todas</Link></div>
      </div></section>

      <main><div className="inner">
        <div className="steps">
          <div><b>1</b><span>Achamos a medida de fábrica do seu carro</span></div>
          <div><b>2</b><span>Comparamos lojas pelo preço por pneu</span></div>
          <div><b>3</b><span>Você compra na loja, sem cadastro</span></div>
        </div>

        {showcase.length ? (
          <section>
            <div className="sec-head"><h2>{drops.length ? "Caíram de preço hoje" : "Mais baratos de hoje"}</h2><Link href="/pneu">ver todas</Link></div>
            <ul className="drops">
              {showcase.map((d) => (
                <li key={d.id}><a href={d.url} rel="sponsored nofollow noopener" target="_blank">
                  <img src={d.thumb} alt="" loading="lazy" />
                  <span className="w">{d.size} · {cap(d.brand || "") || "Pneu"}</span>
                  <strong>{brl(d.unit)}</strong>
                  {d.delta < 0 ? <span className="d">↓ {brl(-d.delta)} em 7 dias</span> : <span className="w">por pneu</span>}
                </a></li>
              ))}
            </ul>
          </section>
        ) : null}

        {brands.length ? (
          <section>
            <div className="sec-head"><h2>Por marca</h2><Link href="/marcas">comparar marcas</Link></div>
            <div className="pills" style={{ marginTop: 8 }}>{brands.slice(0, 10).map((b) => <Link key={b.slug} href={`/marca/${b.slug}`}>{b.label}</Link>)}</div>
          </section>
        ) : null}

        <HomeCompare offers={demoOffers} size={demoSize.canonical} slug={demoSize.slug} />

        <section>
          <div className="sec-head"><h2>Medidas mais procuradas</h2><Link href="/pneu">todas as {sizes.length}</Link></div>
          <ul className="sizes">
            {popular.map((s) => { const p = prices[s.canonical]; return (
              <li key={s.slug}><Link href={`/pneu/${s.slug}`}><span className="code small">{s.canonical}</span>{p ? <span className="p">a partir de <b>{brl(p.price)}</b></span> : <span className="p">ver anúncios</span>}</Link></li>
            ); })}
          </ul>
        </section>

        {brands.length ? (
          <section>
            <h2>Marcas com mais ofertas</h2>
            <ul className="btiles">{brands.slice(0, 5).map((b) => <li key={b.slug}><BrandTile b={b} logos={logos} /></li>)}</ul>
          </section>
        ) : null}

        <section className="two">
          <div><h2>Onde ver a medida do seu pneu</h2><SidewallPhoto /></div>
          <div className="how">
            <h2>Como comparamos</h2>
            <dl>
              <dt>Preço por pneu</dt><dd>Anúncio de 1 ou kit de 4, a conta é a mesma: quanto custa cada pneu, com o frete separado.</dd>
              <dt>Histórico</dt><dd>Guardamos o preço todo dia. Mostramos se hoje está acima ou abaixo do mês e avisamos quando cai.</dd>
              <dt>Medida de fábrica</dt><dd>Cruzamos marca, modelo, ano e versão com a medida homologada, e dizemos o grau de confiança.</dd>
            </dl>
          </div>
        </section>

        <p className="trust">Ganhamos comissão da loja quando você compra pelo nosso link. O seu preço não muda. <Link href="/como-ganhamos-dinheiro">Como funciona</Link></p>
      </div></main>
    </>
  );
}
