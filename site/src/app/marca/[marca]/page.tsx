import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandSummaries, brandLabel } from "@/lib/brands";
import { mlItemsByBrand, logoSlugs } from "@/lib/db";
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

  const pct = (r: number | null) => r == null ? null : r < 0.97 ? { t: `${Math.round((1 - r) * 100)}% abaixo`, c: "up" } : r > 1.03 ? { t: `${Math.round((r - 1) * 100)}% acima`, c: "down" } : { t: "na média", c: "" };
  const ix = pct(idx);
  const freePct = b.freePct;
  const hasLogo = (await logoSlugs().catch(() => new Set<string>())).has(b.slug);

  return (
    <>
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/marcas">Marcas</Link></p>
        <div className="bhead">{hasLogo ? <img src={`/logos/${b.slug}`} alt={b.label} /> : b.thumb ? <img src={b.thumb} alt="" /> : <span className="noimg" />}<div><h1>Pneus {b.label}</h1><span className="muted">{b.models} modelos · {b.sizes} medidas · {b.items} anúncios</span></div></div>
        <div className="stats3">
          <div><small>Preço vs. mercado</small><strong className={ix ? `rel ${ix.c}` : ""}>{ix ? ix.t : "—"}</strong></div>
          <div><small>A partir de</small><strong>{brl(b.min)}</strong></div>
          <div><small>Frete grátis</small><strong>{freePct}%</strong></div>
        </div>
      </div></section>
      <main><div className="inner">
        <section>
          <div className="sec-head"><h2>Por medida</h2><span className="hint">menor preço da marca</span></div>
          <ul className="bsizes">
            {b.perSize.map((p) => { const r = pct(p.rel); return (
              <li key={p.size}><Link href={`/pneu/${slugOfSize(p.size)}?marca=${b.slug}`}><span className="code small">{p.size}</span><strong>{brl(p.min)}</strong><span className={`muted rel ${r?.c || ""}`}>{p.models} {p.models === 1 ? "modelo" : "modelos"}{r ? ` · ${r.t}` : ""}</span></Link></li>
            ); })}
          </ul>
        </section>

        {models.size ? (
          <section>
            <div className="sec-head"><h2>Modelos {b.label}</h2><span className="hint">do mais barato</span></div>
            <ul className="olist" style={{ marginTop: 6 }}>
              {[...models.values()].sort((a, c) => a.min - c.min).slice(0, 30).map((m) => (
                <li key={m.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 14px", gap: 10 }}><span><b>{m.name}</b><span className="muted" style={{ display: "block", fontSize: 12 }}>{m.sizes.size} {m.sizes.size === 1 ? "medida" : "medidas"}</span></span><span className="code" style={{ fontSize: 18, whiteSpace: "nowrap" }}>{m.min === m.max ? brl(m.min) : `${brl(m.min)} a ${brl(m.max)}`}</span></li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="years"><span>Comparar com:</span>{others.slice(0, 4).map((o) => <Link key={o.slug} href={`/marcas?sel=${b.slug},${o.slug}`}>{o.label}</Link>)}<Link href="/marcas">todas</Link></p>
      </div></main>
    </>
  );
}
