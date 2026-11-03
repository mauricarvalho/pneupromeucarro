"use client";
import { useState } from "react";
export default function GoogleTest() {
  const [msg, setMsg] = useState("");
  async function test() {
    setMsg("testando…");
    const r = await fetch("/api/admin/google", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMsg(JSON.stringify(j).slice(0, 600));
  }
  return <div><button className="go small" type="button" onClick={test}>Testar conexão</button> <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, wordBreak: "break-all" }}>{msg}</span></div>;
}
