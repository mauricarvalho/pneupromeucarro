"use client";
import { useState } from "react";
/** Testa a chave de verdade: uma chamada mínima ao provedor e mostra a resposta ou o erro (401 chave errada, 402/429 sem crédito). */
export default function AiTest() {
  const [msg, setMsg] = useState("");
  async function test() { setMsg("testando…"); const r = await fetch("/api/admin/ai-test", { method: "POST" }); setMsg(await r.text()); }
  return <p className="muted" style={{ display: "flex", gap: 10, alignItems: "center", margin: 0 }}><button type="button" className="go small" onClick={test}>Testar conexão</button><span>{msg}</span></p>;
}
