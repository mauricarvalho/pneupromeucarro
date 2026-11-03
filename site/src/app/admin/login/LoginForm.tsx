"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function Form() {
  const router = useRouter();
  const sp = useSearchParams();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || `Erro ${r.status}`); return; }
    router.replace(sp.get("next") || "/admin");
  }
  return (
    <form className="alert" onSubmit={submit}>
      <label style={{ display: "grid", gap: 4 }}><span className="muted">Senha</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus /></label>
      <button className="go" type="submit" disabled={busy}>{busy ? "Entrando" : "Entrar"}</button>
      {err ? <p className="err">{err}</p> : null}
    </form>
  );
}
export default function LoginForm() { return <Suspense><Form /></Suspense>; }
