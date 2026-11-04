"use client";
import { useState } from "react";

type P = { id: string; size: string; title: string; permalink: string; price: number; quantity: number };

export default function AdminPanel({ token, pending }: { token: string; pending: P[] }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [crawlMsg, setCrawlMsg] = useState("");
  const [batch, setBatch] = useState(0);
  const BATCH = 30; // limite do gerador em lote do Mercado Afiliados
  const total = Math.ceil(pending.length / BATCH);
  const slice = pending.slice(batch * BATCH, (batch + 1) * BATCH);
  const urls = slice.map((p) => p.permalink).join("\n");

  async function copy() {
    try { await navigator.clipboard.writeText(urls); setMsg(`Lote ${batch + 1}/${total} (${slice.length} URLs) copiado. Cole no gerador, gere, depois volte e cole o resultado na caixa 3.`); }
    catch { setMsg("Não foi possível copiar; selecione o texto abaixo manualmente."); }
  }
  async function send() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/import", { method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ text, batchIds: slice.map((p) => p.id) }) });
    const j = await r.json();
    setBusy(false);
    setMsg(!r.ok ? `Erro ${r.status}` : j.parsed === 0 ? `Nenhuma linha reconhecida. O resultado precisa ter uma linha por URL (link meli.la ou o aviso), na mesma ordem do lote que está na tela. Se você clicou em Buscar anúncios ou avançou o lote depois de gerar, gere de novo.` : `${j.imported} links gravados, ${j.rejected} anúncios fora do programa removidos da fila (${j.parsed} de ${slice.length} linhas reconhecidas). Recarregue para o próximo lote.`);
    if (r.ok) setText("");
  }
  async function crawl() {
    setCrawlMsg("Buscando anúncios no Mercado Livre (até 1 min)…");
    const r = await fetch("/api/cron/crawl-ml", { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    const t = j.totals || { items: 0, priced: 0, itemsApi: null };
    setCrawlMsg(r.ok ? `${t.items} anúncios em ${j.sizes} medidas, ${t.priced} com preço${t.priced === 0 && t.itemsApi && t.itemsApi !== 200 ? ` (API /items respondeu ${t.itemsApi}: preço indisponível para esta app)` : ""}. Recarregue a página.` : `Erro ${r.status}`);
  }

  const site = typeof window !== "undefined" ? window.location.origin : "";
  // Roda na página do gerador (mercadolivre.com.br/afiliados/linkbuilder), na sessão do usuário.
  // Busca lotes de 30 no admin, chama o createLink como a própria página faz, grava o resultado, repete com pausa.
  const bookmarklet = `javascript:(async()=>{const S=${JSON.stringify(site)},T=${JSON.stringify(token)};if(!location.hostname.endsWith("mercadolivre.com.br")){alert("Abra o gerador do Mercado Afiliados e clique de novo.");return;}const tag=(document.querySelector("select,input[name=tag]")||{}).value||"cama8244823";let ok=0,rej=0,lotes=0;for(;;){const b=await fetch(S+"/api/admin/next-batch?n=30",{headers:{Authorization:"Bearer "+T}}).then(r=>r.json());if(!b.items||!b.items.length)break;const r=await fetch("/affiliate-program/api/v2/affiliates/createLink",{method:"POST",credentials:"include",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({urls:b.items.map(i=>i.url),tag})}).then(r=>r.json());const g=await fetch(S+"/api/admin/import",{method:"POST",headers:{Authorization:"Bearer "+T,"content-type":"application/json"},body:JSON.stringify({result:r,batchIds:b.items.map(i=>i.id)})}).then(r=>r.json());ok+=g.imported||0;rej+=g.rejected||0;lotes++;console.log("lote",lotes,g);if(g.parsed===0)break;if(lotes>=60)break;await new Promise(x=>setTimeout(x,4000+Math.random()*3000));}alert("Pronto: "+lotes+" lotes, "+ok+" links gravados, "+rej+" fora do programa.");})();`;

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <section className="calc">
        <h2>Atalho: gerar todos os links de uma vez</h2>
        <p className="muted">Arraste o botão abaixo para a barra de favoritos. Depois abra o <a href="https://www.mercadolivre.com.br/afiliados/linkbuilder" target="_blank" rel="noopener">gerador do Mercado Afiliados</a> (logado) e clique no favorito: ele processa a fila em lotes de 30, com pausa entre lotes, e grava tudo aqui. Acompanhe pelo alerta no fim.</p>
        <a className="go" href={bookmarklet} onClick={(e) => e.preventDefault()} draggable>Gerar links · Pneu pro Meu Carro</a>
      </section>
      <section className="calc">
        <h2>1. Atualizar a lista de anúncios</h2>
        <p className="muted">Consulta o Mercado Livre para todas as medidas da base. Roda sozinho uma vez por dia; use o botão para forçar agora.</p>
        <div><button className="go" type="button" onClick={crawl}>Buscar anúncios agora</button> <span className="muted">{crawlMsg}</span></div>
      </section>
      <section className="calc">
        <h2>2. Gerar os links no painel do Mercado Afiliados</h2>
        <p className="muted">O gerador do Mercado Afiliados aceita 30 URLs por vez. Copie um lote, gere no painel, cole o resultado na caixa 3 e grave; depois avance para o próximo lote. Os já gravados saem da fila ao recarregar.</p>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button className="go" type="button" onClick={copy} disabled={!slice.length}>Copiar lote {batch + 1} de {total} ({slice.length} URLs)</button>
          <button className="chip" type="button" onClick={() => setBatch((b) => Math.max(0, b - 1))} disabled={batch === 0}>‹ anterior</button>
          <button className="chip" type="button" onClick={() => setBatch((b) => Math.min(total - 1, b + 1))} disabled={batch >= total - 1}>próximo ›</button>
          <span className="muted">{msg}</span>
        </div>
        <textarea readOnly value={urls} rows={8} style={{ width: "100%", font: "13px/1.4 var(--mono)", padding: 10, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", color: "var(--fg)" }} />
      </section>
      <section className="calc">
        <h2>3. Colar o resultado do gerador</h2>
        <p className="muted">Cole o resultado do gerador exatamente como veio (uma linha por URL, na mesma ordem do lote copiado: link meli.la ou o aviso de "não cumpre os requisitos"). Links entram no site; os recusados saem da fila.</p>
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
