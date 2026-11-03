"use client";
import { useState } from "react";
import type { Target } from "@/lib/campaign";
import type { buildCampaign } from "@/lib/campaign";

type C = ReturnType<typeof buildCampaign>;
type Ai = { headlines: string[]; descriptions: string[]; primary: string[]; metaHeadlines: string[]; keywordsExtra: string[] };
type S = { size: string; slug: string; min: number; offers: number };
type Car = { marca: string; modelo: string; ano: number; slug: string; size: string; min: number; offers: number };
type B = { brand: string; slug: string; label: string; min: number; sizes: number; models: number; index: number | null };

const brl = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");

function Copy({ text, label = "copiar" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="lnk" onClick={async () => { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }}>{ok ? "copiado" : label}</button>;
}

export default function Generator({ sizes, cars, brands, aiOn }: { sizes: S[]; cars: Car[]; brands: B[]; aiOn: boolean }) {
  const [kind, setKind] = useState<"size" | "car" | "brand">("size");
  const [pick, setPick] = useState(sizes[0]?.slug || "");
  const [res, setRes] = useState<{ campaign: C; ai?: Ai; error?: string; model?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function target(): Target | null {
    if (kind === "size") { const s = sizes.find((x) => x.slug === pick); return s ? { kind: "size", size: s.size, slug: s.slug, min: s.min, offers: s.offers, brands: [], cars: cars.filter((c) => c.size === s.size).slice(0, 3).map((c) => `${c.marca} ${c.modelo}`) } : null; }
    if (kind === "car") { const c = cars.find((x) => x.slug === pick); return c ? { kind: "car", marca: c.marca, modelo: c.modelo, ano: c.ano, slug: c.slug, size: c.size, min: c.min, offers: c.offers } : null; }
    const b = brands.find((x) => x.slug === pick); return b ? { kind: "brand", brand: b.brand, slug: b.slug, min: b.min, sizes: b.sizes, models: b.models, index: b.index } : null;
  }
  async function gen(refine: boolean) {
    const t = target(); if (!t) return;
    setBusy(true);
    const r = await fetch("/api/admin/campaign", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target: t, refine }) });
    setRes(await r.json()); setBusy(false);
  }
  const c = res?.campaign;
  const dl = (name: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; a.click(); };

  return (
    <div className="adm-ops">
      <section className="adm-sec">
        <div className="filters" style={{ position: "static", border: 0, padding: 0 }}>
          <label><span>Alvo</span><select value={kind} onChange={(e) => { const k = e.target.value as typeof kind; setKind(k); setPick(k === "size" ? sizes[0]?.slug : k === "car" ? cars[0]?.slug : brands[0]?.slug); }}><option value="size">Medida</option><option value="car">Carro</option><option value="brand">Marca</option></select></label>
          <label><span>Qual</span><select value={pick} onChange={(e) => setPick(e.target.value)}>
            {kind === "size" ? sizes.map((s) => <option key={s.slug} value={s.slug}>{s.size} ({s.offers} ofertas{s.min ? `, desde ${brl(s.min)}` : ""})</option>)
              : kind === "car" ? cars.map((x) => <option key={x.slug} value={x.slug}>{x.marca} {x.modelo} {x.ano} ({x.size})</option>)
              : brands.map((b) => <option key={b.slug} value={b.slug}>{b.label} ({b.sizes} medidas)</option>)}
          </select></label>
          <button className="go" type="button" disabled={busy} onClick={() => gen(false)}>Gerar</button>
          <button className="go" type="button" disabled={busy || !aiOn} title={aiOn ? "" : "Configure a IA primeiro"} onClick={() => gen(true)} style={{ background: "var(--fg)", color: "var(--bg)" }}>{busy ? "…" : "Refinar com IA"}</button>
        </div>
        {res?.error ? <p className="err" style={{ color: "var(--bad)" }}>{res.error}</p> : null}
        {res?.model ? <p className="muted">Variações geradas por {res.model}; limites de caracteres já validados.</p> : null}
      </section>

      {c ? (
        <>
          <section className="adm-sec">
            <h2>Google Ads · Pesquisa</h2>
            <p className="muted">Campanha <b>{c.campaign}</b>, grupo <b>{c.adGroup}</b>. <Copy text={c.google.finalUrl} label="copiar URL final com UTM" /> · <button type="button" className="lnk" onClick={() => dl(`${c.adGroup}.csv`, c.google.csv)}>baixar CSV (Google Ads Editor)</button></p>
            <h3>Palavras-chave ({c.google.keywords.length}) <Copy text={c.google.keywords.map((k) => (k.match === "Exact" ? `[${k.text}]` : `"${k.text}"`)).join("\n")} /></h3>
            <p className="years">{c.google.keywords.map((k) => <span key={k.text + k.match} className="pill ok">{k.match === "Exact" ? `[${k.text}]` : `"${k.text}"`}</span>)}</p>
            {res?.ai?.keywordsExtra?.length ? <><h3>Sugeridas pela IA <Copy text={res.ai.keywordsExtra.join("\n")} /></h3><p className="years">{res.ai.keywordsExtra.map((k) => <span key={k} className="pill">{k}</span>)}</p></> : null}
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
    </div>
  );
}
