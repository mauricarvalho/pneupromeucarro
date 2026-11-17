"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useJobs } from "../Jobs";
import type { WatchRow } from "@/lib/db";

export type Card = { id: number; url: string; domain: string; title: string; score: number; kind: string; status: string; emails: string[]; contactUrl: string | null; competitors: string[]; fetchNote: string | null; enriched: boolean; domainContacted: boolean; days: number; subject: string; body: string; mailto: string; note: string };
const LABEL: Record<string, string> = { new: "novo", sent: "enviado", replied: "respondeu", won: "link no ar", skipped: "pulado" };
const FILTERS = ["new", "sent", "replied", "won", "skipped", "all"] as const;
const dt = (s: string | null) => (s ? new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }) : "—");

function Copy({ text, children }: { text: string; children: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="go small" disabled={!text} onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? "Copiado ✓" : children}</button>;
}
async function post(body: Record<string, unknown>) { const r = await fetch("/api/admin/prospects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return (await r.json().catch(() => ({}))) as Record<string, unknown>; }

export default function Prospects({ cards, watch, hasSearch }: { cards: Card[]; watch: WatchRow[]; hasSearch: boolean }) {
  const [st, setSt] = useState<Record<number, string>>(Object.fromEntries(cards.map((c) => [c.id, c.status])));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("new");
  const [urls, setUrls] = useState("");
  const [wurl, setWurl] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { run } = useJobs();
  const mark = async (id: number, status: string) => { setSt((s) => ({ ...s, [id]: status })); await post({ action: "status", id, status }); if (status === "won") router.refresh(); };
  const shown = cards.filter((c) => filter === "all" || st[c.id] === filter);
  const count = (f: string) => cards.filter((c) => st[c.id] === f).length;
  async function add() {
    const list = urls.split(/\s+/).filter(Boolean); if (!list.length) return;
    setBusy(true); setMsg("");
    const j = await post({ action: "add", urls: list });
    setBusy(false); setMsg(`${j.added ?? 0} nova(s), ${j.ignored ?? 0} ignorada(s) (loja, rede social ou domínio bloqueado), ${j.invalid ?? 0} inválida(s). ${j.enriched ?? 0} página(s) lida(s).`); setUrls(""); router.refresh();
  }
  async function step(only: string, title: string) {
    setBusy(true);
    await run(title, [{ label: title, url: `/api/cron/backlinks?only=${only}`, method: "GET", summarize: (j) => JSON.stringify(j[only] ?? j).slice(0, 160) }]);
    setBusy(false); router.refresh();
  }
  async function addWatch() { if (!wurl.trim()) return; const j = await post({ action: "watch-add", url: wurl.trim() }); setMsg(j.error ? String(j.error) : ""); setWurl(""); router.refresh(); }
  async function delWatch(url: string) { await post({ action: "watch-del", url }); router.refresh(); }

  return (
    <>
      <div className="adm-cards">
        <div><b>{count("new")}</b><span>para abordar</span></div>
        <div><b>{count("sent")}</b><span>aguardando resposta</span></div>
        <div><b>{watch.filter((w) => w.live).length}/{watch.length}</b><span>links no ar (monitor)</span></div>
        <div><b>{watch.filter((w) => w.lost_at).length}</b><span>links que caíram</span></div>
      </div>

      <section className="adm-sec">
        <h2>Adicionar páginas</h2>
        <textarea rows={3} value={urls} onChange={(e) => setUrls(e.target.value)} placeholder="Cole uma ou mais URLs (uma por linha). Lojas, redes sociais e concorrentes são ignorados." style={{ width: "100%", font: "inherit", fontSize: 13, padding: 8, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)" }} />
        <div className="cpost-actions" style={{ marginTop: 8 }}>
          <button type="button" className="go dark small" onClick={add} disabled={busy || !urls.trim()}>Adicionar e ler</button>
          <button type="button" className="go small" onClick={() => step("enrich", "Ler páginas pendentes")} disabled={busy}>Ler pendentes</button>
          <button type="button" className="go small" onClick={() => step("search", "Buscar páginas novas")} disabled={busy || !hasSearch} title={hasSearch ? "" : "Falta a chave de busca"}>Buscar agora</button>
        </div>
        {msg ? <p className="muted" role="status">{msg}</p> : null}
      </section>

      <section className="adm-sec">
        <h2>Para abordar</h2>
        <div className="filters" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {FILTERS.map((f) => <button key={f} type="button" className="chip" aria-current={filter === f ? "page" : undefined} onClick={() => setFilter(f)} style={filter === f ? {} : { background: "var(--panel)", color: "var(--fg)" }}>{f === "all" ? "todos" : `${LABEL[f]} (${count(f)})`}</button>)}
        </div>
        {!shown.length ? <p className="muted">Nada aqui.</p> : null}
        {shown.map((c) => (
          <article key={c.id} className="pcard">
            <header>
              <a href={c.url} target="_blank" rel="noopener noreferrer"><b>{c.title}</b></a>
              <span className="muted">{c.domain} · nota {c.score} · {c.kind === "lista" ? "lista/comparador" : "guia"}{c.competitors.length ? ` · cita ${c.competitors.join(", ")}` : ""} · <span className={`pill ${st[c.id] === "won" ? "ok" : ""}`}>{LABEL[st[c.id]]}</span>{st[c.id] === "sent" ? ` há ${c.days} dia(s)` : ""}</span>
              {c.domainContacted ? <span className="pill no" style={{ justifySelf: "start" }}>outra página deste site já foi abordada: não mande 2º e-mail</span> : null}
            </header>
            {!c.enriched ? <p className="muted">Ainda não lida. Use &quot;Ler pendentes&quot;.</p> : (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  {c.emails.length ? <>Contato: {c.emails.join(" · ")}</> : c.contactUrl ? <>Sem e-mail visível. <a href={c.contactUrl} target="_blank" rel="noopener noreferrer">Página de contato</a></> : "Sem contato visível: procure no rodapé ou em Sobre."}
                  {c.fetchNote ? <> · <em>{c.fetchNote}</em></> : null}
                </p>
                <label>{st[c.id] === "sent" && c.days >= 7 ? "Lembrete (único)" : "Assunto"}</label>
                <input readOnly value={c.subject} onFocus={(e) => e.currentTarget.select()} style={{ width: "100%", font: "inherit", fontSize: 13, padding: 8, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)" }} />
                <label>Mensagem</label>
                <textarea readOnly rows={13} value={c.body} onFocus={(e) => e.currentTarget.select()} />
              </>
            )}
            <div className="cpost-actions">
              {c.mailto ? <a className="go small" href={c.mailto}>Abrir no e-mail</a> : null}
              <Copy text={c.body}>Copiar mensagem</Copy>
              <Copy text={c.subject}>Copiar assunto</Copy>
              {st[c.id] === "new" ? <button type="button" className="go dark small" onClick={() => mark(c.id, "sent")}>Enviei</button> : null}
              {st[c.id] === "sent" ? <button type="button" className="go dark small" onClick={() => mark(c.id, "replied")}>Respondeu</button> : null}
              {["new", "sent", "replied"].includes(st[c.id]) ? <button type="button" className="go dark small" onClick={() => mark(c.id, "won")}>Link no ar</button> : null}
              {st[c.id] !== "skipped" && st[c.id] !== "won" ? <button type="button" className="go dark small" onClick={() => mark(c.id, "skipped")}>Pular</button> : null}
              {st[c.id] === "skipped" ? <button type="button" className="go dark small" onClick={() => mark(c.id, "new")}>Voltar a novo</button> : null}
            </div>
          </article>
        ))}
      </section>

      <section className="adm-sec">
        <h2>Monitor de links no ar</h2>
        <p className="muted">Toda segunda o site abre cada página e procura um link para o seu domínio. Só marca como &quot;caiu&quot; depois de 2 checagens seguidas sem o link (uma falha isolada pode ser timeout). Pode vigiar também os seus perfis (Crunchbase, AlternativeTo, Medium…).</p>
        <div className="cpost-actions" style={{ marginBottom: 10 }}>
          <input value={wurl} onChange={(e) => setWurl(e.target.value)} placeholder="https://… página onde o link deveria estar" style={{ flex: 1, minWidth: 200, font: "inherit", fontSize: 13, padding: 8, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)" }} />
          <button type="button" className="go dark small" onClick={addWatch} disabled={!wurl.trim()}>Vigiar</button>
          <button type="button" className="go small" onClick={() => step("watch", "Conferir links agora")} disabled={busy || !watch.length}>Conferir agora</button>
        </div>
        {!watch.length ? <p className="muted">Nada sendo vigiado. Marque &quot;Link no ar&quot; num prospect ou cole uma URL acima.</p> : (
          <div className="tbl-wrap"><table className="adm-table">
            <thead><tr><th>Página</th><th>Estado</th><th>Tipo</th><th>Texto do link</th><th>Última checagem</th><th /></tr></thead>
            <tbody>{watch.map((w) => (
              <tr key={w.url}>
                <td style={{ maxWidth: 320, overflowWrap: "anywhere" }}><a href={w.url} target="_blank" rel="noopener noreferrer">{w.label || w.url}</a>{w.label ? <div className="muted" style={{ fontSize: 11 }}>{w.url}</div> : null}</td>
                <td>{w.lost_at ? <span className="pill no">caiu em {dt(w.lost_at)}</span> : w.live ? <span className="pill ok">no ar</span> : w.live === null ? <span className="pill">aguardando</span> : <span className="pill">sem link{w.fails ? ` (${w.fails}ª)` : ""}</span>}{w.http && w.http >= 400 ? <div className="muted" style={{ fontSize: 11 }}>HTTP {w.http}</div> : null}</td>
                <td>{w.live ? (w.rel === "dofollow" ? "dofollow" : w.rel) : "—"}</td>
                <td>{w.anchor || "—"}</td>
                <td>{dt(w.last_checked)}</td>
                <td><button type="button" className="go dark small" onClick={() => delWatch(w.url)} aria-label={`Parar de vigiar ${w.url}`}>Remover</button></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
