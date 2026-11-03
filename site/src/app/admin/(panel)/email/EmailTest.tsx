"use client";
import { useState } from "react";
export default function EmailTest() {
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault(); setMsg("enviando…");
    const r = await fetch("/api/admin/email-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok && j.sent ? "Enviado. Confira a caixa de entrada (e o spam)." : j.error || "Falhou: veja RESEND_API_KEY e o domínio verificado.");
  }
  return <form onSubmit={send} className="filters" style={{ position: "static", border: 0, padding: 0 }}><label><span>Enviar teste para</span><input type="email" value={to} onChange={(e) => setTo(e.target.value)} required style={{ font: "inherit", padding: "8px 10px", border: "1px solid var(--line-strong)", borderRadius: 6 }} /></label><button className="go" type="submit">Enviar</button><span className="muted">{msg}</span></form>;
}
