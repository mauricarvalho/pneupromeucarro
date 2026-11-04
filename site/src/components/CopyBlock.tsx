"use client";
import { useState } from "react";

/** Bloco de texto/código com botão de copiar. */
export default function CopyBlock({ text, label = "Copiar", code = false }: { text: string; label?: string; code?: boolean }) {
  const [ok, setOk] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); } catch { /* sem clipboard: o usuário seleciona o texto */ }
  }
  return (
    <div className={`copy-block${code ? " code" : ""}`}>
      <pre>{text}</pre>
      <button type="button" className="go small" onClick={copy}>{ok ? "Copiado ✓" : label}</button>
    </div>
  );
}
