import Link from "next/link";
import type { Metadata } from "next";
import { getSite, fill } from "@/lib/site";
import { notFound } from "next/navigation";
import { brandSummaries, brandLabel } from "@/lib/brands";
import { mlItemsByBrand, logoSlugs, logoVersions } from "@/lib/db";
import { sizeFromSlug } from "@/lib/tireSize";
import { canonicalModel } from "@/lib/models";
import BrandReview from "@/components/BrandReview";
import { brandFlag, brandInfo } from "@/lib/brandInfo";
import { mediaFor } from "@/lib/media";

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await brandSummaries().catch(() => [])).map((b) => ({ marca: b.slug }));
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const slugOfSize = (s: string) => s.toLowerCase().replace(/[/ ]+/g, "-");

export async function generateMetadata({ params }: { params: Promise<{ marca: string }> }): Promise<Metadata> {
  const { marca } = await params;
  const b = (await brandSummaries()).find((x) => x.slug === marca);
  if (!b) return {};
  const site = await getSite();
  const vars = { marcaPneu: b.label, min: brl(b.min), medidasN: b.sizes, modelosN: b.models, site: site.name };
  return { title: fill(site.tpl.brand_title, vars), description: fill(site.tpl.brand_desc, vars) };
}

export default async function BrandPage({ params }: { params: Promise<{ marca: string }> }) {
  const { marca } = await params;
  const all = await brandSummaries();
  const b = all.find((x) => x.slug === marca);
  if (!b) notFound();
  const items = await mlItemsByBrand(b.brand);
  // Modelos da marca pelo dicionário; faixa de preço e medidas em que aparece.
  const models = new Map<string, { name: string; known: boolean; min: number; max: number; sizes: Map<string, number> }>();
  for (const it of items) {
    const cm = canonicalModel(b.brand, it.title);
    const key = cm.model.toLowerCase();
    const u = Number(it.price) / it.quantity;
    const m = models.get(key) || { name: cm.model, known: cm.known, min: u, max: u, sizes: new Map<string, number>() };
    m.min = Math.min(m.min, u); m.max = Math.max(m.max, u); m.sizes.set(it.size, Math.min(m.sizes.get(it.size) ?? Infinity, u));
    models.set(key, m);
  }
  const idx = b.index;
  const others = all.filter((x) => x.slug !== b.slug).slice(0, 6);

  const pct = (r: number | null) => r == null ? null : r < 0.97 ? { t: `${Math.round((1 - r) * 100)}% abaixo`, c: "up" } : r > 1.03 ? { t: `${Math.round((r - 1) * 100)}% acima`, c: "down" } : { t: "na média", c: "" };
  const ix = pct(idx);
  const freePct = b.freePct;
  const hasLogo = (await logoSlugs().catch(() => new Set<string>())).has(b.slug);
  const logoVer = (await logoVersions().catch(() => ({} as Record<string, number>)))[b.slug] || 0;
  const media = await mediaFor(b.slug).catch(() => []);
  const site = await getSite();

  return (
    <>
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/marcas">Marcas</Link></p>
        <div className="bhead">{hasLogo ? <img src={`/logos/${b.slug}?v=${logoVer}`} alt={b.label} /> : b.thumb ? <img src={b.thumb} alt="" /> : <span className="noimg" />}<div><h1>Pneus {b.label}{(() => { const f = brandFlag(b.brand); return f ? <span className="flag" title={f.country}>{f.flag}</span> : null; })()}</h1><span className="muted">{b.models} modelos · {b.sizes} medidas · {b.items} anúncios{(() => { const f = brandFlag(b.brand); return f ? <> · {f.country}</> : null; })()}</span>{(() => { const i = brandInfo(b.brand); const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(`pneu ${b.label} teste review`)}`; return <span className="blinks">{i?.group ? <span className="muted">grupo {i.group}</span> : null}{i?.site ? <a href={`https://${i.site.replace(/^https?:\/\//, "")}`} target="_blank" rel="nofollow noopener">site oficial ↗</a> : null}<a href={yt} target="_blank" rel="nofollow noopener">vídeos e testes ↗</a></span>; })()}</div></div>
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
            <p className="muted" style={{ margin: "4px 0 0" }}>Clique no modelo para ver o menor preço em cada medida.</p>
            <div className="olist mlist" style={{ marginTop: 6 }}>
              {[...models.values()].sort((a, c) => (a.name === "modelo não identificado" ? 1 : 0) - (c.name === "modelo não identificado" ? 1 : 0) || a.min - c.min).slice(0, 30).map((m) => (
                <details key={m.name} className="mrow">
                  <summary><span><b>{m.name === "modelo não identificado" ? "Outros (anúncio não informa o modelo)" : m.name}</b><span className="muted" style={{ display: "block", fontSize: 12 }}>{m.sizes.size} {m.sizes.size === 1 ? "medida" : "medidas"}</span></span><span className="code" style={{ fontSize: 18, whiteSpace: "nowrap" }}>{m.min === m.max ? brl(m.min) : `${brl(m.min)} a ${brl(m.max)}`}</span></summary>
                  <ul className="msizes">{[...m.sizes.entries()].sort((x, y) => x[1] - y[1]).map(([size, min]) => <li key={size}><Link href={`/pneu/${slugOfSize(size)}?marca=${b.slug}`}><span className="code small">{size}</span><b>{brl(min)}</b><span className="muted">ver ofertas →</span></Link></li>)}</ul>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <BrandReview b={b} media={media} siteUrl={site.url} />

        <p className="years"><span>Comparar com:</span>{others.slice(0, 4).map((o) => <Link key={o.slug} href={`/marcas?sel=${b.slug},${o.slug}`}>{o.label}</Link>)}<Link href="/marcas">todas</Link></p>
      </div></main>
    </>
  );
}
