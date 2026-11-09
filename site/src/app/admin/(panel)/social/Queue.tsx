"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useJobs } from "../Jobs";
import type { Built } from "@/lib/social";

const LABEL: Record<string, string> = { draft: "rascunho", posted: "postado", skipped: "pulado" };
const dt = (s: string) => new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function Copy({ text, children }: { text: string; children: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="go small" disabled={!text} onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? "Copiado ✓" : children}</button>;
}

export default function Queue({ posts }: { posts: Built[] }) {
  const [st, setSt] = useState<Record<number, string>>(Object.fromEntries(posts.map((p) => [p.id, p.status])));
  const [filter, setFilter] = useState("draft");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { run } = useJobs();
  async function mark(id: number, status: string) { setSt((s) => ({ ...s, [id]: status })); await fetch("/api/admin/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status }) }); }
  async function gen() {
    setBusy(true);
    await run("Gerar rascunho de post", [{ label: "Escolhendo o próximo assunto", url: "/api/cron/social", method: "GET", summarize: (j) => { const c = j.created as { kind: string; ref: string } | null; return c ? `criado: ${c.kind === "preco" ? "preço " + c.ref : "dica " + c.ref}` : String(j.note || "nada novo"); } }]);
    setBusy(false); router.refresh();
  }
  const shown = posts.filter((p) => filter === "all" || st[p.id] === filter);
  return (
    <section className="adm-sec">
      <div className="h1row" style={{ marginBottom: 10 }}>
        <div className="filters" style={{ position: "static", border: 0, padding: 0, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {(["draft", "posted", "skipped", "all"] as const).map((f) => <button key={f} type="button" className="chip" aria-current={filter === f ? "page" : undefined} onClick={() => setFilter(f)} style={filter === f ? {} : { background: "var(--panel)", color: "var(--fg)" }}>{f === "all" ? "todos" : LABEL[f]}</button>)}
        </div>
        <button type="button" className="go dark small" onClick={gen} disabled={busy} aria-busy={busy}>{busy ? "gerando…" : "Gerar rascunho agora"}</button>
      </div>
      {!shown.length ? <p className="muted">Nada aqui. Use &quot;Gerar rascunho agora&quot;.</p> : null}
      {shown.map((p) => (
        <article key={p.id} className="spost">
          <div className="spost-img">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.square} alt={p.title} loading="lazy" width={200} height={200} />
            <div className="spost-dl">
              <a className="go small" href={p.square} download={`post-${p.id}-quadrado.png`}>Baixar quadrada</a>
              <a className="go small" href={p.story} download={`post-${p.id}-story.png`}>Baixar story</a>
            </div>
          </div>
          <div className="spost-body">
            <header><b>{p.title}</b><span className="muted">{p.kind === "preco" ? "preço do dia" : "dica"} · {dt(p.created_at)} · <span className={`pill ${st[p.id] === "posted" ? "ok" : st[p.id] === "skipped" ? "" : "no"}`}>{LABEL[st[p.id]]}</span></span></header>
            {p.missing ? <p className="muted">Essa medida não tem oferta ativa agora. Pule este rascunho.</p> : (
              <>
                <label>X <span className={p.x.length > 280 ? "pill no" : "muted"}>{p.x.length}/280</span></label>
                <textarea readOnly rows={3} value={p.x} onFocus={(e) => e.currentTarget.select()} />
                <label>Instagram (legenda)</label>
                <textarea readOnly rows={8} value={p.ig} onFocus={(e) => e.currentTarget.select()} />
              </>
            )}
            <div className="cpost-actions">
              <Copy text={p.x}>Copiar X</Copy>
              <Copy text={p.xWithLink}>Copiar X com link</Copy>
              <Copy text={p.ig}>Copiar Instagram</Copy>
              <button type="button" className="go dark small" onClick={() => mark(p.id, "posted")}>Postei</button>
              <button type="button" className="go dark small" onClick={() => mark(p.id, "skipped")}>Pular</button>
              {st[p.id] !== "draft" ? <button type="button" className="go dark small" onClick={() => mark(p.id, "draft")}>Voltar a rascunho</button> : null}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
