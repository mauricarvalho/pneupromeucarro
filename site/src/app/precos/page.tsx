import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta, getSite } from "@/lib/site";
import { allSizes } from "@/lib/vehicles";
import { sizeFromSlug } from "@/lib/tireSize";
import { sizeDaily, seriesSummary } from "@/lib/series";
import { marketReport } from "@/lib/marketReport";
import SeriesChart, { IndexBars } from "@/components/SeriesChart";
import Price from "@/components/Price";
import CopyBlock from "@/components/CopyBlock";

export const revalidate = 3600;
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ medida?: string }> }): Promise<Metadata> {
  const m = await pageMeta("precos"); const { medida } = await searchParams;
  const s = medida ? sizeFromSlug(medida) : null;
  return s ? { ...m, title: `Histórico de preço do pneu ${s.canonical}: gráfico diário`, alternates: { canonical: `./?medida=${medida}` } } : m;
}
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const sizeSlug = (c: string) => c.toLowerCase().replace(/[^0-9a-z]+/g, "-").replace(/-+/g, "-");
const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1).replace(".", ",")}%`;

/** Painel de preços: gráfico diário por medida (mediana + menor), índice por marca e por faixa, tudo incorporável. */
export default async function Precos({ searchParams }: { searchParams: Promise<{ medida?: string }> }) {
  const { medida } = await searchParams;
  const sizes = allSizes();
  const sel = (medida && sizes.find((s) => s.slug === medida)) || sizes.find((s) => s.slug === "185-65-r15") || sizes[0];
  const [series, r, site] = await Promise.all([sizeDaily(sel.canonical, 90), marketReport(), getSite()]);
  const sum = seriesSummary(series);
  const verdict = sum ? (sum.vsAvg <= -3 ? { t: "bom dia para comprar", c: "good", w: `hoje está ${pct(sum.vsAvg)} abaixo da média de 30 dias` } : sum.vsAvg >= 3 ? { t: "acima do normal", c: "bad", w: `hoje está ${pct(sum.vsAvg)} acima da média de 30 dias; se puder, espere` } : { t: "preço normal", c: "", w: "hoje está na média dos últimos 30 dias" }) : null;
  const embed = `<iframe data-pmc src="${site.url}/embed/grafico/${sel.slug}" width="100%" height="360" style="border:0;border-radius:12px" loading="lazy" title="Histórico de preço do pneu ${sel.canonical}"></iframe>\n<p><a href="${site.url}/precos?medida=${sel.slug}">Histórico de preço do pneu ${sel.canonical}</a> por Pneu pro Meu Carro</p>`;
  return (
    <>
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/dados">Dados</Link> › Painel de preços</p>
        <h1>Painel de preços</h1>
        <p className="lead">Quanto custa um pneu hoje, como estava ontem e há três meses. Preço por pneu, {r.items.toLocaleString("pt-BR")} anúncios em {r.sizes} medidas, coletado todo dia. Todos os gráficos podem ser incorporados no seu site.</p>
      </div></section>
      <main><div className="inner precos">
        <section className="pc-pick">
          <label htmlFor="pc-size">Medida</label>
          <form action="/precos" method="get" className="pc-form"><select id="pc-size" name="medida" defaultValue={sel.slug}>{sizes.map((s) => <option key={s.slug} value={s.slug}>{s.canonical}</option>)}</select><button type="submit" className="go small">Ver</button></form>
          <span className="muted">ou <Link href={`/pneu/${sel.slug}`}>ver as ofertas de {sel.canonical} →</Link></span>
        </section>

        {sum && verdict ? (
          <section className="pc-stats">
            <div className={`stat ${verdict.c}`}><b>{verdict.t}</b><span>{verdict.w}</span></div>
            <div className="stat"><Price v={sum.today} size="md" /><span>mediana hoje ({sum.n} anúncios)</span></div>
            <div className="stat"><Price v={sum.avg30} size="md" /><span>média dos últimos 30 dias</span></div>
            <div className="stat"><Price v={sum.min} size="md" /><span>menor mediana em {sum.days} dias</span></div>
          </section>
        ) : null}

        <section className="pc-chart">
          <SeriesChart series={series} title={`Preço por pneu ${sel.canonical}, últimos ${series.length} dias`} />
          <details className="fold"><summary>Incorporar este gráfico no seu site</summary><div><CopyBlock code text={embed} label="Copiar código" /><p className="fine">Atualiza sozinho todo dia. Pedimos que o link de crédito fique visível. Mais widgets em <Link href="/incorporar">Incorporar</Link>.</p></div></details>
        </section>

        <section className="pc-two">
          <div>
            <div className="sec-head"><h2>Marcas: índice vs. mediana da medida</h2><span className="hint">1,00 = preço mediano</span></div>
            <p className="muted">Compara cada marca com a mediana da mesma medida, então o índice não é distorcido por marcas que só vendem aro grande. Abaixo de 1 = mais barata que o mercado.</p>
            <IndexBars rows={r.brandIdx.map((b) => ({ label: cap(b.brand), idx: b.idx, n: b.n, slug: slugify(b.brand) }))} hrefBase="/marca/" />
            <details className="fold" style={{ marginTop: 10 }}><summary>Incorporar o ranking de marcas</summary><div><CopyBlock code text={`<iframe data-pmc src="${site.url}/embed/marcas" width="100%" height="640" style="border:0;border-radius:12px" loading="lazy" title="Índice de preço por marca de pneu"></iframe>\n<p><a href="${site.url}/precos">Índice de preço por marca</a> por Pneu pro Meu Carro</p>`} label="Copiar código" /></div></details>
          </div>
          <div>
            <div className="sec-head"><h2>Faixas</h2><span className="hint">índice vs. mediana da medida</span></div>
            <ul className="plain pc-tiers">{r.byTier.filter((t) => t.n).map((t) => <li key={t.tier}><span>{t.label}</span><b>{t.med.toFixed(2).replace(".", ",")}</b><small>{t.tier !== "entrada" && r.byTier.find((x) => x.tier === "entrada")?.n ? `${t.vsEntry.toFixed(2).replace(".", ",")}× a entrada · ` : ""}{t.n} anúncios</small></li>)}</ul>
            <div className="sec-head" style={{ marginTop: 14 }}><h2>Medidas que mais mudaram</h2><span className="hint">mês contra mês</span></div>
            {!r.biggestDrops.length && !r.biggestRises.length ? <p className="muted">Aparece quando houver dois meses de histórico.</p> : null}
            <ul className="plain pc-moves">
              {r.biggestDrops.filter((d) => d.delta < 0).map((d) => <li key={d.size}><Link href={`/precos?medida=${sizeSlug(d.size)}`}>{d.size}</Link><span className="good">{pct(d.delta)}</span><Price v={d.now} size="sm" /></li>)}
              {r.biggestRises.filter((d) => d.delta > 0).map((d) => <li key={d.size}><Link href={`/precos?medida=${sizeSlug(d.size)}`}>{d.size}</Link><span className="bad">{pct(d.delta)}</span><Price v={d.now} size="sm" /></li>)}
            </ul>
          </div>
        </section>
        <p className="fine">Mediana = metade dos anúncios custa menos, metade custa mais; não é puxada por um anúncio errado. Menor preço do dia = o anúncio mais barato encontrado, já convertido para preço por pneu. Dados abertos (CC BY): <Link href="/dados">/dados</Link> e <a href="/dados.csv">dados.csv</a>.</p>
      </div></main>
    </>
  );
}
