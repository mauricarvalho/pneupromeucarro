"use client";
import { useState } from "react";
export default function GoogleImagesTest() {
  const [msg, setMsg] = useState("");
  async function test() {
    setMsg("testando 'pirelli tyre logo'…");
    const r = await fetch("/api/admin/logo/candidates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: "pirelli", q: "pirelli tyre logo", label: "Pirelli" }) });
    const j = await r.json().catch(() => ({ candidates: [] }));
    const g = (j.candidates || []).filter((c: { source: string }) => c.source.startsWith("Google Imagens"));
    if (!g.length) { setMsg("o servidor não chamou o Google: chave ou cx vazios (salve os dois campos acima e teste de novo)."); return; }
    const err = g.find((c: { label: string }) => /^erro:/.test(c.label));
    setMsg(err ? `Google respondeu com erro — ${err.label.replace("erro: ", "")}` : g.length ? `ok: ${g.length} imagens do Google (ex.: ${g[0].source})` : "nenhum resultado do Google: chave/cx vazios ou mecanismo sem 'Pesquisa de imagens'.");
  }
  return <div><button className="go small" type="button" onClick={test}>Testar Google Imagens</button> <span className="muted" style={{ fontSize: 13 }}>{msg}</span></div>;
}
