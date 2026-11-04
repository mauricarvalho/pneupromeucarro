"use client";
import { useState } from "react";
import type { ReportRow } from "@/lib/db";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const REASON: Record<string, string> = { preco: "preço diferente na loja", quantidade: "kit/unidade errado", fora: "fora do ar / sem estoque", medida: "medida errada", outro: "outro" };

/** Reportes de visitantes: mesma grade das anomalias, com as mesmas correções + "resolver". */
export default function Reports({ rows }: { rows: ReportRow[] }) {
  const [list, setList] = useState(rows); const [busy, setBusy] = useState("");
  async function fix(r: ReportRow, body: Record<string, unknown>) {
    setBusy(r.item_id);
    await fetch("/api/admin/override", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: r.item_id, size: r.size, ...body }) });
    await resolve(r);
  }
  async function resolve(r: ReportRow) {
    setBusy(r.item_id);
    const res = await fetch("/api/admin/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: r.item_id }) });
    if (res.ok) setList((l) => l.filter((x) => x.item_id !== r.item_id));
    setBusy("");
  }
  return (
    <section className="adm-sec">
      <h2>Reportes de visitantes {list.length ? <em className="tag bad">{list.length}</em> : null}</h2>
      <p className="muted" style={{ margin: 0 }}>Enviados pelo "algo errado?" nos anúncios. Corrigir já marca como resolvido; "está certo" só resolve.</p>
      {!list.length ? <p className="muted">Nenhum reporte aberto.</p> : (
        <div className="anom">
          <div className="anom-head"><span /><span>Anúncio</span><span>Por pneu</span><span>Reporte</span><span>Corrigir</span><span /></div>
          {list.map((r) => {
            const qty = r.qty_override || r.quantity || 1; const unit = r.price ? r.price / qty : 0;
            return (
              <div className="anom-row" key={r.item_id} style={{ opacity: busy === r.item_id ? 0.5 : 1 }}>
                {r.thumbnail ? <img src={r.thumbnail} alt="" /> : <span className="noimg" />}
                <div className="anom-what"><a href={r.url || r.permalink || "#"} target="_blank" rel="noopener">{r.title || r.item_id}</a><small>{r.size}{r.brand ? ` · ${r.brand}` : ""}{r.seller ? ` · ${r.seller}` : ""}{r.price ? ` · ${brl(r.price)} no anúncio` : ""}{r.hidden ? " · fora do site" : ""}</small></div>
                <div className="anom-price"><b>{unit ? brl(unit) : "—"}</b><small>lido como {qty === 1 ? "unidade" : `kit de ${qty}`}</small></div>
                <div className="anom-diag"><small><b>{REASON[r.reason] || r.reason}</b>{r.n > 1 ? ` · ${r.n} reportes` : ""}</small>{r.note ? <small>"{r.note}"</small> : null}<small className="muted">{new Date(r.created_at).toLocaleString("pt-BR")}</small></div>
                <div className="anom-act" style={{ gap: 6 }}>
                  {[1, 2, 4].filter((n) => n !== qty).map((n) => <button key={n} type="button" className="go small" onClick={() => fix(r, { quantity: n, reviewed: true })}>é {n === 1 ? "unidade" : `kit de ${n}`}</button>)}
                  {!r.hidden ? <button type="button" className="go small dark" onClick={() => fix(r, { hidden: true })}>tirar do site</button> : null}
                </div>
                <div className="anom-more" style={{ display: "grid", gap: 4 }}><button type="button" className="lnk" onClick={() => resolve(r)}>está certo</button></div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
