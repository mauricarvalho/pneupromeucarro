import { clickStats } from "@/lib/db";
export const dynamic = "force-dynamic";
const dt = (s: string) => new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Cliques em "Ver na loja": registro próprio (não depende do GA). Loja de destino, anúncio, página de origem, cidade, aparelho. */
export default async function Cliques({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { dias } = await searchParams;
  const days = [7, 30, 90].includes(Number(dias)) ? Number(dias) : 30;
  const c = await clickStats(days);
  // Série completa do período (dias sem clique entram com 0): uma barra por dia, nunca uma barra só ocupando o quadro inteiro.
  const have = new Map(c.byDay.map((d) => [d.d, d.n]));
  // Série do período, mas começando no primeiro dia com clique (mínimo 7 dias): com 3 dias de dados, 30 barras vazias só
  // espremem as cheias. Valores em cima das barras só quando cabem (≤ 14 barras); senão o resumo em texto embaixo.
  const full = Array.from({ length: days }, (_, i) => { const d = new Date(Date.now() - (days - 1 - i) * 864e5).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }); return { d, n: have.get(d) || 0 }; });
  const firstIdx = full.findIndex((x) => x.n > 0);
  const series = firstIdx < 0 ? full.slice(-7) : full.slice(Math.min(firstIdx, full.length - 7));
  const max = Math.max(1, ...series.map((d) => d.n));
  const showVals = series.length <= 14;
  const labelEvery = series.length > 14 ? 7 : 1;
  const withData = series.filter((x) => x.n > 0);
  const Bars = ({ title, rows, mono }: { title: string; rows: { k: string; n: number }[]; mono?: boolean }) => {
    const top = Math.max(1, ...rows.map((r) => r.n));
    return (
      <section className="adm-sec"><h2>{title}</h2>
        {rows.length ? <ol className="cbars">{rows.map((r) => <li key={r.k}><span className={mono ? "k mono" : "k"} title={r.k}>{r.k}</span><span className="bar"><i style={{ width: `${(r.n / top) * 100}%` }} /></span><b>{r.n}</b></li>)}</ol> : <p className="muted">sem cliques no período</p>}
      </section>
    );
  };
  return (
    <>
      <h1>Cliques nas ofertas</h1>
      <p className="muted">Cada clique em "Ver na loja" registra loja de destino, anúncio, página de origem, cidade (geolocalização da Vercel) e aparelho. Sem cookie; IP guardado só como hash diário; seus cliques (opt-out do admin) não entram. Retenção: 180 dias.</p>
      <div className="adm-cards">
        <div><b>{c.today}</b><span>hoje</span></div>
        <div><b>{c.d7}</b><span>últimos 7 dias</span></div>
        <div><b>{c.d30}</b><span>últimos 30 dias</span></div>
        <div><b>{c.total}</b><span>desde o início</span></div>
      </div>
      <div className="filters" style={{ position: "static", border: 0, padding: 0, marginBottom: 12 }}><span className="muted">Período dos quadros:</span>{[7, 30, 90].map((d) => <a key={d} className="chip" aria-current={d === days ? "page" : undefined} href={`/admin/cliques?dias=${d}`} style={d === days ? {} : { background: "var(--panel)", color: "var(--fg)" }}>{d} dias</a>)}</div>
      <section className="adm-sec"><h2>Por dia</h2>
        <div className="cday">{series.map((d, i) => <span key={d.d} title={`${d.d.slice(8)}/${d.d.slice(5, 7)}: ${d.n}`}><b>{showVals && d.n ? d.n : ""}</b><i style={{ height: `${d.n ? Math.max(3, (d.n / max) * 100) : 0}%` }} /><small>{(series.length - 1 - i) % labelEvery === 0 ? `${d.d.slice(8)}/${d.d.slice(5, 7)}` : ""}</small></span>)}</div>
        {!c.byDay.length ? <p className="muted">sem cliques no período</p> : !showVals ? <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>{withData.slice(-10).map((x) => `${x.d.slice(8)}/${x.d.slice(5, 7)}: ${x.n}`).join(" · ")}</p> : null}
      </section>
      <div className="adm-grid2">
        <Bars title="Loja de destino" rows={c.byStore} />
        <Bars title="Cidade" rows={c.byCity} />
        <Bars title="Página de origem" rows={c.byPage} mono />
        <Bars title="Medida" rows={c.bySize} />
        <Bars title="Anúncio clicado" rows={c.byTitle} />
        <Bars title="Aparelho" rows={c.byDevice} />
      </div>
      <section className="adm-sec"><h2>Últimos 100 cliques</h2>
        {c.recent.length ? (
          <div className="tablewrap"><table className="adm-table">
            <thead><tr><th>Quando</th><th>Cidade</th><th>Loja</th><th>Anúncio</th><th>Página</th><th>Aparelho</th></tr></thead>
            <tbody>{c.recent.map((r) => <tr key={r.id}><td>{dt(r.created_at)}</td><td>{[r.city, r.region].filter(Boolean).join(" – ") || "—"}</td><td>{r.store || "—"}</td><td title={r.title || ""}>{(r.title || r.item_id || "—").slice(0, 48)}</td><td className="mono">{r.page || "—"}</td><td>{r.device || "—"}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="muted">Nenhum clique registrado ainda.</p>}
      </section>
    </>
  );
}
