import type { Metadata } from "next";
import Link from "next/link";
import { marketReport } from "@/lib/marketReport";
import { getSite } from "@/lib/site";
import Price from "@/components/Price";

export const revalidate = 86400;
export async function generateMetadata(): Promise<Metadata> {
  const r = await marketReport();
  return { title: `Índice de preço de pneus · ${r.month}: ${r.items} anúncios em ${r.sizes} medidas`, description: `Dados abertos sobre o preço de pneus de carro no Brasil, atualizados todo dia: preço por pneu por medida, marcas premium vs. entrada, quedas e altas do mês. Livre para citar com link.`, alternates: { canonical: "./" } };
}
const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1).replace(".", ",")}%`;
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export default async function Dados() {
  const [r, site] = await Promise.all([marketReport(), getSite()]);
  const prem = r.byTier.find((t) => t.tier === "premium"), mid = r.byTier.find((t) => t.tier === "intermediaria");
  const ld = { "@context": "https://schema.org", "@type": "Dataset", name: `Índice de preço de pneus no Brasil (${r.month})`, description: `Preço por pneu de ${r.items} anúncios em ${r.sizes} medidas e ${r.brands} marcas, coletados diariamente do Mercado Livre e lojas parceiras.`, url: `${site.url}/dados`, creator: { "@type": "Organization", name: site.name, url: site.url }, license: "https://creativecommons.org/licenses/by/4.0/", temporalCoverage: new Date().toISOString().slice(0, 7), isAccessibleForFree: true, distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${site.url}/dados.csv` }] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › Dados</p>
        <h1>Índice de preço de pneus · {r.month}</h1>
        <p className="lead">{r.items.toLocaleString("pt-BR")} anúncios, {r.sizes} medidas, {r.brands} marcas, preço coletado todo dia. Números livres para citar e republicar com link para esta página (CC BY 4.0).</p>
      </div></section>
      <main><div className="inner">
        <section className="dados-cards">
          {prem && mid ? <div className="stat"><b>{prem.vsEntry.toFixed(2).replace(".", ",")}×</b><span>uma marca premium custa isso em relação a uma de entrada, na mesma medida (intermediária: {mid.vsEntry.toFixed(2).replace(".", ",")}×)</span></div> : null}
          {r.cheapestSizes[0] ? <div className="stat"><Price v={r.cheapestSizes[0].price} size="md" /><span>mediana da medida mais barata ({r.cheapestSizes[0].size})</span></div> : null}
          {r.priciestSizes[0] ? <div className="stat"><Price v={r.priciestSizes[0].price} size="md" /><span>mediana da medida mais cara ({r.priciestSizes[0].size})</span></div> : null}
          {r.biggestDrops[0] ? <div className="stat"><b className="good">{pct(r.biggestDrops[0].delta)}</b><span>maior queda do mês: {r.biggestDrops[0].size}</span></div> : null}
        </section>

        <section>
          <div className="sec-head"><h2>Preço por pneu, por medida</h2><span className="hint">mediana do menor preço diário · variação vs. mês anterior</span></div>
          <div className="tablewrap"><table><thead><tr><th>Medida</th><th>Mediana (30 d)</th><th>Mês anterior</th><th>Variação</th><th></th></tr></thead>
            <tbody>{r.bySize.map((x) => <tr key={x.size}><td className="m">{x.size}</td><td><Price v={x.now} size="sm" /></td><td>{x.before ? <Price v={x.before} size="sm" /> : <span className="muted">—</span>}</td><td className={x.delta == null ? "muted" : x.delta < 0 ? "good" : x.delta > 0 ? "bad" : ""}>{x.delta == null ? "sem histórico" : pct(x.delta)}</td><td><Link href={`/pneu/${x.size.toLowerCase().replace(/[/ ]+/g, "-")}`}>ofertas</Link></td></tr>)}</tbody></table></div>
        </section>

        <section className="two">
          <div>
            <h2>Marcas: índice vs. mercado</h2>
            <p className="muted">1,00 = preço mediano da medida. Abaixo de 1 é mais barato que o mercado. Só marcas com 8+ anúncios.</p>
            <ul className="plain dados-brands">{r.brandIdx.map((b) => <li key={b.brand}><Link href={`/marca/${b.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{cap(b.brand)}</Link><span className={b.idx < 0.97 ? "good" : b.idx > 1.03 ? "bad" : ""}>{b.idx.toFixed(2).replace(".", ",")}</span><small>{b.n} anúncios</small></li>)}</ul>
          </div>
          <div className="how">
            <h2>Como é calculado</h2>
            <dl>
              <dt>Preço por pneu</dt><dd>Preço do anúncio ÷ quantidade (kit de 4, de 2 ou unidade). Remold fora. Só anúncios ativos nos últimos 7 dias.</dd>
              <dt>Mediana por medida</dt><dd>Mediana do menor preço de cada dia nos últimos 30 dias; "mês anterior" é a mesma conta nos 30 dias antes.</dd>
              <dt>Índice de marca</dt><dd>Para cada anúncio, preço ÷ mediana da medida; o índice da marca é a mediana desses valores.</dd>
              <dt>Fonte</dt><dd>Mercado Livre e lojas parceiras via programas de afiliados; coleta automática diária às 6h.</dd>
            </dl>
            <p className="fine">Para citar: "Pneu pro Meu Carro, Índice de preço de pneus, {r.month}" com link para {site.url}/dados. Planilha: <a href="/dados.csv">dados.csv</a> (CC BY 4.0). Gráficos: <Link href="/precos">painel de preços</Link>. Imprensa: use o formulário em <Link href="/sobre">Sobre</Link>.</p>
          </div>
        </section>
      </div></main>
    </>
  );
}
