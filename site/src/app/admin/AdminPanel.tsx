"use client";
import { useState } from "react";

type P = { id: string; size: string; title: string; permalink: string; price: number; quantity: number };

export default function AdminPanel({ token, pending }: { token: string; pending: P[] }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [crawlMsg, setCrawlMsg] = useState("");
  const urls = pending.map((p) => p.permalink).join("\n");

  async function copy() {
    try { await navigator.clipboard.writeText(urls); setMsg(`${pending.length} URLs copiadas. Cole no gerador em lote do Mercado Afiliados.`); }
    catch { setMsg("Não foi possível copiar; selecione o texto abaixo manualmente."); }
  }
  async function send() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/import", { method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "text/plain" }, body: text });
    const j = await r.json();
    setBusy(false);
    setMsg(r.ok ? `${j.imported} links gravados (${j.parsed} pares reconhecidos). Recarregue a página para ver a fila atualizada.` : `Erro ${r.status}`);
    if (r.ok) setText("");
  }
  async function crawl() {
    setCrawlMsg("Buscando anúncios no Mercado Livre (até 1 min)…");
    const r = await fetch("/api/cron/crawl-ml", { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    const n = Object.values(j.results || {}).filter((v) => typeof v === "number").reduce((a: number, b) => a + (b as number), 0);
    setCrawlMsg(r.ok ? `${n} anúncios atualizados em ${j.sizes} medidas. Recarregue a página.` : `Erro ${r.status}`);
  }

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <section className="calc">
        <h2>1. Atualizar a lista de anúncios</h2>
        <p className="muted">Consulta o Mercado Livre para todas as medidas da base. Roda sozinho uma vez por dia; use o botão para forçar agora.</p>
        <div><button className="go" type="button" onClick={crawl}>Buscar anúncios agora</button> <span className="muted">{crawlMsg}</span></div>
      </section>
      <section className="calc">
        <h2>2. Gerar os links no painel do Mercado Afiliados</h2>
        <p className="muted">Copie as URLs abaixo, cole no gerador em lote do painel e gere. Ordenadas por medida e popularidade; se o painel limitar a quantidade por vez, cole em partes.</p>
        <div><button className="go" type="button" onClick={copy}>Copiar {pending.length} URLs</button> <span className="muted">{msg}</span></div>
        <textarea readOnly value={urls} rows={8} style={{ width: "100%", font: "13px/1.4 var(--mono)", padding: 10, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", color: "var(--fg)" }} />
      </section>
      <section className="calc">
        <h2>3. Colar o resultado do gerador</h2>
        <p className="muted">Cole o texto que o painel devolveu (URL do anúncio e link meli.la, em qualquer formato). Só o que tiver link entra no site.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder={"https://produto.mercadolivre.com.br/MLB-123... → https://meli.la/abc123\n..."} style={{ width: "100%", font: "13px/1.4 var(--mono)", padding: 10, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", color: "var(--fg)" }} />
        <div><button className="go" type="button" onClick={send} disabled={busy || !text.trim()}>{busy ? "Gravando…" : "Gravar links"}</button></div>
      </section>
      <section>
        <h2>Fila por medida</h2>
        <div className="tablewrap"><table><thead><tr><th>Medida</th><th>Anúncio</th><th>Preço</th></tr></thead><tbody>
          {pending.slice(0, 200).map((p) => <tr key={p.id}><td className="m">{p.size}</td><td><a href={p.permalink} target="_blank" rel="noopener">{p.title}</a><div className="muted">{p.id}</div></td><td className="m">R$ {(p.price / p.quantity).toFixed(2)}{p.quantity > 1 ? ` × ${p.quantity}` : ""}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
  );
}
