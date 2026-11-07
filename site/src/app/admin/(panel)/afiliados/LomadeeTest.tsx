"use client";
import { useState } from "react";
/** Dois testes: o feed do Lomadee (quase sempre vazio para pneu) e o crawl direto nas lojas aprovadas, que é o que alimenta o site. */
export default function LomadeeTest() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState("185-65-r15");
  async function run(body: Record<string, unknown>, label: string) {
    setMsg(`${label}…`); setBusy(true);
    const r = await fetch("/api/admin/lomadee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, ...body }) });
    setMsg(JSON.stringify(await r.json().catch(() => ({})), null, 0).slice(0, 1400)); setBusy(false);
  }
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input value={slug} onChange={(e) => setSlug(e.target.value)} style={{ width: 120 }} placeholder="185-65-r15" />
        <button className="go small" type="button" disabled={busy} aria-busy={busy} onClick={() => run({ stores: true }, "varrendo as lojas aprovadas")}>Varrer lojas (medida)</button>
        <button className="go small" type="button" disabled={busy} aria-busy={busy} onClick={() => run({}, "buscando no feed do Lomadee")} style={{ opacity: .7 }}>Testar feed Lomadee</button>
      </div>
      <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, wordBreak: "break-all" }}>{msg}</span>
    </div>
  );
}
