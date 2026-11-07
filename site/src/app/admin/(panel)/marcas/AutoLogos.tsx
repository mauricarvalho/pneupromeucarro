"use client";
import { useState } from "react";
import { normalizeLogoBlob } from "@/lib/logoCanvas";

/** Busca logos automaticamente, uma marca por vez, mostrando progresso. Só as sem logo (ou todas, com "refazer"). */
export default function AutoLogos({ slugs, missing }: { slugs: string[]; missing: string[] }) {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function run(list: string[]) {
    setBusy(true); setLog([]);
    let ok = 0;
    for (const slug of list) {
      setLog((l) => [...l, `${slug}: buscando…`]);
      let line = "";
      try {
        const c = await fetch("/api/admin/logo/candidates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) }).then((r) => r.json());
        const cands: { url: string; source: string; label: string; direct?: boolean }[] = c.candidates || [];
        let done = false;
        for (const cand of cands.slice(0, 3)) {
          const r = await fetch(`/api/admin/logo/preview?u=${encodeURIComponent(cand.url)}${cand.direct ? "&direct=1" : ""}`);
          if (!r.ok) continue;
          const png = await normalizeLogoBlob(await r.blob()).catch(() => null);
          if (!png) continue;
          const fd = new FormData(); fd.set("slug", slug); fd.set("file", new File([png], `${slug}.png`, { type: "image/png" }));
          const up = await fetch("/api/admin/logo?raw=1", { method: "POST", body: fd });
          if (up.ok) { line = `ok (${cand.source}: ${cand.label}, ${Math.round(png.size / 1024)} KB)`; done = true; ok++; break; }
          line = `upload ${up.status}: ${await up.text()}`;
        }
        if (!done && !line) line = cands.length ? "nenhum candidato carregou" : "nada encontrado";
      } catch (e) { line = String((e as Error).message); }
      setLog((l) => [...l.slice(0, -1), `${slug}: ${line}`]);
    }
    setLog((l) => [...l, `— ${ok}/${list.length} encontrados. Recarregue a página para ver; apague os que vierem errados (variante antiga, fundo).`]);
    setBusy(false);
  }
  return (
    <section className="adm-sec" style={{ marginBottom: 12 }}>
      <h2>Buscar logos automaticamente</h2>
      <p className="muted">Procura em Wikimedia Commons (SVG oficial), Brandfetch (se houver chave abaixo) e Clearbit. Marcas pequenas podem não ter logo público; confira o resultado antes de confiar.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="go small" type="button" disabled={busy || !missing.length} aria-busy={busy} onClick={() => run(missing)}>{busy ? "buscando…" : `Buscar as ${missing.length} sem logo`}</button>
        <button className="go small" type="button" disabled={busy} aria-busy={busy} style={{ background: "var(--fg)", color: "var(--bg)" }} onClick={() => confirm("Refazer todas substitui os logos já enviados. Continuar?") && run(slugs)}>Refazer todas ({slugs.length})</button>
      </div>
      {log.length ? <pre style={{ fontSize: 12, maxHeight: 260, overflow: "auto", margin: 0 }}>{log.join("\n")}</pre> : null}
    </section>
  );
}
