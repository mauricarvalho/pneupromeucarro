"use client";
import { useState } from "react";

export type Field = { key: string; label: string; hint?: string; type?: "text" | "password" | "textarea" | "toggle" | "select"; placeholder?: string; options?: [string, string][] };

/** Formulário genérico de configurações: grava na tabela settings via /api/admin/settings. Campos secretos nunca voltam preenchidos. */
export default function SettingsForm({ fields, values, title }: { fields: Field[]; values: Record<string, string>; title?: string }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, f.type === "password" ? "" : values[f.key] || ""])));
  const [msg, setMsg] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const entries: Record<string, string> = {};
    for (const f of fields) { if (f.type === "password" && v[f.key] === "") continue; entries[f.key] = v[f.key]; }
    const r = await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries }) });
    setMsg(r.ok ? "Salvo." : `Erro ${r.status}`);
  }
  return (
    <form className="adm-form" onSubmit={save}>
      {title ? <h2>{title}</h2> : null}
      {fields.map((f) => (
        <label key={f.key} className="adm-field">
          <span>{f.label}{f.type === "password" && values[f.key] ? <em className="muted"> (definido; deixe em branco para manter)</em> : null}</span>
          {f.type === "textarea" ? <textarea rows={3} value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} placeholder={f.placeholder} />
            : f.type === "toggle" ? <select value={v[f.key] || "0"} onChange={(e) => setV({ ...v, [f.key]: e.target.value })}><option value="0">desligado</option><option value="1">ligado</option></select>
            : f.type === "select" ? <select value={v[f.key] || ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })}><option value="">(automático)</option>{(f.options || []).map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}</select>
            : <input type={f.type === "password" ? "password" : "text"} value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} placeholder={f.placeholder} autoComplete="off" />}
          {f.hint ? <small className="muted">{f.hint}</small> : null}
        </label>
      ))}
      <div><button className="go" type="submit">Salvar</button> <span className="muted">{msg}</span></div>
    </form>
  );
}
