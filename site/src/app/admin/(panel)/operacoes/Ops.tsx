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
      <div className="adm-op"><div><h2>Buscar anúncios agora</h2><p className="muted">Varre as medidas da base no Mercado Livre em rodízio (até ~40 s por execução; medidas sem anúncio vão primeiro), grava preços e histórico, limpa anúncios velhos e dispara alertas. Roda sozinho às 06:00 e às 18:00.</p></div><button className="go" onClick={() => run("crawl", "/api/cron/crawl-ml", "GET")}>Executar</button><span className="muted">{msg.crawl}</span></div>
      <div className="adm-op"><div><h2>Só medidas novas</h2><p className="muted">Busca anúncios apenas das medidas que ainda não têm nenhum (ex.: carros recém-adicionados). Execute algumas vezes até zerar.</p></div><button className="go dark" onClick={() => run("crawlNew", "/api/cron/crawl-ml?only=new", "GET")}>Executar</button><span className="muted">{msg.crawlNew}</span></div>
      <div className="adm-op"><div><h2>Unificar marcas</h2><p className="muted">Reclassifica a marca de todos os anúncios (Mercado Livre e lojas) pela mesma regra: a marca que aparece primeiro no título. Use quando aparecer marca repetida ou "Pneu" como marca; depois regenera as páginas sozinho.</p></div><button className="go dark" onClick={() => run("rebrand", "/api/admin/rebrand")}>Unificar</button><span className="muted">{msg.rebrand}</span></div>
      <div className="adm-op"><div><h2>Regenerar páginas</h2><p className="muted">Reconstrói home, medidas, carros e marcas com os dados atuais, sem redeploy. Use depois de um crawl ou de mudar configurações.</p></div><button className="go" onClick={() => run("reval", "/api/admin/revalidate")}>Regenerar</button><span className="muted">{msg.reval}</span></div>
    </div>
  );
}
