"use client";
import { useState } from "react";
import { THEMES, SITE_GROUPS, type Target, type Theme } from "@/lib/campaign";
import type { buildCampaign } from "@/lib/campaign";
import AdsCampaigns from "./AdsCampaigns";

type C = ReturnType<typeof buildCampaign>;
type Kw = { text: string; searches: number; competition: string; lowBid: number | null; highBid: number | null }[] | { error: string };
type Ai = { headlines: string[]; descriptions: string[]; primary: string[]; metaHeadlines: string[]; keywordsExtra: string[] };
type S = { size: string; slug: string; min: number; offers: number };
type Car = { marca: string; modelo: string; ano: number; slug: string; size: string; min: number; offers: number };
type B = { brand: string; slug: string; label: string; min: number; sizes: number; models: number; index: number | null };

const brl = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");

function Copy({ text, label = "copiar" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="lnk" onClick={async () => { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }}>{ok ? "copiado" : label}</button>;
}

export default function Generator({ sizes, cars, brands, aiOn, adsOn }: { sizes: S[]; cars: Car[]; brands: B[]; aiOn: boolean; adsOn: boolean }) {
  const [budget, setBudget] = useState("10");
  const [cpc, setCpc] = useState("1.50");
  const [created, setCreated] = useState<{ msg: string; ok: boolean } | null>(null);
  const [tick, setTick] = useState(0);
  const [kind, setKind] = useState<"size" | "car" | "brand" | "site">("site");
  const [pick, setPick] = useState("geral");
  const [res, setRes] = useState<{ campaign: C; ai?: Ai; kw?: Kw; error?: string; model?: string } | null>(null);
  const [theme, setTheme] = useState<Theme>("preco");
  const [busy, setBusy] = useState(false);

  function target(): Target | null {
    if (kind === "size") { const s = sizes.find((x) => x.slug === pick); return s ? { kind: "size", size: s.size, slug: s.slug, min: s.min, offers: s.offers, brands: [], cars: cars.filter((c) => c.size === s.size).slice(0, 3).map((c) => `${c.marca} ${c.modelo}`) } : null; }
    if (kind === "car") { const c = cars.find((x) => x.slug === pick); return c ? { kind: "car", marca: c.marca, modelo: c.modelo, ano: c.ano, slug: c.slug, size: c.size, min: c.min, offers: c.offers } : null; }
    if (kind === "site") { const offers = sizes.reduce((n, s) => n + s.offers, 0); const mins = sizes.map((s) => s.min).filter((m) => m > 0); return { kind: "site", slug: (pick === "medida" || pick === "ferramentas" ? pick : "geral"), min: mins.length ? Math.min(...mins) : 0, offers, sizes: sizes.length, brands: brands.length }; }
    const b = brands.find((x) => x.slug === pick); return b ? { kind: "brand", brand: b.brand, slug: b.slug, min: b.min, sizes: b.sizes, models: b.models, index: b.index } : null;
  }
  async function gen(refine: boolean) {
    const t = target(); if (!t) return;
    setBusy(true);
    const r = await fetch("/api/admin/campaign", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target: t, refine, theme, ideas: adsOn }) });
    setRes(await r.json()); setBusy(false);
  }
  const c = res?.campaign;
  async function createInAds() {
    const t = target(); if (!t) return;
    if (!confirm(`Criar a campanha "${c?.campaign}" no Google Ads, PAUSADA, com R$ ${budget}/dia e CPC máx. R$ ${cpc}?`)) return;
    setBusy(true); setCreated(null);
    const r = await fetch("/api/admin/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create", target: t, theme, budget: +budget.replace(",", "."), cpc: +cpc.replace(",", ".") }) });
    const j = await r.json().catch(() => ({}));
    setCreated(j.error ? { msg: j.error, ok: false } : { msg: `Criada pausada: ${j.name} (id ${j.id}), ${j.operations} operações. Ative na lista abaixo quando quiser.`, ok: true });
    setBusy(false); setTick((x) => x + 1);
  }
  const dl = (name: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; a.click(); };

  return (
    <div className="adm-ops">
      <section className="adm-sec">
        <div className="filters" style={{ position: "static", border: 0, padding: 0 }}>
          <label><span>Alvo</span><select value={kind} onChange={(e) => { const k = e.target.value as typeof kind; setKind(k); setPick(k === "site" ? "geral" : k === "size" ? sizes[0]?.slug : k === "car" ? cars[0]?.slug : brands[0]?.slug); }}><option value="site">Site inteiro</option><option value="size">Medida</option><option value="car">Carro</option><option value="brand">Marca</option></select></label>
          <label><span>Qual</span><select value={pick} onChange={(e) => setPick(e.target.value)}>
            {kind === "site" ? Object.entries(SITE_GROUPS).map(([k, g]) => <option key={k} value={k}>{g.label}</option>)
              : kind === "size" ? sizes.map((s) => <option key={s.slug} value={s.slug}>{s.size} ({s.offers} ofertas{s.min ? `, desde ${brl(s.min)}` : ""})</option>)
              : kind === "car" ? cars.map((x) => <option key={x.slug} value={x.slug}>{x.marca} {x.modelo} {x.ano} ({x.size})</option>)
              : brands.map((b) => <option key={b.slug} value={b.slug}>{b.label} ({b.sizes} medidas)</option>)}
          </select></label>
          <label><span>Tema</span><select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>{Object.entries(THEMES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
        </div>
        <div className="adm-actions">
          <button className="go" type="button" disabled={busy} aria-busy={busy} onClick={() => gen(false)}>Gerar</button>
          <button className="go dark" type="button" disabled={busy || !aiOn} aria-busy={busy} title={aiOn ? "" : "Configure a IA primeiro"} onClick={() => gen(true)}>{busy ? "…" : "Refinar com IA"}</button>
        </div>
        <p className="muted" style={{ margin: 0 }}>{kind === "site" ? `${SITE_GROUPS[(pick === "medida" || pick === "ferramentas" ? pick : "geral") as keyof typeof SITE_GROUPS].desc} ` : ""}{THEMES[theme].desc} Gere um tema por vez e rode como campanhas separadas no Ads para comparar CTR e custo por clique.</p>
        {res?.error ? <p className="err" style={{ color: "var(--bad)" }}>{res.error}</p> : null}
        {res?.model ? <p className="muted">Variações geradas por {res.model}; limites de caracteres já validados.</p> : null}
      </section>

      {c ? (
        <>
          <section className="adm-sec">
            <h2>Google Ads · Pesquisa</h2>
            {adsOn ? (
              <div className="filters" style={{ position: "static", border: 0, padding: 0 }}>
                <label><span>Orçamento/dia (R$)</span><input value={budget} onChange={(e) => setBudget(e.target.value)} style={{ width: 90 }} /></label>
                <label><span>CPC máx. (R$)</span><input value={cpc} onChange={(e) => setCpc(e.target.value)} style={{ width: 90 }} /></label>
                <button className="go" type="button" disabled={busy} aria-busy={busy} onClick={createInAds}>Criar no Google Ads (pausada)</button>
                {created ? <span style={{ color: created.ok ? "var(--good)" : "var(--bad)", fontSize: 13 }}>{created.msg}</span> : null}
              </div>
            ) : <p className="muted">Para criar direto na conta, conecte a API em Google → Google Ads API. Enquanto isso, use o CSV abaixo.</p>}
            <p className="muted">Campanha <b>{c.campaign}</b>, grupo <b>{c.adGroup}</b>. <Copy text={c.google.finalUrl} label="copiar URL final com UTM" /> · <button type="button" className="lnk" onClick={() => dl(`${c.adGroup}.csv`, c.google.csv)}>baixar CSV (Google Ads Editor)</button></p>
            <details className="fold" style={{ marginTop: 8 }}>
              <summary>Upload pela web (Ferramentas → Ações em massa → Uploads), sem instalar o Editor</summary>
              <p className="muted">O upload web pede um arquivo por tipo. Envie nesta ordem, um de cada vez, com "Visualizar" marcado, e só passe ao próximo quando o anterior aplicar sem erro. A campanha nasce <b>pausada</b>, orçamento R$ 10/dia, Maximizar cliques (CPC máx. R$ 1,50). Antes de ativar, abra Configurações da campanha e confira <b>Locais: Brasil</b> e <b>Idiomas: Português</b>.</p>
              <ol className="plain">
                {([["1-campanha.csv", c.google.bulk.campaigns, "Campanha"], ["2-grupo.csv", c.google.bulk.adgroups, "Grupo de anúncios"], ["3-palavras.csv", c.google.bulk.keywords, `Palavras-chave (${c.google.keywords.length})`], ["4-negativas-lista.csv", c.google.bulk.negatives, "Negativas → lista 'PMC negativas'"], ["5-negativas-vinculo.csv", c.google.bulk.negativesAssoc, "Vincular a lista à campanha"], ["6-anuncio.csv", c.google.bulk.ads, "Anúncio responsivo"]] as [string, string, string][]).map(([f, txt, lbl]) => (
                  <li key={f}>{lbl} · <button type="button" className="lnk" onClick={() => dl(`${c.adGroup} ${f}`, txt)}>baixar {f}</button></li>
                ))}
              </ol>
              <p className="muted">Se a prévia acusar "coluna desconhecida", a interface está exigindo cabeçalhos em português: mude o idioma do Google Ads para inglês (Preferências → Idioma) só durante o upload, ou use o Editor.</p>
            </details>
            <h3>Palavras-chave ({c.google.keywords.length}) <Copy text={c.google.keywords.map((k) => (k.match === "Exact" ? `[${k.text}]` : `"${k.text}"`)).join("\n")} /></h3>
            <p className="years">{c.google.keywords.map((k) => <span key={k.text + k.match} className="pill ok">{k.match === "Exact" ? `[${k.text}]` : `"${k.text}"`}</span>)}</p>
            {res?.ai?.keywordsExtra?.length ? <><h3>Sugeridas pela IA <Copy text={res.ai.keywordsExtra.join("\n")} /></h3><p className="years">{res.ai.keywordsExtra.map((k) => <span key={k} className="pill">{k}</span>)}</p></> : null}
            {res?.kw ? ("error" in res.kw ? (/explorer access|not allowed for use with explorer/i.test(res.kw.error) ? (
                <div className="adm-sec" style={{ gap: 6 }}>
                  <h3>Volume e concorrência: precisa do acesso "Básico" na API do Google Ads</h3>
                  <p className="muted" style={{ margin: 0 }}>O nível "Explorer" cria e pausa campanhas, mas não consulta o Planejador de palavras-chave. Enquanto o Básico não sai (2–3 dias úteis), use o Planejador no próprio Google Ads com a lista acima:</p>
                  <ol className="plain">
                    <li><a href="https://ads.google.com/aw/apicenter" target="_blank" rel="noopener">API Center ↗</a> → "Access level" → <b>Apply for Basic access</b>. No formulário: uso interno, uma conta, criação/pausa de campanhas e ideias de palavras-chave, sem revenda; link do site.</li>
                    <li>Agora: <a href="https://ads.google.com/aw/keywordplanner/home" target="_blank" rel="noopener">Planejador de palavras-chave ↗</a> → "Conheça o volume de pesquisa e as previsões" → cole as palavras-chave (botão <b>copiar</b> acima) → o Google mostra volume mensal, concorrência e lance estimado, de graça.</li>
                  </ol>
                </div>
              ) : <p className="muted">Volume/concorrência: {res.kw.error}</p>) : (
              <>
                <h3>Volume e concorrência no Google (Brasil, mensal)</h3>
                <div className="tablewrap"><table><thead><tr><th>Palavra-chave</th><th>Buscas/mês</th><th>Concorrência</th><th>Lance topo (R$)</th></tr></thead>
                  <tbody>{res.kw.slice(0, 25).map((k) => <tr key={k.text}><td>{k.text}</td><td>{k.searches.toLocaleString("pt-BR")}</td><td><span className={`pill ${k.competition === "HIGH" ? "no" : k.competition === "LOW" ? "ok" : ""}`}>{{ LOW: "baixa", MEDIUM: "média", HIGH: "alta" }[k.competition] || "—"}</span></td><td>{k.lowBid != null && k.highBid != null ? `${k.lowBid.toFixed(2)} a ${k.highBid.toFixed(2)}` : "—"}</td></tr>)}</tbody></table></div>
                <p className="muted">Vale para SEO também: as de concorrência baixa e volume alto são as páginas que mais valem conteúdo. "Lance topo" é o que o Google estima para aparecer no alto; se o CPC máximo da campanha ficar abaixo, o anúncio aparece menos.</p>
              </>
            )) : null}
            <h3>Negativas <Copy text={c.google.negatives.join("\n")} /></h3>
            <p className="years">{c.google.negatives.map((n) => <span key={n} className="pill no">{n}</span>)}</p>
            <h3>Títulos (≤30) <Copy text={c.google.headlines.join("\n")} /></h3>
            <ol className="plain">{c.google.headlines.map((h) => <li key={h}>{h} <span className="muted">({h.length})</span></li>)}</ol>
            {res?.ai?.headlines?.length ? <><h3>Títulos · IA <Copy text={res.ai.headlines.join("\n")} /></h3><ol className="plain">{res.ai.headlines.map((h) => <li key={h}>{h} <span className="muted">({h.length})</span></li>)}</ol></> : null}
            <h3>Descrições (≤90) <Copy text={c.google.descriptions.join("\n")} /></h3>
            <ol className="plain">{c.google.descriptions.map((d) => <li key={d}>{d} <span className="muted">({d.length})</span></li>)}</ol>
            {res?.ai?.descriptions?.length ? <><h3>Descrições · IA <Copy text={res.ai.descriptions.join("\n")} /></h3><ol className="plain">{res.ai.descriptions.map((d) => <li key={d}>{d} <span className="muted">({d.length})</span></li>)}</ol></> : null}
            <h3>Sitelinks</h3>
            <ul className="plain">{c.google.sitelinks.map((s) => <li key={s.text}>{s.text}: <code>{s.url}</code></li>)}</ul>
          </section>

          <section className="adm-sec">
            <h2>Instagram / Facebook</h2>
            <p className="muted"><Copy text={c.meta.url} label="copiar URL de destino com UTM" /> · CTA: <b>{c.meta.cta}</b></p>
            <h3>Texto principal <Copy text={c.meta.primary.join("\n\n")} /></h3>
            <ol className="plain">{c.meta.primary.map((p) => <li key={p}>{p}</li>)}</ol>
            {res?.ai?.primary?.length ? <><h3>Texto principal · IA <Copy text={res.ai.primary.join("\n\n")} /></h3><ol className="plain">{res.ai.primary.map((p) => <li key={p}>{p}</li>)}</ol></> : null}
            <h3>Título (≤40) e descrição (≤30)</h3>
            <ul className="plain">{[...c.meta.headline, ...(res?.ai?.metaHeadlines || [])].map((h) => <li key={h}>{h}</li>)}{c.meta.description.map((d) => <li key={d} className="muted">{d}</li>)}</ul>
            <h3>Públicos</h3>
            <ul className="plain">{c.meta.audiences.map((a) => <li key={a}>{a}</li>)}</ul>
            <h3>Criativos</h3>
            <div className="creatives">{c.meta.creatives.map((cr) => <figure key={cr.label}><a href={cr.url} download target="_blank"><img src={cr.url} alt={cr.label} /></a><figcaption>{cr.label} · <a href={cr.url} download>baixar</a></figcaption></figure>)}</div>
          </section>

          <section className="adm-sec">
            <h2>Orçamento e lance</h2>
            <p><b>Google:</b> {c.budget.google}</p>
            <p><b>Meta:</b> {c.budget.meta}</p>
            <p className="muted">{c.budget.note}</p>
          </section>
        </>
      ) : null}

      {adsOn ? (
        <section className="adm-sec">
          <h2>Campanhas na conta do Google Ads</h2>
          <AdsCampaigns refreshKey={tick} />
        </section>
      ) : null}
    </div>
  );
}
