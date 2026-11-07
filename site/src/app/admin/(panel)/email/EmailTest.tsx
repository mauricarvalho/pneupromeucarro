"use client";
import { useState } from "react";
/** Envia os e-mails reais (alerta e confirmação) com dados da 185/65 R15 para você ver o corpo como o visitante vê. */
export default function EmailTest() {
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(kind: string) {
    if (!to) { setMsg("informe o e-mail"); return; }
    setMsg("enviando…"); setBusy(true);
    const r = await fetch("/api/admin/email-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, kind }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok && j.sent ? `Enviado (${kind}). Confira a caixa de entrada (e o spam).` : j.error || "Falhou: veja RESEND_API_KEY e o domínio verificado."); setBusy(false);
  }
  return (
    <div>
      <div className="filters" style={{ position: "static", border: 0, padding: 0 }}>
        <label><span>Enviar para</span><input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="voce@exemplo.com" /></label>
      </div>
      <div className="adm-actions">
        <button className="go" type="button" disabled={busy} aria-busy={busy} onClick={() => send("alerta")}>Exemplo de alerta</button>
        <button className="go dark" type="button" disabled={busy} aria-busy={busy} onClick={() => send("confirmacao")}>Exemplo de confirmação</button>
        <button className="go ghost" type="button" disabled={busy} aria-busy={busy} onClick={() => send("teste")}>Teste simples</button>
      </div>
      {msg ? <p className="muted" style={{ margin: "8px 0 0" }}>{msg}</p> : null}
    </div>
  );
}
