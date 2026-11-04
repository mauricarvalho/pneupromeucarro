"use client";
import { useState } from "react";

type Cand = { url: string; source: string; label: string };

/** Linha de marca no admin: logo atual, upload manual (normalizado) e curadoria: busca candidatos, mostra a prévia
 *  já normalizada (600×240, fundo transparente) e grava só o que você escolher. */
export default function LogoUpload({ slug, label, thumb, hasLogo, items, sizes }: { slug: string; label: string; thumb: string | null; hasLogo: boolean; items: number; sizes: number }) {
  const [has, setHas] = useState(hasLogo);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cands, setCands] = useState<Cand[] | null>(null);
  const [busy, setBusy] = useState("");
  const [raw, setRaw] = useState(false);

  async function upload(file: File) {
    const fd = new FormData(); fd.set("slug", slug); fd.set("file", file);
    const r = await fetch("/api/admin/logo", { method: "POST", body: fd });
    setMsg(r.ok ? "Salvo (normalizado 600×240)." : await r.text());
    if (r.ok) { setHas(true); setV((x) => x + 1); }
  }
  async function remove() {
    const r = await fetch(`/api/admin/logo?slug=${slug}`, { method: "DELETE" });
    if (r.ok) { setHas(false); setMsg("Removido."); }
  }
  async function search() {
    setOpen(true); setCands(null); setBusy("search");
    const r = await fetch("/api/admin/logo/candidates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, q }) });
    const j = await r.json().catch(() => ({ candidates: [] }));
    setCands(j.candidates || []); setBusy("");
  }
  async function pick(url: string) {
    setBusy(url);
    const r = await fetch("/api/admin/logo/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, url }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) { setHas(true); setV((x) => x + 1); setMsg(`Salvo (${j.size} dentro de 600×240, ${Math.round(j.bytes / 1024)} KB).`); setOpen(false); }
    else setMsg(j.error || `erro ${r.status}`);
    setBusy("");
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div className="brow">
        <span />
        {has ? <img src={`/logos/${slug}?v=${v}`} alt={label} width={56} height={56} style={{ objectFit: "contain" }} /> : thumb ? <img src={thumb} alt="" width={56} height={56} /> : <span className="noimg" />}
        <span className="what"><span className="brand">{label}</span><span className="title">{items} anúncios, {sizes} medidas. /marca/{slug}</span><span className="meta">{msg}</span></span>
        <span className="price" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button type="button" className="go small" onClick={() => (open ? setOpen(false) : search())} disabled={busy === "search"}>{busy === "search" ? "buscando…" : open ? "Fechar" : "Buscar logo"}</button>
          <label className="lnk" style={{ cursor: "pointer" }}>{has ? "subir arquivo" : "subir arquivo"}<input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
          {has ? <button type="button" className="lnk" onClick={remove}>remover</button> : null}
        </span>
      </div>

      {open ? (
        <div className="adm-sec" style={{ marginLeft: 8 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${label} logo`} style={{ flex: 1, minWidth: 200 }} onKeyDown={(e) => e.key === "Enter" && search()} />
            <button type="button" className="go small" onClick={search} disabled={busy === "search"}>Buscar de novo</button>
            <label className="muted" style={{ fontSize: 13 }}><input type="checkbox" checked={raw} onChange={(e) => setRaw(e.target.checked)} /> ver original (sem normalizar)</label>
          </div>
          <p className="muted" style={{ margin: 0 }}>A prévia já mostra como fica no site: bordas recortadas, encaixado em 600×240 com respiro, fundo transparente, PNG. Clique em <b>Usar</b> no melhor. Prefira SVG do Commons (vetor) a ícones do Clearbit.</p>
          {cands === null ? <p className="muted">procurando…</p> : !cands.length ? <p className="muted">nada encontrado; tente outro termo (ex.: "{label} tyres logo") ou suba o arquivo.</p> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
              {cands.map((c) => (
                <figure key={c.url} style={{ margin: 0, border: "1px solid var(--line)", borderRadius: 10, padding: 8, display: "grid", gap: 6, background: "var(--panel)" }}>
                  <div style={{ background: "repeating-conic-gradient(#e6e6e2 0 25%, transparent 0 50%) 0 0/16px 16px", borderRadius: 6, display: "grid", placeItems: "center", minHeight: 90 }}>
                    <img src={`/api/admin/logo/preview?u=${encodeURIComponent(c.url)}${raw ? "&raw=1" : ""}`} alt="" style={{ maxWidth: "100%", maxHeight: 88, objectFit: "contain" }} onError={(e) => { (e.currentTarget.parentElement as HTMLElement).innerHTML = '<span class="muted" style="font-size:12px">não carregou</span>'; }} />
                  </div>
                  <figcaption className="muted" style={{ fontSize: 11, wordBreak: "break-all" }}>{c.source}<br />{c.label}</figcaption>
                  <button type="button" className="go small" disabled={!!busy} onClick={() => pick(c.url)}>{busy === c.url ? "salvando…" : "Usar"}</button>
                </figure>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
