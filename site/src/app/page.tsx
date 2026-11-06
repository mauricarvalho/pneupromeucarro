import Link from "next/link";
import CarSearch, { type CarEntry } from "@/components/CarSearch";
import HomeCompare from "@/components/HomeCompare";
import BrandTile from "@/components/BrandTile";
import BrandTiles from "@/components/BrandTiles";
import SidewallPhoto from "@/components/SidewallPhoto";
import HowItWorks from "@/components/HowItWorks";
import CarWizard from "@/components/CarWizard";
import Price from "@/components/Price";
import { allSizes, loadVehicles, pickerIndex } from "@/lib/vehicles";
import { minPriceBySize, priceDrops, topDeals, logoSlugs, logoVersions } from "@/lib/db";
import { brandSummaries } from "@/lib/brands";
import { searchML } from "@/lib/ml";
import { getAffiliateConfig, mlAffiliateUrl } from "@/lib/affiliate";
import { sizeFromSlug } from "@/lib/tireSize";
import { getSite } from "@/lib/site";
import { KNOWN } from "@/lib/brandTier";

export const revalidate = 86400;

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
  const [prices, drops, deals, brands, logos, logoVer, cfg, site] = await Promise.all([
    minPriceBySize().catch(() => ({} as Record<string, { price: number; n: number }>)),
    priceDrops(6, KNOWN).catch(() => []),
    topDeals(6, KNOWN).catch(() => []),
    brandSummaries().catch(() => []),
    logoSlugs().catch(() => new Set<string>()),
    logoVersions().catch(() => ({} as Record<string, number>)),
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
        <aside className="hero-side" aria-label="Onde ver a medida">
          <SidewallPhoto size="185/65 R15" />
          <p className="hero-tip">Não sabe a medida? Ela fica gravada na lateral do pneu, perto da borda. <Link href="/idade-do-pneu">Ali também está a idade (DOT)</Link>.</p>
        </aside>
        <ul className="proof">
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 018.4 5h7.2a2 2 0 011.9 1.5L19 11m-14 0h14v6H5zm2 6v2m10-2v2M7.5 14h.01M16.5 14h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Medida de fábrica por versão</li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="18" cy="15" r="3" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>Preço por pneu, kit ou unidade</li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h2l2 11h10l2-7H7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>Compra na loja, sem cadastro</li>
        </ul>
        <div className="sizechips"><span>ou a medida:</span>{popular.slice(0, 3).map((s) => <Link key={s.slug} href={`/pneu/${s.slug}`}>{s.canonical}</Link>)}<Link href="/pneu" style={{ fontFamily: "var(--body)", fontSize: 13, border: 0, padding: 0, color: "var(--accent-text)", fontWeight: 600 }}>todas</Link></div>
      </div></section>

      <main><div className="inner">
        <section className="wiz-sec">
          <div className="sec-head"><h2>Qual pneu pro meu carro?</h2><span className="hint">4 passos · sem cadastro</span></div>
          <CarWizard index={pickerIndex()} />
        </section>
        {showcase.length ? (
          <section>
            <div className="sec-head"><h2>{drops.length ? "Caíram de preço hoje" : "Mais baratos de hoje"}</h2><Link href="/pneu">ver todas</Link></div>
            <ul className="drops">
              {showcase.map((d) => (
                <li key={d.id}><a href={d.url} data-id={d.id} rel="sponsored nofollow noopener" target="_blank">
                  <img src={d.thumb} alt="" loading="lazy" />
                  <span className="w">{d.size} · {cap(d.brand || "") || "Pneu"}</span>
                  <Price v={d.unit} size="md" />
                  {d.delta < 0 ? <span className="d">↓ {brl(-d.delta)} em 7 dias</span> : <span className="w">por pneu</span>}
                </a></li>
              ))}
            </ul>
          </section>
        ) : null}

        <HowItWorks />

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
              <li key={s.slug}><Link href={`/pneu/${s.slug}`}><span className="code small">{s.canonical}</span>{p ? <span className="p">a partir de <Price v={p.price} size="sm" /></span> : <span className="p">ver anúncios</span>}</Link></li>
            ); })}
          </ul>
        </section>

        {brands.length ? (
          <section>
            <div className="sec-head"><h2>Marcas com mais ofertas</h2><Link href="/marcas">comparar marcas</Link></div>
            <BrandTiles total={brands.length} tiles={brands.map((b) => <BrandTile key={b.slug} b={b} logos={logos} versions={logoVer} />)} />
          </section>
        ) : null}

        <section className="two">
          <div className="only-mobile"><h2>Onde ver a medida do seu pneu</h2><SidewallPhoto /></div>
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
