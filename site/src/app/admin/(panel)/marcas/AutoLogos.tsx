"use client";
import { useState } from "react";

/** Busca logos automaticamente, uma marca por vez, mostrando progresso. Só as sem logo (ou todas, com "refazer"). */
export default function AutoLogos({ slugs, missing }: { slugs: string[]; missing: string[] }) {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function run(list: string[]) {
    setBusy(true); setLog([]);
    let ok = 0;
    for (const slug of list) {
      setLog((l) => [...l, `${slug}: buscando…`]);
      const r = await fetch("/api/admin/logo/fetch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) });
      const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
      if (j.ok) ok++;
      setLog((l) => [...l.slice(0, -1), `${slug}: ${j.ok ? `ok (${j.source}, ${Math.round(j.bytes / 1024)} KB)` : j.error}`]);
    }
    setLog((l) => [...l, `— ${ok}/${list.length} encontrados. Recarregue a página para ver; apague os que vierem errados (variante antiga, fundo).`]);
    setBusy(false);
  }
  return (
    <section className="adm-sec" style={{ marginBottom: 12 }}>
      <h2>Buscar logos automaticamente</h2>
      <p className="muted">Procura em Wikimedia Commons (SVG oficial), Brandfetch (se houver chave abaixo) e Clearbit. Marcas pequenas podem não ter logo público; confira o resultado antes de confiar.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="go small" type="button" disabled={busy || !missing.length} onClick={() => run(missing)}>{busy ? "buscando…" : `Buscar as ${missing.length} sem logo`}</button>
        <button className="go small" type="button" disabled={busy} style={{ background: "var(--fg)", color: "var(--bg)" }} onClick={() => confirm("Refazer todas substitui os logos já enviados. Continuar?") && run(slugs)}>Refazer todas ({slugs.length})</button>
      </div>
      {log.length ? <pre style={{ fontSize: 12, maxHeight: 260, overflow: "auto", margin: 0 }}>{log.join("\n")}</pre> : null}
    </section>
  );
}
