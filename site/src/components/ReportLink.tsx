"use client";
import { useState } from "react";

const REASONS: [string, string][] = [["preco", "o preço na loja é diferente"], ["quantidade", "é kit/unidade, não o que está escrito"], ["fora", "anúncio fora do ar / sem estoque"], ["medida", "não é esta medida"], ["outro", "outro problema"]];

/** "Algo errado?" discreto em cada anúncio: abre um mini-formulário e envia para a curadoria. */
export default function ReportLink({ itemId, size }: { itemId: string; size: string }) {
  const [open, setOpen] = useState(false); const [reason, setReason] = useState("preco"); const [note, setNote] = useState(""); const [state, setState] = useState<"" | "sending" | "ok" | "err">("");
  async function send(e: React.FormEvent) {
    e.preventDefault(); setState("sending");
    const r = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: itemId, size, reason, note }) });
    setState(r.ok ? "ok" : "err");
  }
  if (state === "ok") return <span className="report-done">Obrigado! Vamos conferir.</span>;
  return (
    <span className="report">
      <button type="button" className="lnk" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}>{open ? "cancelar" : "algo errado?"}</button>
      {open ? (
        <form className="report-form" onSubmit={send} onClick={(e) => e.stopPropagation()}>
          <select value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="detalhe (opcional): ex. na loja está R$ 480" maxLength={300} />
          <input name="hp" tabIndex={-1} autoComplete="off" style={{ display: "none" }} />
          <button type="submit" className="go small" disabled={state === "sending"} aria-busy={state === "sending"}>{state === "sending" ? "enviando…" : "Enviar"}</button>
          {state === "err" ? <small className="bad">Não deu; tente de novo mais tarde.</small> : null}
        </form>
      ) : null}
    </span>
  );
}
