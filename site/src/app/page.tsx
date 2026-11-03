import Link from "next/link";
import VehiclePicker from "@/components/VehiclePicker";
import SizeSearch from "@/components/SizeSearch";
import { allSizes, brands as carBrands, loadVehicles, pickerIndex } from "@/lib/vehicles";
import { minPriceBySize, topDeals } from "@/lib/db";
import SidewallPhoto from "@/components/SidewallPhoto";
import HomeCompare from "@/components/HomeCompare";
import BrandTile from "@/components/BrandTile";
import { brandSummaries } from "@/lib/brands";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { searchML } from "@/lib/ml";
import { sizeFromSlug } from "@/lib/tireSize";

export const revalidate = 86400;

const POPULAR_CARS = [
  { name: "Chevrolet Onix", href: "/carro/chevrolet/onix/2024" },
  { name: "Hyundai HB20", href: "/carro/hyundai/hb20/2024" },
  { name: "Fiat Strada", href: "/carro/fiat/strada/2024" },
  { name: "Volkswagen Polo", href: "/carro/volkswagen/polo/2024" },
  { name: "Fiat Argo", href: "/carro/fiat/argo/2024" },
  { name: "Toyota Corolla", href: "/carro/toyota/corolla/2024" },
  { name: "Jeep Compass", href: "/carro/jeep/compass/2024" },
  { name: "Chevrolet Tracker", href: "/carro/chevrolet/tracker/2024" },
  { name: "Volkswagen T-Cross", href: "/carro/volkswagen/t-cross/2024" },
  { name: "Hyundai Creta", href: "/carro/hyundai/creta/2024" },
  { name: "Toyota Hilux", href: "/carro/toyota/hilux/2024" },
  { name: "Fiat Mobi", href: "/carro/fiat/mobi/2024" },
];

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default async function Home() {
  const index = pickerIndex();
  const sizes = allSizes();
  const prices = await minPriceBySize().catch(() => ({}) as Record<string, { price: number; n: number }>);
  const deals = await topDeals(6).catch(() => []);
  const brands = (await brandSummaries().catch(() => [])).slice(0, 12);
  let logos = new Set<string>();
  try { logos = new Set(readdirSync(join(process.cwd(), "public", "logos")).filter((f) => f.endsWith(".png")).map((f) => f.replace(/\.png$/, ""))); } catch {}
  const demoSize = sizeFromSlug("185-65-r15")!;
  const demoOffers = await searchML(demoSize);
  const tool = process.env.ML_MATT_TOOL;
  const linkOf = (permalink: string, short: string | null) => {
    if (tool) { const u = new URL(permalink); u.searchParams.set("matt_word", process.env.ML_AFFILIATE_ID || "cama8244823"); u.searchParams.set("matt_tool", tool); return u.toString(); }
    return short || permalink;
  };
  const popular = ["185-65-r15", "175-70-r14", "205-55-r16", "175-65-r14", "185-60-r15", "195-55-r16", "205-60-r16", "215-60-r17", "195-65-r15", "265-65-r17", "215-55-r17", "225-45-r17"]
    .map((s) => sizes.find((x) => x.slug === s))
    .filter(Boolean) as typeof sizes;

  return (
    <>
      <section className="band home"><div className="inner">
        <h1>Qual pneu serve no seu carro e onde está mais barato</h1>
        <VehiclePicker index={index} />
        <SizeSearch sizes={sizes.map((s) => ({ canonical: s.canonical, slug: s.slug }))} />
        <p className="fine">{carBrands().length} marcas de carro, {loadVehicles().length} versões, {sizes.length} medidas. Preços do Mercado Livre, atualizados todo dia.</p>
      </div></section>

      <main><div className="inner">
        {deals.length ? (
          <section>
            <h2>Ofertas de hoje</h2>
            <p className="muted">O pneu mais barato de cada medida mais procurada.</p>
            <ul className="deals">
              {deals.map((d) => (
                <li key={d.item_id}>
                  <a href={linkOf(d.permalink, d.url)} rel="sponsored nofollow noopener" target="_blank">
                    <img src={d.thumbnail!} alt="" loading="lazy" width={96} height={96} />
                    <span className="code small">{d.size}</span>
                    <span className="b">{d.brand ? d.brand.charAt(0) + d.brand.slice(1).toLowerCase() : "Pneu"}</span>
                    <strong>{brl(d.unit)}</strong>
                    <span className="muted">por pneu{d.free_shipping ? ", frete grátis" : ""}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {brands.length ? (
          <section>
            <h2>Por marca</h2>
            <p className="muted">Todos os pneus da marca, por medida, e quanto ela costuma custar em relação ao mercado. <Link href="/marcas">Comparar marcas</Link></p>
            <ul className="btiles">{brands.map((b) => <li key={b.slug}><BrandTile b={b} logos={logos} /></li>)}</ul>
          </section>
        ) : null}

        <HomeCompare offers={demoOffers} size={demoSize.canonical} slug={demoSize.slug} />

        <section>
          <h2>Medidas mais procuradas</h2>
          <ul className="sizes">
            {popular.map((s) => {
              const p = prices[s.canonical];
              return (
                <li key={s.slug}>
                  <Link href={`/pneu/${s.slug}`}>
                    <span className="code small">{s.canonical}</span>
                    {p ? <span className="p">a partir de <b>{brl(p.price)}</b></span> : <span className="p">ver anúncios</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="muted"><Link href="/pneu">Todas as {sizes.length} medidas, por aro</Link></p>
        </section>

        <section>
          <h2>Carros mais procurados</h2>
          <ul className="carsrow">
            {POPULAR_CARS.map((c) => <li key={c.href}><Link href={c.href}>{c.name}</Link></li>)}
          </ul>
        </section>

        <section className="two">
          <div>
            <h2>Onde ver a medida do seu pneu</h2>
            <SidewallPhoto />
          </div>
          <div className="how">
          <h2>Como comparamos</h2>
          <dl>
            <dt>Preço por pneu</dt><dd>Anúncio de 1 ou kit de 4, a conta é a mesma: quanto custa cada pneu, com o frete separado.</dd>
            <dt>Custo por km</dt><dd>Durabilidade e consumo de combustível entram na conta. Um pneu 30% mais barato pode sair mais caro em três anos.</dd>
            <dt>Medida de fábrica</dt><dd>Cruzamos marca, modelo, ano e versão com a medida homologada, e dizemos o grau de confiança de cada linha.</dd>
          </dl>
          </div>
        </section>
      </div></main>
    </>
  );
}
