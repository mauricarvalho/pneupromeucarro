"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useJobs } from "../Jobs";
type P = { id: number; url: string; source: string; title: string; size: string | null; posted_at: string | null; found_at: string; status: string; reply: string };
const dt = (s: string) => new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const LABEL: Record<string, string> = { new: "novo", replied: "respondido", ignored: "ignorado" };

export default function Posts({ posts }: { posts: P[] }) {
  const [st, setSt] = useState<Record<number, string>>(Object.fromEntries(posts.map((p) => [p.id, p.status])));
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("new");
  const router = useRouter();
  const { run } = useJobs();
  async function mark(id: number, status: string) { setSt((s) => ({ ...s, [id]: status })); await fetch("/api/admin/comunidade", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status }) }); }
  async function scan() {
    setBusy(true);
    await run("Varrer comunidades", [{ label: "Reddit e feeds", url: "/api/cron/comunidade?noemail", method: "GET", summarize: (j) => { const src = (j.sources || []) as { name: string; found: number; added: number; error?: string }[]; return `${j.added ?? 0} novo(s). ` + src.map((x) => `${x.name}: ${x.error ? "erro " + x.error : `${x.found} cand., ${x.added} novos`}`).join(" · "); } }]);
    setBusy(false); router.refresh();
  }
  const shown = posts.filter((p) => filter === "all" || st[p.id] === filter);
  return (
    <>
      <div className="h1row" style={{ marginBottom: 10 }}>
        <div className="filters" style={{ position: "static", border: 0, padding: 0, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {(["new", "replied", "ignored", "all"] as const).map((f) => <button key={f} type="button" className="chip" aria-current={filter === f ? "page" : undefined} onClick={() => setFilter(f)} style={filter === f ? {} : { background: "var(--panel)", color: "var(--fg)" }}>{f === "all" ? "todos" : LABEL[f]}</button>)}
        </div>
        <button type="button" className="go dark small" onClick={scan} disabled={busy} aria-busy={busy}>{busy ? "varrendo…" : "Varrer agora"}</button>
      </div>
      {!shown.length ? <p className="muted">Nada aqui.</p> : null}
      {shown.map((p) => (
        <article key={p.id} className="cpost">
          <header><a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a><span className="muted">{p.source}{p.size ? ` · ${p.size}` : ""} · {dt(p.posted_at || p.found_at)} · <span className={`pill ${st[p.id] === "replied" ? "ok" : st[p.id] === "ignored" ? "" : "no"}`}>{LABEL[st[p.id]]}</span></span></header>
          <textarea readOnly rows={3} value={p.reply} onFocus={(e) => e.currentTarget.select()} />
          <div className="cpost-actions">
            <button type="button" className="go small" onClick={() => navigator.clipboard?.writeText(p.reply)}>Copiar resposta</button>
            <button type="button" className="go dark small" onClick={() => mark(p.id, "replied")}>Respondi</button>
            <button type="button" className="go dark small" onClick={() => mark(p.id, "ignored")}>Ignorar</button>
            {st[p.id] !== "new" ? <button type="button" className="go dark small" onClick={() => mark(p.id, "new")}>Voltar a novo</button> : null}
          </div>
        </article>
      ))}
    </>
  );
}
