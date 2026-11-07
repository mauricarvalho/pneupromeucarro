"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
/** Recarrega os dados da página (server component) sem perder a posição; mostra a hora da última atualização. */
export default function Refresh({ at }: { at: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <span className="refresh">
      <span className="muted">atualizado às {at}</span>
      <button type="button" className="go small" disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); router.refresh(); setTimeout(() => setBusy(false), 1500); }}>{busy ? "atualizando…" : "Atualizar"}</button>
    </span>
  );
}
