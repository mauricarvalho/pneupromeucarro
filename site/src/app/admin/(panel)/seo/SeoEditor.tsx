"use client";
import { useState } from "react";
import { fill } from "@/lib/seoTpl";

export type SeoField = { key: string; label: string; hint?: string; type?: "text" | "textarea"; placeholder?: string; max?: number; previewVars?: Record<string, string | number> };
export type SeoPageRow = { slug: string; titleKey: string; descKey: string };
type Tab = { id: string; label: string; intro?: string; fields?: SeoField[]; pages?: SeoPageRow[] };

const Count = ({ n, max }: { n: number; max: number }) => <small style={{ color: n > max ? "var(--bad)" : n > max * 0.9 ? "var(--accent-text)" : "var(--muted)", whiteSpace: "nowrap" }}>{n}/{max}</small>;

/** Editor de SEO em abas: cada aba salva só os próprios campos. Contadores ficam vermelhos acima do limite. */
export default function SeoEditor({ tabs, values }: { tabs: Tab[]; values: Record<string, string> }) {
  const [tab, setTab] = useState(tabs[0].id);
  const [v, setV] = useState(values);
  const [msg, setMsg] = useState("");
  const t = tabs.find((x) => x.id === tab)!;
  const keysOf = (x: Tab) => [...(x.fields || []).map((f) => f.key), ...(x.pages || []).flatMap((p) => [p.titleKey, p.descKey])];
  async function save() {
    setMsg("salvando…");
    const entries = Object.fromEntries(keysOf(t).map((k) => [k, v[k] ?? ""]));
    const r = await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries }) });
    setMsg(r.ok ? "Salvo. As páginas são regeneradas em até 1 dia; para já, use Atualizar dados → Regenerar páginas." : `Erro ${r.status}`);
  }
  const input = (key: string, max: number, type: "text" | "textarea" = "text", placeholder?: string) => (
    <div className="seo-in">
      {type === "textarea" ? <textarea rows={2} value={v[key] || ""} placeholder={placeholder} onChange={(e) => setV({ ...v, [key]: e.target.value })} /> : <input value={v[key] || ""} placeholder={placeholder} onChange={(e) => setV({ ...v, [key]: e.target.value })} />}
      <span className="seo-count"><Count n={(v[key] || "").length} max={max} /></span>
    </div>
  );
  return (
    <section className="adm-sec seo">
      <div className="seo-tabs" role="tablist">{tabs.map((x) => <button key={x.id} role="tab" type="button" aria-selected={x.id === tab} className={x.id === tab ? "on" : ""} onClick={() => { setTab(x.id); setMsg(""); }}>{x.label}</button>)}</div>
      {t.intro ? <p className="muted" style={{ margin: 0 }}>{t.intro}</p> : null}
      {t.fields?.length ? (
        <div className="seo-fields">
          {t.fields.map((f) => (
            <label key={f.key} className="seo-field">
              <span>{f.label}</span>
              {input(f.key, f.max || (f.type === "textarea" ? 155 : 60), f.type, f.placeholder)}
              {f.previewVars ? <small className="muted seo-preview"><b>Prévia:</b> {fill(v[f.key] || f.placeholder || "", f.previewVars)}</small> : null}
              {f.hint ? <small className="muted">{f.hint}</small> : null}
            </label>
          ))}
        </div>
      ) : null}
      {t.pages?.length ? (
        <div className="seo-pages">
          <div className="seo-prow head"><span>Página</span><span>Título (≤ 60)</span><span>Descrição (≤ 155)</span></div>
          {t.pages.map((p) => (
            <div key={p.slug} className="seo-prow">
              <a href={`/${p.slug}`} target="_blank" rel="noopener">/{p.slug}</a>
              {input(p.titleKey, 60)}
              {input(p.descKey, 155, "textarea")}
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}><button type="button" className="go" onClick={save}>Salvar {t.label.toLowerCase()}</button><span className="muted">{msg}</span></div>
    </section>
  );
}
