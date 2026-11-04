"use client";
import { useState } from "react";

type Row = { item_id: string; size: string; title: string; brand: string | null; price: number; quantity: number; unit: number; med: number; kind: string; thumb: string | null; url: string };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const KIND: Record<string, string> = { preco_baixo: "muito abaixo da mediana", preco_alto: "muito acima da mediana", kit_duvidoso: "quantidade × título" };

/** Lista de anomalias: uma linha por anúncio, com o diagnóstico em uma frase e ações de um clique. */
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
  return (
    <div className="anom">
      <div className="anom-head"><span /><span>Anúncio</span><span>Preço</span><span>Diagnóstico</span><span>Ação</span></div>
      {list.map((r) => {
        const sug = r.kind === "preco_alto" && r.quantity === 1 ? 4 : r.kind === "preco_baixo" && r.quantity > 1 ? 1 : null;
        const ratio = r.unit / r.med;
        return (
          <div className="anom-row" key={r.item_id} style={{ opacity: busy === r.item_id ? 0.5 : 1 }}>
            {r.thumb ? <img src={r.thumb} alt="" /> : <span className="noimg" />}
            <div className="anom-what">
              <a href={r.url} target="_blank" rel="noopener" title={r.title}>{r.title}</a>
              <small>{r.size}{r.brand ? ` · ${r.brand.charAt(0) + r.brand.slice(1).toLowerCase()}` : ""} · lido como {r.quantity === 1 ? "unidade" : `kit de ${r.quantity}`}</small>
            </div>
            <div className="anom-price"><b>{brl(r.unit)}</b><small>por pneu{r.quantity > 1 ? ` (${brl(r.price)} ÷ ${r.quantity})` : ""}</small></div>
            <div className="anom-diag">
              <span className={`pill ${r.kind === "kit_duvidoso" ? "" : "no"}`}>{KIND[r.kind]}</span>
              <small>{ratio >= 1 ? `${ratio.toFixed(1)}× a mediana` : `${(1 / ratio).toFixed(1)}× abaixo da mediana`} ({brl(r.med)}){sug ? ` → provável ${sug === 1 ? "unidade" : "kit de 4"}` : ""}</small>
            </div>
            <div className="anom-act">
              {sug ? <button type="button" className="go small" disabled={!!busy} onClick={() => act(r, { quantity: sug, reviewed: true })}>{sug === 1 ? "É unidade" : "É kit de 4"}</button> : null}
              <select disabled={!!busy} defaultValue="" onChange={(e) => { const val = e.target.value; e.target.value = ""; if (val === "1" || val === "2" || val === "4") act(r, { quantity: +val, reviewed: true }); else if (val === "remold") act(r, { remold: true, reviewed: true }); else if (val === "hide") act(r, { hidden: true }); else if (val === "ok") act(r, { reviewed: true }); }}>
                <option value="" disabled>outra ação…</option>
                <option value="1">é 1 pneu</option><option value="2">é kit de 2</option><option value="4">é kit de 4</option>
                <option value="remold">é remold</option><option value="hide">esconder do site</option><option value="ok">está certo (ok)</option>
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
}
