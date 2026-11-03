import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandSummaries, brandLabel } from "@/lib/brands";
import { mlItemsByBrand } from "@/lib/db";
import { sizeFromSlug } from "@/lib/tireSize";

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await brandSummaries().catch(() => [])).map((b) => ({ marca: b.slug }));
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const slugOfSize = (s: string) => s.toLowerCase().replace(/[/ ]+/g, "-");

export async function generateMetadata({ params }: { params: Promise<{ marca: string }> }): Promise<Metadata> {
  const { marca } = await params;
  const b = (await brandSummaries()).find((x) => x.slug === marca);
  if (!b) return {};
  return { title: `Pneus ${b.label}: preços por medida, a partir de ${brl(b.min)}`, description: `${b.models} pneus ${b.label} em ${b.sizes} medidas, com o menor preço por pneu em cada uma e comparação com o mercado.` };
}

export default async function BrandPage({ params }: { params: Promise<{ marca: string }> }) {
  const { marca } = await params;
  const all = await brandSummaries();
  const b = all.find((x) => x.slug === marca);
  if (!b) notFound();
  const items = await mlItemsByBrand(b.brand);
  // Modelos da marca: título sem medida/kit/marca, agrupado; faixa de preço e medidas em que aparece.
  const models = new Map<string, { name: string; min: number; max: number; sizes: Set<string> }>();
  for (const it of items) {
    const name = it.title.replace(new RegExp(`\\b${b.brand}\\b|pneus?|kit\\s*\\d|jogo|\\d{3}/\\d{2}\\s*r?\\s*\\d{2}|aro\\s*\\d+|\\d{2,3}[a-z]\\b`, "gi"), " ").replace(/\s{2,}/g, " ").trim();
    const key = name.toLowerCase().split(" ").slice(0, 2).join(" ");
    if (!key) continue;
    const u = Number(it.price) / it.quantity;
    const m = models.get(key) || { name, min: u, max: u, sizes: new Set<string>() };
    m.min = Math.min(m.min, u); m.max = Math.max(m.max, u); m.sizes.add(it.size);
    models.set(key, m);
  }
  const idx = b.index;
  const others = all.filter((x) => x.slug !== b.slug).slice(0, 6);

  return (
    <>
      <section className="band"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> / <Link href="/marcas">Marcas</Link></p>
        <h1>Pneus {b.label}</h1>
        <p className="from">a partir de <strong>{brl(b.min)}</strong> por pneu <span>{b.items} anúncios em {b.sizes} medidas</span></p>
        {idx != null ? <p className="uses">{idx < 0.97 ? `Costuma ficar ${Math.round((1 - idx) * 100)}% abaixo` : idx > 1.03 ? `Costuma ficar ${Math.round((idx - 1) * 100)}% acima` : "Fica na média"} do preço de mercado da medida. <Link href="/marcas">Comparar marcas</Link></p> : null}
      </div></section>
      <main><div className="inner">
        <section>
          <h2>Por medida</h2>
          <p className="muted">Menor preço por pneu {b.label} em cada medida e como se compara à mediana da medida.</p>
          <ul className="bsizes">
            {b.perSize.map((p) => (
              <li key={p.size}>
                <Link href={`/pneu/${slugOfSize(p.size)}?marca=${b.slug}`}>
                  <span className="code small">{p.size}</span>
                  <strong>{brl(p.min)}</strong>
                  <span className="muted">{p.models} {p.models === 1 ? "modelo" : "modelos"}{p.rel != null ? `, ${p.rel < 0.97 ? `${Math.round((1 - p.rel) * 100)}% abaixo` : p.rel > 1.03 ? `${Math.round((p.rel - 1) * 100)}% acima` : "na média"}` : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {models.size ? (
          <section>
            <h2>Modelos {b.label}</h2>
            <ul className="carlist">
              {[...models.values()].sort((a, c) => a.min - c.min).slice(0, 30).map((m) => (
                <li key={m.name}><b>{m.name}</b> <span>{m.min === m.max ? brl(m.min) : `${brl(m.min)} a ${brl(m.max)}`} por pneu, {m.sizes.size} {m.sizes.size === 1 ? "medida" : "medidas"}</span></li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <h2>Outras marcas</h2>
          <p className="years">{others.map((o) => <Link key={o.slug} href={`/marca/${o.slug}`}>{o.label}</Link>)}<Link href="/marcas">todas</Link></p>
        </section>
      </div></main>
    </>
  );
}
