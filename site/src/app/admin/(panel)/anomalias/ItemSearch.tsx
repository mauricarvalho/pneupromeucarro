"use client";
import { useState } from "react";

type Item = { item_id: string; title: string; brand: string | null; seller: string | null; size: string; price: number; quantity: number; unit: number; thumb: string | null; url: string; hidden: boolean; reviewed: boolean; corrected?: boolean };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Curadoria manual: ache qualquer anúncio (modelo, marca, vendedor, medida) e corrija quantidade, esconda ou marque como revisado. */
export default function ItemSearch() {
  const [q, setQ] = useState(""); const [items, setItems] = useState<Item[] | null>(null); const [busy, setBusy] = useState("");
  async function search() { setBusy("q"); const r = await fetch(`/api/admin/items?q=${encodeURIComponent(q)}`); setItems((await r.json()).items || []); setBusy(""); }
  async function act(it: Item, body: Record<string, unknown>, patch: Partial<Item>) {
    setBusy(it.item_id);
    const r = await fetch("/api/admin/override", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: it.item_id, size: it.size, ...body }) });
    if (r.ok) setItems((l) => (l || []).map((x) => x.item_id === it.item_id ? { ...x, ...patch, unit: patch.quantity ? x.price / patch.quantity : x.unit } : x));
    setBusy("");
  }
  return (
    <section className="adm-sec">
      <h2>Buscar anúncio para corrigir</h2>
      <p className="muted" style={{ margin: 0 }}>Para quando um anúncio errado não caiu na lista acima. Ex.: "goodyear eagle sport", "celsopereira", "185/65 R15".</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder="modelo, marca, vendedor, medida ou id" style={{ flex: 1, minWidth: 220 }} /><button type="button" className="go small" onClick={search} disabled={busy === "q" || q.length < 2}>{busy === "q" ? "buscando…" : "Buscar"}</button></div>
      {items && !items.length ? <p className="muted">Nada encontrado nos anúncios ativos (últimos 7 dias).</p> : null}
      {items?.length ? (
        <div className="anom">
          <div className="anom-head"><span /><span>Anúncio</span><span>Por pneu</span><span>Lido como</span><span>Corrigir</span><span /></div>
          {items.map((it) => (
            <div className="anom-row" key={it.item_id} style={{ opacity: busy === it.item_id ? 0.5 : 1 }}>
              {it.thumb ? <img src={it.thumb} alt="" style={it.hidden ? { filter: "grayscale(1)", opacity: .5 } : undefined} /> : <span className="noimg" />}
              <div className="anom-what"><a href={it.url} target="_blank" rel="noopener" title={it.title}>{it.title}</a><small>{it.size}{it.brand ? ` · ${it.brand}` : ""}{it.seller ? ` · ${it.seller}` : ""} · {brl(it.price)} no anúncio</small>
                <small>{it.hidden ? <em className="tag bad">fora do site</em> : <em className="tag" style={{ color: "var(--good)" }}>no site</em>}{it.corrected ? <em className="tag">quantidade corrigida</em> : null}{it.reviewed ? <em className="tag" style={{ color: "var(--muted)" }}>revisado</em> : null}</small></div>
              <div className="anom-price"><b>{brl(it.unit)}</b><small>por pneu</small></div>
              <div className="anom-diag"><small>{it.corrected ? "corrigido para" : "lido como"} <b>{it.quantity === 1 ? "unidade" : `kit de ${it.quantity}`}</b></small></div>
              <div className="anom-act" style={{ gap: 6 }}>
                {it.hidden ? <button type="button" className="go small dark" onClick={() => act(it, { hidden: false }, { hidden: false })}>Voltar para o site</button>
                  : [1, 2, 4].filter((n) => n !== it.quantity).map((n) => <button key={n} type="button" className="go small" onClick={() => act(it, { quantity: n, reviewed: true }, { quantity: n, reviewed: true, corrected: true })}>é {n === 1 ? "unidade" : `kit de ${n}`}</button>)}
              </div>
              <div className="anom-more" style={{ display: "grid", gap: 4 }}>
                {!it.hidden ? <button type="button" className="lnk" onClick={() => act(it, { hidden: true }, { hidden: true })}>tirar do site</button> : null}
                {!it.reviewed && !it.hidden ? <button type="button" className="lnk" onClick={() => act(it, { reviewed: true }, { reviewed: true })}>está certo</button> : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
