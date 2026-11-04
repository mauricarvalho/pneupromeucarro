"use client";
import { useState } from "react";

type B = { slug: string; label: string; video: number; link: number };
type Item = { kind: "video" | "link"; ref: string; title: string; source: string; thumb: string | null; hidden: boolean };

/** Busca e curadoria de vídeos (YouTube) e reviews (Google) por marca. */
export default function MediaCurator({ brands }: { brands: B[] }) {
  const [rows, setRows] = useState(brands);
  const [open, setOpen] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const api = (body: Record<string, unknown>) => fetch("/api/admin/media", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  async function fetchOne(b: B) {
    setBusy(b.slug);
    const r = await api({ action: "fetch", slug: b.slug, label: b.label });
    setRows((l) => l.map((x) => x.slug === b.slug ? { ...x, video: Math.max(x.video, r.videos || 0), link: Math.max(x.link, r.links || 0) } : x));
    setLog((l) => [`${b.label}: ${r.videos} vídeos, ${r.links} reviews${r.errors?.length ? " · " + r.errors.join("; ") : ""}`, ...l].slice(0, 12));
    setBusy(""); if (open === b.slug) show(b.slug);
  }
  async function fetchAll() { for (const b of rows.filter((x) => !x.video && !x.link)) await fetchOne(b); }
  async function show(slug: string) { setOpen(slug); const r = await api({ action: "list", slug }); setItems(r.items || []); }
  async function toggle(slug: string, it: Item) { await api({ action: it.hidden ? "show" : "hide", slug, kind: it.kind, ref: it.ref }); setItems((l) => l.map((x) => x.ref === it.ref ? { ...x, hidden: !x.hidden } : x)); }
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <p className="muted" style={{ margin: 0 }}>Para cada marca, busca até 8 vídeos no YouTube ("pneu X é bom review") e até 8 páginas de review fora das lojas. Entram na página da marca na seção "Pneu X é bom?", com FAQ e VideoObject para o Google. Precisa da chave de API do Google (aba Fontes de busca) com <b>YouTube Data API v3</b> e <b>Custom Search API</b> ativadas no projeto. Esconda o que não for review de pneu.</p>
      <div><button className="go small" type="button" disabled={!!busy} onClick={fetchAll}>Buscar para as {rows.filter((x) => !x.video && !x.link).length} marcas sem mídia</button> <span className="muted" style={{ fontSize: 13 }}>{busy ? `buscando ${busy}…` : ""}</span></div>
      {log.length ? <pre style={{ fontSize: 12, margin: 0, maxHeight: 160, overflow: "auto" }}>{log.join("\n")}</pre> : null}
      <div className="media-list">
        {rows.map((b) => (
          <div key={b.slug} className="media-brand">
            <div className="media-head">
              <b>{b.label}</b>
              <span className="muted">{b.video} vídeos · {b.link} reviews</span>
              <button type="button" className="lnk" onClick={() => open === b.slug ? setOpen(null) : show(b.slug)}>{open === b.slug ? "fechar" : "ver"}</button>
              <button type="button" className="go small" disabled={!!busy} onClick={() => fetchOne(b)}>{busy === b.slug ? "…" : "Buscar"}</button>
            </div>
            {open === b.slug ? (
              <div className="media-items">
                {items.length ? (["video", "link"] as const).map((k) => items.some((i) => i.kind === k) ? (
                  <div key={k}>
                    <h4>{k === "video" ? "Vídeos" : "Reviews em sites"}</h4>
                    {items.filter((i) => i.kind === k).map((it) => (
                      <div key={it.ref} className={`media-row${it.hidden ? " off" : ""}`}>
                        {it.thumb ? <img src={it.thumb} alt="" /> : <span className="media-site">{it.source.slice(0, 2).toUpperCase()}</span>}
                        <span className="media-txt"><a href={it.kind === "video" ? `https://www.youtube.com/watch?v=${it.ref}` : it.ref} target="_blank" rel="noopener">{it.title}</a><small>{it.source}</small></span>
                        <button type="button" className="lnk" onClick={() => toggle(b.slug, it)}>{it.hidden ? "mostrar" : "esconder"}</button>
                      </div>
                    ))}
                  </div>
                ) : null) : <p className="muted">nada ainda; clique em Buscar</p>}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
