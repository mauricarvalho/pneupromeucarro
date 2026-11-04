"use client";
import { useState } from "react";

type Row = { item_id: string; size: string; title: string; brand: string | null; price: number; quantity: number; unit: number; thumb: string | null; url: string; kind: "kit4" | "kit2" | "unidade" | "baixo" | "alto"; suggest: number | null; confidence: "alta" | "média"; refLabel: string; detail: string; why: string; ficha: Record<string, string>; similar: { item_id: string; title: string; unit: number; quantity: number; seller: string | null; url: string }[] };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const KIND: Record<Row["kind"], string> = { kit4: "parece kit de 4", kit2: "parece kit de 2", unidade: "parece unidade", baixo: "preço baixo demais", alto: "preço alto demais" };

/** Uma linha por anúncio com colunas fixas; a ação sugerida ocupa sempre o mesmo espaço (vazio quando não há). */
export default function AnomalyList({ rows }: { rows: Row[] }) {
  const [list, setList] = useState(rows);
  const [busy, setBusy] = useState("");
  async function act(r: Row, body: Record<string, unknown>) {
    setBusy(r.item_id);
    const res = await fetch("/api/admin/override", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: r.item_id, size: r.size, ...body }) });
    if (res.ok) setList((l) => l.filter((x) => x.item_id !== r.item_id));
    setBusy("");
  }
  if (!list.length) return <p className="muted">Nada fora do padrão.</p>;
  const groups: Row["kind"][] = ["kit4", "unidade", "kit2", "baixo", "alto"];
  return (
    <div className="anom">
      <div className="anom-head"><span /><span>Anúncio</span><span>Por pneu</span><span>Comparação</span><span>Ação sugerida</span><span /></div>
      {groups.flatMap((g) => list.filter((r) => r.kind === g)).map((r) => (
        <div className="anom-row" key={r.item_id} style={{ opacity: busy === r.item_id ? 0.5 : 1 }}>
          {r.thumb ? <img src={r.thumb} alt="" /> : <span className="noimg" />}
          <div className="anom-what">
            <a href={r.url} target="_blank" rel="noopener" title={r.title}>{r.title}</a>
            <small>{r.size}{r.brand ? ` · ${r.brand.charAt(0) + r.brand.slice(1).toLowerCase()}` : ""} · {brl(r.price)} no anúncio</small>
            <small style={{ color: "var(--accent-text)" }}>{r.why}</small>
            {Object.keys(r.ficha).length ? <small>ficha: {Object.entries(r.ficha).map(([k, v]) => `${k}: ${v}`).join(" · ")}</small> : null}
            {r.similar.length ? <details className="anom-sim"><summary>{r.similar.length} anúncio(s) parecido(s)</summary><ul>{r.similar.map((x) => <li key={x.item_id}><a href={x.url} target="_blank" rel="noopener">{x.title}</a> — <b>{brl(x.unit)}</b>/pneu{x.quantity > 1 ? ` (kit de ${x.quantity})` : ""}{x.seller ? ` · ${x.seller}` : ""}</li>)}</ul></details> : null}
          </div>
          <div className="anom-price"><b>{brl(r.unit)}</b></div>
          <div className="anom-diag">
            <span className={`pill ${r.kind === "alto" || r.kind === "baixo" ? "" : "no"}`}>{KIND[r.kind]}{r.confidence === "alta" ? "" : " (?)"}</span>
            <small>{r.refLabel}</small>
            <small title={r.detail} style={{ opacity: 0.7 }}>{r.detail}</small>
          </div>
          <div className="anom-act">
            {r.suggest ? <button type="button" className="go small" disabled={!!busy} onClick={() => act(r, { quantity: r.suggest, reviewed: true })}>{r.suggest === 1 ? "É unidade" : `É kit de ${r.suggest}`}</button> : <button type="button" className="go small" disabled={!!busy} style={{ background: "var(--panel)", color: "var(--fg)", border: "1px solid var(--line-strong)" }} onClick={() => act(r, { reviewed: true })}>Está certo</button>}
          </div>
          <div className="anom-more">
            <select disabled={!!busy} defaultValue="" onChange={(e) => { const val = e.target.value; e.target.value = ""; if (val === "1" || val === "2" || val === "4") act(r, { quantity: +val, reviewed: true }); else if (val === "remold") act(r, { remold: true, reviewed: true }); else if (val === "hide") act(r, { hidden: true }); else if (val === "ok") act(r, { reviewed: true }); }}>
              <option value="" disabled>mais…</option>
              <option value="1">é 1 pneu</option><option value="2">é kit de 2</option><option value="4">é kit de 4</option>
              <option value="remold">é remold</option><option value="hide">esconder do site</option><option value="ok">está certo</option>
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}
