"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseTireSize } from "@/lib/tireSize";

/** Campo para digitar a medida como está na lateral do pneu (185/65 R15, 185 65 15, 18565r15…). */
export default function SizeSearch({ sizes }: { sizes: { canonical: string; slug: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = parseTireSize(v);
    const hit = p && sizes.find((s) => s.canonical === p.canonical);
    if (!hit) { setErr(p ? `Ainda não temos ${p.canonical}.` : "Digite no formato 185/65 R15."); return; }
    router.push(`/pneu/${hit.slug}`);
  }
  return (
    <form className="sizesearch" onSubmit={submit}>
      <input list="medidas" inputMode="numeric" placeholder="ou digite a medida: 185/65 R15" value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} aria-label="Medida do pneu" />
      <datalist id="medidas">{sizes.map((s) => <option key={s.slug} value={s.canonical} />)}</datalist>
      <button className="go" type="submit">Buscar</button>
      {err ? <p className="err">{err}</p> : null}
    </form>
  );
}
