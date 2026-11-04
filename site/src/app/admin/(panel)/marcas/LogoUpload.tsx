"use client";
import { useState } from "react";
import { normalizeLogoBlob } from "@/lib/logoCanvas";

type Cand = { url: string; source: string; label: string; direct?: boolean };

/** Linha de marca no admin: logo atual, upload manual (normalizado) e curadoria: busca candidatos, mostra a prévia
 *  já normalizada (600×240, fundo transparente) e grava só o que você escolher. */
export default function LogoUpload({ slug, label, thumb, hasLogo, items, sizes, hidden = false, known = true, onToggleHide }: { slug: string; label: string; thumb: string | null; hasLogo: boolean; items: number; sizes: number; hidden?: boolean; known?: boolean; onToggleHide?: () => void }) {
  const [has, setHas] = useState(hasLogo);
  const [v, setV] = useState(() => Date.now());
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [domain, setDomain] = useState("");
  const [direct, setDirect] = useState("");
  const [urlOpen, setUrlOpen] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [cands, setCands] = useState<Cand[] | null>(null);
  const [busy, setBusy] = useState("");

  async function send(blob: Blob, label: string) {
    const fd = new FormData(); fd.set("slug", slug); fd.set("file", new File([blob], `${slug}.png`, { type: "image/png" }));
    const r = await fetch("/api/admin/logo?raw=1", { method: "POST", body: fd });
    setMsg(r.ok ? `Salvo (${label}, 600×240 PNG, ${Math.round(blob.size / 1024)} KB).` : await r.text());
    if (r.ok) { setHas(true); setV(Date.now()); }
    return r.ok;
  }
  async function upload(file: File) {
    try { await send(await normalizeLogoBlob(file), "arquivo"); } catch (e) { setMsg(String((e as Error).message)); }
  }
  async function remove() {
    const r = await fetch(`/api/admin/logo?slug=${slug}`, { method: "DELETE" });
    if (r.ok) { setHas(false); setMsg("Removido."); }
  }
  async function search() {
    setOpen(true); setCands(null); setBusy("search");
    const r = await fetch("/api/admin/logo/candidates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, q, domain, label }) });
    const j = await r.json().catch(() => ({ candidates: [] }));
    setCands(j.candidates || []); setBusy("");
  }
  async function pick(url: string, isDirect = false) {
    setBusy(url);
    try {
      const r = await fetch(`/api/admin/logo/preview?u=${encodeURIComponent(url)}${isDirect ? "&direct=1" : ""}`);
      if (!r.ok) throw new Error(`download: ${await r.text()}`);
      const ok = await send(await normalizeLogoBlob(await r.blob()), "escolhido");
      if (ok) setOpen(false);
    } catch (e) { setMsg(String((e as Error).message)); }
    setBusy("");
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div className="brow brow-admin">
        {has ? <img src={`/logos/${slug}?v=${v}`} alt={label} width={56} height={56} style={{ objectFit: "contain" }} /> : thumb ? <img src={thumb} alt="" width={56} height={56} /> : <span className="noimg" />}
        <span className="what"><span className="brand">{label}{known ? null : <em className="tag">pouco conhecida</em>}{hidden ? <em className="tag bad">oculta</em> : null}</span><span className="title">{items} anúncios · {sizes} medidas · <a className="inline" href={`/marca/${slug}`} target="_blank" rel="noopener">ver página ↗</a>{msg ? <> · <span className="msg">{msg}</span></> : null}</span></span>
        <span className="price" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button type="button" className="go small" onClick={() => (open ? setOpen(false) : search())} disabled={busy === "search"}>{busy === "search" ? "buscando…" : open ? "Fechar" : "Buscar logo"}</button>
          <button type="button" className="lnk" onClick={() => setUrlOpen((x) => !x)}>por URL</button>
          <a className="lnk" href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${label} pneus logo png`)}`} target="_blank" rel="noopener" title="Abre o Google Imagens; copie o endereço da imagem e cole em 'por URL'">Google ↗</a>
          <label className="lnk" style={{ cursor: "pointer" }}>subir arquivo<input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
          {has ? <button type="button" className="lnk" onClick={remove}>remover</button> : <span />}
          {onToggleHide ? <label className="adm-switch" title={hidden ? "Marca oculta do site" : "Marca visível no site"}><input type="checkbox" checked={!hidden} onChange={onToggleHide} /><span>{hidden ? "oculta" : "no site"}</span></label> : <span />}
        </span>
      </div>

      {urlOpen ? (
        <div className="url-row">
          <input value={direct} onChange={(e) => setDirect(e.target.value)} placeholder="https://…/logo.png ou .svg (botão direito na imagem → copiar endereço da imagem)" onKeyDown={(e) => e.key === "Enter" && direct && pick(direct, true)} />
          <button type="button" className="go small" disabled={!direct || !!busy} onClick={() => pick(direct, true)}>{busy === direct ? "salvando…" : "Usar esta URL"}</button>
          <button type="button" className="lnk" onClick={() => setUrlOpen(false)}>fechar</button>
        </div>
      ) : null}
      {open ? (
        <div className="adm-sec" style={{ marginLeft: 8 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${label} logo`} style={{ flex: 1, minWidth: 200 }} onKeyDown={(e) => e.key === "Enter" && search()} />
            <button type="button" className="go small" onClick={search} disabled={busy === "search"}>Buscar de novo</button>

          </div>
          <p className="muted" style={{ margin: 0 }}>Só aparecem candidatos que carregaram. Ao clicar em <b>Usar</b>, o navegador recorta as bordas, encaixa em 600×240 e envia como PNG transparente. Prefira vetor (Wikidata/Commons) a ícones.</p>
          {cands && cands.filter((c) => c.url).length && cands.filter((c) => c.url).every((c) => errs[c.url]) ? <p className="muted">Nenhuma das fontes automáticas tem este logo. Cole a URL de uma imagem do site oficial acima, ou suba um arquivo.</p> : null}
          {cands === null ? <p className="muted">procurando…</p> : <>{cands.filter((c) => !c.url).map((c) => <p key={c.label} style={{ color: "var(--bad)", margin: 0 }}>{c.source}: {c.label}</p>)}</> && !cands.filter((c) => c.url).length ? <p className="muted">nada encontrado; tente outro termo (ex.: "{label} tyres logo") ou suba o arquivo.</p> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
              {cands.filter((c) => c.url).map((c) => (
                <figure key={c.url} style={{ margin: 0, border: "1px solid var(--line)", borderRadius: 10, padding: 8, display: "grid", gap: 6, background: "var(--panel)" }}>
                  <div style={{ background: "repeating-conic-gradient(#e6e6e2 0 25%, transparent 0 50%) 0 0/16px 16px", borderRadius: 6, display: "grid", placeItems: "center", minHeight: 90 }}>
                    <img src={`/api/admin/logo/preview?u=${encodeURIComponent(c.url)}${c.direct ? "&direct=1" : ""}`} alt="" style={{ maxWidth: "100%", maxHeight: 88, objectFit: "contain" }} onError={(e) => { const fig = e.currentTarget.closest("figure") as HTMLElement | null; if (fig) fig.style.display = "none"; setErrs((x) => ({ ...x, [c.url]: "x" })); fetch(`/api/admin/logo/preview?u=${encodeURIComponent(c.url)}${c.direct ? "&direct=1" : ""}`).then((r) => (r.ok ? null : r.text().then((t) => setErrs((x) => ({ ...x, [c.url]: `${r.status}: ${t.slice(0, 80)}` }))))).catch(() => {}); }} />
                  </div>
                  <figcaption className="muted" style={{ fontSize: 11, wordBreak: "break-all" }}>{c.source}<br />{c.label}</figcaption>
                  <button type="button" className="go small" disabled={!!busy} onClick={() => pick(c.url, !!c.direct)}>{busy === c.url ? "salvando…" : "Usar"}</button>
                </figure>
              ))}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" className="lnk" onClick={() => setOpen(false)}>fechar</button></div>
        </div>
      ) : null}
    </div>
  );
}
