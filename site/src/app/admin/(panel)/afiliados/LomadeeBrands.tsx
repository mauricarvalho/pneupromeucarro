"use client";
import { useState } from "react";
type B = { id: string; name: string; site?: string; segment?: string; commission: number | null; approved: boolean; message: string; logo?: string };
/** Lojas do Lomadee e se já estamos aprovados nelas (a API não tem "afiliar-se": isso é feito no painel). */
export default function LomadeeBrands() {
  const [q, setQ] = useState(""); const [rows, setRows] = useState<B[] | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [gen, setGen] = useState("");
  async function genLinks() { setBusy(true); setGen(""); const r = await fetch("/api/admin/lomadee/brands", { method: "POST" }); const j = await r.json(); setBusy(false); if (!r.ok) { setGen(`erro: ${j.error || r.statusText}`); return; } setGen(`${j.added.length} adicionada(s): ${j.added.map((l: string) => l.split("|")[0].trim()).join(", ") || "—"} · ${j.skipped.length} já existiam${j.failed.length ? ` · falhou: ${j.failed.join("; ")}` : ""} · ${j.total} lojas em "Lojas parceiras" (recarregue a página para ver)`); }
  async function load() { setBusy(true); setErr(""); const r = await fetch(`/api/admin/lomadee/brands?q=${encodeURIComponent(q)}`); const j = await r.json(); setBusy(false); if (!r.ok) { setErr(j.error || r.statusText); return; } setRows(j.brands); }
  const pend = rows?.filter((b) => !b.approved) || [], ok = rows?.filter((b) => b.approved) || [];
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="filtrar (ex.: pneu, magazine)" style={{ minWidth: 220 }} /><button type="button" className="go small" onClick={load} disabled={busy}>{busy ? "carregando…" : "Listar lojas do Lomadee"}</button>{rows ? <span className="muted">{ok.length} aprovadas · {pend.length} pendentes</span> : null}<button type="button" className="go small" onClick={genLinks} disabled={busy} title="Gera o link lmdee.link da página de cada loja de pneu aprovada e cadastra em Lojas parceiras">Cadastrar lojas de pneu aprovadas</button></div>
      {gen ? <p className="muted" style={{ margin: 0 }}>{gen}</p> : null}
      {err ? <p style={{ color: "var(--bad)", margin: 0 }}>{err}</p> : null}
      {rows ? (
        <div className="anom">
          <div className="anom-head"><span /><span>Loja</span><span>Comissão</span><span>Estado</span><span>Ação</span><span /></div>
          {[...pend, ...ok].map((b) => (
            <div className="anom-row" key={b.id}>
              {b.logo ? <img src={b.logo} alt="" /> : <span className="noimg" />}
              <div className="anom-what"><b>{b.name}</b><small>{b.segment || ""}{b.site ? ` · ${b.site.replace(/^https?:\/\//, "")}` : ""}<br /><code style={{ fontSize: 11 }}>{b.id}</code></small></div>
              <div className="anom-price"><b>{b.commission != null ? `${b.commission}%` : "—"}</b></div>
              <div className="anom-diag"><small>{b.approved ? <em className="tag" style={{ color: "var(--good)" }}>aprovada</em> : <em className="tag bad">pendente</em>}{b.message ? <><br />{b.message}</> : null}</small></div>
              <div className="anom-act">{!b.approved ? <a className="go small" href="https://www.lomadee.com/" target="_blank" rel="noopener">Afiliar no painel ↗</a> : null}</div>
              <div className="anom-more" />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
