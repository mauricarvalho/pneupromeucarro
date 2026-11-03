import Link from "next/link";
import { inventoryStats, lastCrawlRuns, getSetting, getAffiliateLinks, pendingMlItems } from "@/lib/db";
import { getAffiliateConfig } from "@/lib/affiliate";
import { brandSummaries } from "@/lib/brands";
import { allSizes } from "@/lib/vehicles";

export const dynamic = "force-dynamic";

const ENV = ["DATABASE_URL", "ADMIN_TOKEN", "ADMIN_PASSWORD", "MELI_APP_ID", "MELI_SECRET", "SITE_URL", "CRON_SECRET", "RESEND_API_KEY", "EMAIL_FROM", "REDIRECT_TO_SITE_URL"];

export default async function Painel() {
  const [inv, runs, cfg, brands, linked, pending] = await Promise.all([inventoryStats(), lastCrawlRuns(5), getAffiliateConfig(), brandSummaries().catch(() => []), getAffiliateLinks("mercadolivre"), pendingMlItems(2000)]);
  const mlUser = await getSetting("ml_user_id");
  const mlExpires = Number((await getSetting("ml_expires_at")) || 0);
  const last = runs[0];
  const sizes = allSizes();
  const bySize = new Map<string, number>();
  for (const p of pending) bySize.set(p.size, (bySize.get(p.size) || 0) + 1);
  return (
    <>
      <h1>Painel</h1>
      <div className="adm-cards">
        <div><b>{inv.items}</b><span>anúncios com preço</span></div>
        <div><b>{inv.products}</b><span>pneus distintos</span></div>
        <div><b>{inv.sellers}</b><span>vendedores</span></div>
        <div><b>{inv.sizes}/{sizes.length}</b><span>medidas com oferta</span></div>
        <div><b>{brands.length}</b><span>marcas (2+ medidas)</span></div>
        <div><b>{Object.keys(linked).length}</b><span>links meli.la</span></div>
      </div>

      <section className="adm-sec">
        <h2>Saúde</h2>
        <ul className="adm-list">
          <li><span>Mercado Livre</span><b>{mlUser ? `autorizado (usuário ${mlUser})${Date.now() < mlExpires ? "" : ", token a renovar"}` : "não autorizado"}</b></li>
          <li><span>Link de afiliado</span><b>{cfg.mlTool ? `direto (matt_tool ${cfg.mlTool}, ${cfg.mlWord})` : "meli.la / sem atribuição"}</b></li>
          <li><span>Último crawl</span><b>{last ? `${new Date(last.started_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}: ${last.items} anúncios, ${last.priced} com preço, ${last.purged} limpos, ${last.errors} erros` : "nenhum registrado ainda"}</b></li>
          <li><span>Variáveis</span><b>{ENV.map((k) => <span key={k} className={`pill ${process.env[k] ? "ok" : "no"}`}>{k}</span>)}</b></li>
        </ul>
      </section>

      <section className="adm-sec">
        <h2>Medidas com pouca oferta</h2>
        <p className="muted">Medidas da base com menos de 8 anúncios com preço. O crawl pagina mais fundo nelas, mas pode não haver mais no catálogo.</p>
        <p className="years">{sizes.filter((s) => (bySize.get(s.canonical) || 0) < 8).map((s) => <Link key={s.slug} href={`/pneu/${s.slug}`}>{s.canonical} ({bySize.get(s.canonical) || 0})</Link>)}</p>
      </section>

      <section className="adm-sec">
        <h2>Execuções recentes</h2>
        <div className="tablewrap"><table><thead><tr><th>Início</th><th>Duração</th><th>Anúncios</th><th>Com preço</th><th>Limpos</th><th>Erros</th></tr></thead>
          <tbody>{runs.map((r) => <tr key={r.id}><td>{new Date(r.started_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</td><td>{Math.round((new Date(r.finished_at).getTime() - new Date(r.started_at).getTime()) / 1000)} s</td><td>{r.items}</td><td>{r.priced}</td><td>{r.purged}</td><td>{r.errors}</td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}
