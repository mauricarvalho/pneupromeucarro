import { recentTitles } from "@/lib/db";
import { canonicalModel } from "@/lib/models";
import { isNotNewTire } from "@/lib/brandDict";
export const dynamic = "force-dynamic";

/** Auditoria do dicionário de modelos: o que ficou "a confirmar" (nome adivinhado pelo título) e com que frequência. */
export default async function Modelos() {
  const rows = (await recentTitles(30)).filter((r) => !isNotNewTire(r.title));
  const byBrand = new Map<string, { total: number; unknown: number; groups: Map<string, { n: number; titles: string[] }> }>();
  for (const r of rows) {
    const m = canonicalModel(r.brand, r.title, r.size);
    const b = byBrand.get(m.brand || "?") || { total: 0, unknown: 0, groups: new Map() };
    b.total++;
    if (!m.known) { b.unknown++; const e = b.groups.get(m.model) || { n: 0, titles: [] }; e.n++; if (e.titles.length < 3) e.titles.push(r.title); b.groups.set(m.model, e); }
    byBrand.set(m.brand || "?", b);
  }
  const brands = [...byBrand.entries()].filter(([, b]) => b.unknown).sort((a, b) => b[1].unknown - a[1].unknown);
  const unknown = brands.reduce((a, [, b]) => a + b.unknown, 0);
  return (
    <>
      <h1>Modelos a confirmar</h1>
      <p className="muted">Anúncios dos últimos 30 dias cujo modelo o dicionário não reconheceu: o nome mostrado é um chute tirado do título. No site público essa marcação não aparece; aqui ela diz onde o dicionário precisa de linhas novas. <a href="/api/admin/model-audit" target="_blank" rel="noopener">Baixar JSON</a> para me mandar (se vier cortado, use <code>?after=MARCA</code> para continuar a partir de uma marca). Anúncios de remold/câmara são apagados em Atualizar dados → Unificar marcas.</p>
      <div className="adm-cards">
        <div><b>{rows.length}</b><span>anúncios analisados</span></div>
        <div><b>{unknown}</b><span>com modelo adivinhado ({rows.length ? Math.round((unknown / rows.length) * 100) : 0}%)</span></div>
        <div><b>{brands.length}</b><span>marcas afetadas</span></div>
      </div>
      {brands.map(([brand, b]) => (
        <section key={brand} className="adm-sec">
          <h2>{brand} <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>{b.unknown} de {b.total} anúncios</span></h2>
          <div className="tablewrap"><table className="adm-table"><thead><tr><th>Nome adivinhado</th><th>Anúncios</th><th>Exemplos de título</th></tr></thead><tbody>
            {[...b.groups.entries()].sort((x, y) => y[1].n - x[1].n).map(([model, e]) => <tr key={model}><td><b>{model}</b></td><td>{e.n}</td><td className="muted" style={{ fontSize: 12 }}>{e.titles.map((t) => <div key={t}>{t}</div>)}</td></tr>)}
          </tbody></table></div>
        </section>
      ))}
      {!brands.length ? <p className="muted">Tudo reconhecido.</p> : null}
    </>
  );
}
