"use client";
import { useState } from "react";

type Row = { item_id: string; size: string; title: string; brand: string | null; price: number; quantity: number; unit: number; med: number; kind: string; thumb: string | null; url: string };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const KIND: Record<string, string> = { preco_baixo: "preço/pneu muito baixo", preco_alto: "preço/pneu muito alto", kit_duvidoso: "quantidade × título" };

export default function AnomalyList({ rows }: { rows: Row[] }) {
  const [list, setList] = useState(rows);
  const [busy, setBusy] = useState("");
  async function act(r: Row, body: Record<string, unknown>) {
    setBusy(r.item_id);
    const res = await fetch("/api/admin/override", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: r.item_id, size: r.size, ...body }) });
    if (res.ok) setList((l) => l.filter((x) => x.item_id !== r.item_id));
    setBusy("");
  }
  if (!list.length) return <p className="muted">Nada fora do padrão. 🎉</p>;
  return (
    <div className="olist groups">
      {list.map((r) => {
        const sug = r.kind === "preco_alto" && r.quantity === 1 ? 4 : r.kind === "preco_baixo" && r.quantity > 1 ? 1 : null;
        return (
          <div className="brow" key={r.item_id} style={{ opacity: busy === r.item_id ? 0.5 : 1 }}>
            <span />
            {r.thumb ? <img src={r.thumb} alt="" width={56} height={56} /> : <span className="noimg" />}
            <span className="what">
              <span className="brand">{r.size} · <span className={`pill ${r.kind === "kit_duvidoso" ? "" : "no"}`}>{KIND[r.kind]}</span></span>
              <span className="title"><a href={r.url} target="_blank" rel="noopener">{r.title}</a></span>
              <span className="meta">{brl(r.price)} ÷ {r.quantity} = <b>{brl(r.unit)}/pneu</b> · mediana da medida {brl(r.med)}{sug ? ` · provável: ${sug === 1 ? "é unidade" : "é kit de 4"}` : ""}</span>
            </span>
            <span className="price" style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end", fontSize: 13 }}>
              {[1, 2, 4].map((q) => <button key={q} type="button" className="go small" style={q === sug ? {} : { background: "var(--panel)", color: "var(--fg)", border: "1px solid var(--line-strong)" }} onClick={() => act(r, { quantity: q, reviewed: true })} disabled={!!busy}>{q === 1 ? "é 1" : `é ${q}`}</button>)}
              <button type="button" className="lnk" onClick={() => act(r, { remold: true, reviewed: true })} disabled={!!busy}>remold</button>
              <button type="button" className="lnk" onClick={() => act(r, { hidden: true })} disabled={!!busy}>esconder</button>
              <button type="button" className="lnk" onClick={() => act(r, { reviewed: true })} disabled={!!busy}>ok</button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
