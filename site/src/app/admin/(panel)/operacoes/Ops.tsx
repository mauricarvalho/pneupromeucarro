"use client";
import { useState } from "react";

export default function Ops() {
  const [msg, setMsg] = useState<Record<string, string>>({});
  async function run(key: string, url: string, method = "POST") {
    setMsg((m) => ({ ...m, [key]: "executando…" }));
    const r = await fetch(url, { method });
    const j = await r.json().catch(() => ({}));
    setMsg((m) => ({ ...m, [key]: r.ok ? JSON.stringify(j.totals || j).slice(0, 300) : `Erro ${r.status}` }));
  }
  return (
    <div className="adm-ops">
      <div className="adm-op"><div><h2>Buscar anúncios agora</h2><p className="muted">Varre as 50 medidas no Mercado Livre (até 1 min), grava preços e histórico, limpa anúncios velhos e dispara alertas. Roda sozinho todo dia às 06:00.</p></div><button className="go" onClick={() => run("crawl", "/api/cron/crawl-ml", "GET")}>Executar</button><span className="muted">{msg.crawl}</span></div>
      <div className="adm-op"><div><h2>Regenerar páginas</h2><p className="muted">Reconstrói home, medidas, carros e marcas com os dados atuais, sem redeploy. Use depois de um crawl ou de mudar configurações.</p></div><button className="go" onClick={() => run("reval", "/api/admin/revalidate")}>Regenerar</button><span className="muted">{msg.reval}</span></div>
    </div>
  );
}
