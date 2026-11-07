"use client";
import { useState } from "react";

/** Formulário de alerta: e-mail + preço-alvo por pneu. Sugere 10% abaixo do menor preço atual. */
export default function PriceAlert({ size, min }: { size: string; min?: number }) {
  const [email, setEmail] = useState("");
  const [target, setTarget] = useState(min ? Math.round(min * 0.9) : 300);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, size, target }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setState("error"); setMsg(j.error || "Não deu certo. Tente de novo."); return; }
    setState("done");
    setMsg(j.confirmed ? "Alerta atualizado." : j.sent ? "Enviamos um e-mail para confirmar. Sem a confirmação, nada é enviado." : "Alerta salvo. A confirmação por e-mail chega em breve.");
  }
  return (
    <form className="alert" onSubmit={submit}>
      <h2>Avise quando {size} baixar</h2>
      <p className="muted">Um e-mail quando algum anúncio ficar abaixo do valor que você escolher. No máximo um por semana; cancela com um clique.</p>
      <div className="row">
        <label><span>Abaixo de (por pneu)</span><span className="money"><i>R$</i><input type="number" min={50} max={5000} step={5} value={target} onChange={(e) => setTarget(+e.target.value)} required /></span></label>
        <label><span>Seu e-mail</span><input type="email" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <button className="go" type="submit" disabled={state === "busy"} aria-busy={state === "busy"}>{state === "busy" ? "Enviando" : "Criar alerta"}</button>
      </div>
      {msg ? <p className={state === "error" ? "err" : "ok"}>{msg}</p> : null}
      <p className="fine">Usamos o e-mail só para este alerta. <a href="/privacidade">Privacidade</a>.</p>
    </form>
  );
}
