"use client";
import { useState } from "react";
export default function AdsConnect({ connected, note }: { connected: boolean; note?: string }) {
  const [msg, setMsg] = useState(note || "");
  async function test() {
    setMsg("testando…");
    const r = await fetch("/api/admin/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "list" }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.error ? j.error : `ok · ${j.campaigns?.length ?? 0} campanha(s) na conta`);
  }
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <span className={`pill ${connected ? "ok" : "no"}`}>{connected ? "conectado" : "não conectado"}</span>
      <a className="go small" href="/api/admin/ads/connect">{connected ? "Reconectar Google Ads" : "Conectar Google Ads"}</a>
      <button className="go small" type="button" onClick={test} disabled={!connected} style={{ background: "var(--fg)", color: "var(--bg)" }}>Testar conexão</button>
      <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, wordBreak: "break-all" }}>{msg}</span>
    </div>
  );
}
