"use client";
import { useState } from "react";
export default function LomadeeTest() {
  const [msg, setMsg] = useState("");
  async function test() {
    setMsg("buscando 185/65 R15…");
    const r = await fetch("/api/admin/lomadee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: "185-65-r15" }) });
    setMsg(JSON.stringify(await r.json().catch(() => ({})), null, 0).slice(0, 900));
  }
  return <div><button className="go small" type="button" onClick={test}>Testar Lomadee (185/65 R15)</button> <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, wordBreak: "break-all" }}>{msg}</span></div>;
}
