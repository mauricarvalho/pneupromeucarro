"use client";
import { useState } from "react";

type Step = { key: string; label: string; url: string; method?: string };
/** O que "Atualizar tudo" roda, nesta ordem. Cada passo também existe sozinho em "Avançado". */
const STEPS: Step[] = [
  { key: "crawl", label: "Buscar anúncios no Mercado Livre", url: "/api/cron/crawl-ml", method: "GET" },
  { key: "stores", label: "Buscar anúncios nas lojas parceiras (1 rodada; o cron encadeia 8)", url: "/api/cron/crawl-stores?steps=1", method: "GET" },
  { key: "rebrand", label: "Unificar marcas pelo título", url: "/api/admin/rebrand" },
  { key: "reval", label: "Regenerar as páginas do site", url: "/api/admin/revalidate" },
];

export default function Ops() {
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  async function run(s: Step) {
    const t0 = Date.now(); const timer = setInterval(() => setTick(Math.round((Date.now() - t0) / 1000)), 1000);
    setMsg((m) => ({ ...m, [s.key]: "executando…" }));
    const r = await fetch(s.url, { method: s.method || "POST" }).finally(() => clearInterval(timer));
    const j = await r.json().catch(() => ({}));
    const out = r.ok ? summarize(s.key, j) : `Erro ${r.status}`;
    setMsg((m) => ({ ...m, [s.key]: out }));
    return r.ok;
  }
  async function all() { setBusy(true); for (const s of STEPS) { if (!(await run(s))) break; } setBusy(false); }
  return (
    <div className="adm-ops">
      <Flow />
      <div className="adm-op main">
        <div>
          <h2>Atualizar tudo</h2>
          <p className="muted">Faz os três passos na ordem: busca anúncios novos (ML e lojas), unifica as marcas e regenera as páginas. É o que o cron faz sozinho às 06:00 e às 18:00; clique só quando não quiser esperar. Leva de 2 a 4 min (o Mercado Livre sozinho pode levar 1 min); se um passo passar de 60 s a Vercel corta e aparece Erro 504 — o que já foi gravado fica.</p>
          <ol className="plain" style={{ margin: "6px 0 0", fontSize: 13 }}>
            {STEPS.map((s) => <li key={s.key}>{s.label} <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{msg[s.key] === "executando…" ? <><span className="spin" aria-hidden="true" /> executando… {tick}s</> : msg[s.key]}</span></li>)}
          </ol>
        </div>
        <button className="go" onClick={all} disabled={busy} aria-busy={busy}>{busy ? "rodando…" : "Atualizar tudo"}</button>
      </div>

      <details className="adm-adv">
        <summary>Avançado: rodar um passo só</summary>
        <div className="adm-op"><div><h3>Buscar anúncios no Mercado Livre</h3><p className="muted"><b>Quando:</b> você quer preços novos agora. Varre as medidas em rodízio (~40 s por execução; o resto fica para a próxima) e dispara a cadeia das lojas.</p></div><button className="go dark small" onClick={() => run(STEPS[0])}>Executar</button></div>
        <div className="adm-op"><div><h3>Buscar nas lojas parceiras</h3><p className="muted"><b>Quando:</b> quer ver PneuStore, Pneunet, PneuBest e Hipervarejo atualizados numa rodada (~45 s, ~10 medidas). No cron isso roda 8 vezes seguidas.</p></div><button className="go dark small" onClick={() => run(STEPS[1])}>Executar</button></div>
        <div className="adm-op"><div><h3>Só medidas novas</h3><p className="muted"><b>Quando:</b> acabou de adicionar carros/medidas e elas ainda estão sem anúncio. Ignora o rodízio e busca só essas; repita até zerar.</p></div><button className="go dark small" onClick={() => run({ key: "crawlNew", label: "", url: "/api/cron/crawl-ml?only=new", method: "GET" })}>Executar</button><span className="muted">{msg.crawlNew}</span></div>
        <div className="adm-op"><div><h3>Unificar marcas</h3><p className="muted"><b>Quando:</b> apareceu marca repetida ou &quot;Pneu&quot; como marca na lista. Reclassifica todos os anúncios pela mesma regra (a marca que aparece primeiro no título).</p></div><button className="go dark small" onClick={() => run(STEPS[2])}>Executar</button></div>
        <div className="adm-op"><div><h3>Regenerar páginas</h3><p className="muted"><b>Quando:</b> mudou uma configuração (links, SEO, logos) e quer ver no site sem esperar o cache de 24 h. Não busca nada novo.</p></div><button className="go dark small" onClick={() => run(STEPS[3])}>Executar</button></div>
      </details>
    </div>
  );
}

/** Fluxo dos dados e onde cada passo atua: fonte → banco → marcas → páginas → site. */
function Flow() {
  const A = () => <span className="flow-arrow" aria-hidden="true">↓</span>;
  return (
    <div className="flow" aria-label="Como os dados chegam ao site">
      <div className="flow-row">
        <div className="flow-box"><b>Mercado Livre</b><small>anúncios por medida</small></div>
        <div className="flow-box"><b>Lojas parceiras</b><small>PneuStore · Pneunet · PneuBest · Hipervarejo</small></div>
      </div>
      <A />
      <div className="flow-step"><i>1</i><b>Buscar anúncios</b><small>lê preço, título e foto de cada anúncio e gera o seu link de afiliado</small></div>
      <A />
      <div className="flow-box db"><b>Banco de anúncios</b><small>preço de hoje + histórico diário por medida</small></div>
      <A />
      <div className="flow-step"><i>2</i><b>Unificar marcas</b><small>marca e modelo pelo título, mesma regra para ML e lojas</small></div>
      <A />
      <div className="flow-step"><i>3</i><b>Regenerar páginas</b><small>monta as páginas de medida, carro, marca e home com o banco atual</small></div>
      <A />
      <div className="flow-box site"><b>Site no ar</b><small>o que o visitante vê (cache de 24 h)</small></div>
    </div>
  );
}

/** Resumo legível em vez do JSON cru. */
function summarize(key: string, j: Record<string, unknown>): string {
  if (key === "stores") return `✓ ${j.items ?? 0} anúncios em ${j.sizes ?? 0} medidas`;
  if (key === "crawl") { const t = (j.totals || {}) as { items?: number; priced?: number }; const lm = j.lomadee as Record<string, { items?: number }> | undefined; const lmItems = lm ? Object.values(lm).reduce((a, x) => a + (x?.items || 0), 0) : 0; return `✓ ${t.items ?? "?"} anúncios do ML (${t.priced ?? "?"} com preço)${lm ? `, ${lmItems} das lojas` : ""}`; }
  if (key === "rebrand") return `✓ ${j.changed ?? 0} marca(s) corrigida(s) em ${j.scanned ?? 0} anúncios${j.removed ? `, ${j.removed} remold/câmara removidos` : ""}`;
  if (key === "reval") return "✓ páginas regeneradas";
  if (key === "crawlNew") { const t = (j.totals || {}) as { items?: number }; return `✓ ${t.items ?? 0} anúncios`; }
  return JSON.stringify(j).slice(0, 200);
}
