import Link from "next/link";
import Refresh from "./Refresh";
import { inventoryStats, lastCrawlRuns, getSetting, getAffiliateLinks, pendingMlItems, alertStats, clickStats } from "@/lib/db";
import { getAffiliateConfig } from "@/lib/affiliate";
import { brandSummaries } from "@/lib/brands";
import { allSizes } from "@/lib/vehicles";
import { getGoogleConfig, gscReport, ga4Report } from "@/lib/google";

export const dynamic = "force-dynamic";

/** Variáveis da Vercel e para que servem (aparece no hover da pílula). `opt` = o site funciona sem ela. */
const ENV: { k: string; why: string; opt?: boolean }[] = [
  { k: "DATABASE_URL", why: "Neon Postgres: anúncios, histórico, alertas, cliques." },
  { k: "ADMIN_TOKEN", why: "Token do admin (?token=) e das chamadas internas." },
  { k: "ADMIN_PASSWORD", why: "Senha do login do admin." },
  { k: "MELI_APP_ID", why: "App do Mercado Livre (busca de anúncios)." },
  { k: "MELI_SECRET", why: "Segredo do app do Mercado Livre." },
  { k: "SITE_URL", why: "URL canônica usada em e-mails, sitemap e redirect." },
  { k: "CRON_SECRET", why: "Sem ela o cron da Vercel (06:00/18:00) chega sem autenticação e recebe 401: o crawl automático NÃO roda. Qualquer string aleatória de 32+ caracteres." },
  { k: "RESEND_API_KEY", why: "Envio dos alertas de preço." },
  { k: "EMAIL_FROM", why: "Remetente dos alertas." },
  { k: "REDIRECT_TO_SITE_URL", why: "=1 redireciona *.vercel.app para o domínio (evita conteúdo duplicado no Google). Opcional.", opt: true },
  { k: "REDIRECT_WWW_TO_APEX", why: "=1 redireciona www.pneupromeucarro.com.br para o domínio sem www. Sem isso (ou sem o redirect em Vercel → Domains) o Google indexa os dois como sites diferentes e mostra o favicon antigo. Opcional se o redirect estiver feito na Vercel.", opt: true },
];

export default async function Painel() {
  const [inv, runs, cfg, brands, linked, pending] = await Promise.all([inventoryStats(), lastCrawlRuns(5), getAffiliateConfig(), brandSummaries().catch(() => []), getAffiliateLinks("mercadolivre"), pendingMlItems(2000)]);
  const ck = await clickStats(7).catch(() => ({ today: 0, d7: 0, d30: 0, total: 0 }));
  const al = await alertStats().catch(() => ({ total: 0, confirmed: 0, pending: 0, notified: 0, week: 0, recent: [], bySize: [] }));
  const mlUser = await getSetting("ml_user_id");
  const mlExpires = Number((await getSetting("ml_expires_at")) || 0);
  const last = runs[0];
  const g = await getGoogleConfig();
  const [gsc, ga] = await Promise.all([gscReport(g).catch((e) => ({ error: String(e.message) })), ga4Report(g).catch((e) => ({ error: String(e.message) }))]);
  const sizes = allSizes();
  const bySize = new Map<string, number>();
  for (const p of pending) bySize.set(p.size, (bySize.get(p.size) || 0) + 1);
  return (
    <>
      <div className="h1row"><h1>Painel</h1><Refresh at={new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })} /></div>
      <div className="adm-cards">
        <div><b>{inv.priced}</b><span>anúncios no site (com link)</span></div>
        <div><b>{inv.items - inv.priced}</b><span>na fila, sem link</span></div>
        <div><b>{inv.products}</b><span>pneus distintos</span></div>
        <div><b>{inv.sellers}</b><span>vendedores</span></div>
        <div><b>{inv.sizes}/{sizes.length}</b><span>medidas com oferta</span></div>
        <div><b>{brands.length}</b><span>marcas (2+ medidas)</span></div>
        <div><b>{Object.keys(linked).length}</b><span>links meli.la</span></div>
        <div><b>{ck.d7}</b><span><Link href="/admin/cliques">cliques nas ofertas</Link> em 7 dias · {ck.today} hoje</span></div>
        <div><b>{al.confirmed}</b><span><Link href="/admin/email">alertas de preço</Link> confirmados{al.pending ? ` · ${al.pending} aguardando confirmação` : ""}{al.week ? ` · ${al.week} esta semana` : ""}</span></div>
      </div>

      <section className="adm-sec">
        <h2>Saúde</h2>
        <ul className="adm-list">
          <li><span>Mercado Livre</span><b>{mlUser ? `autorizado (usuário ${mlUser}); token ${Date.now() < mlExpires ? `válido até ${new Date(mlExpires).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}` : "vencido, renova sozinho no próximo uso"}` : "não autorizado"}</b></li>
          <li><span>Link de afiliado</span><b>{Object.keys(linked).length} anúncios com link meli.la; <span className={pending.length ? "pill no" : "pill ok"}>{pending.length} sem link (não geram comissão)</span> <Link href="/admin/links">gerar</Link></b></li>
          <li><span>Último crawl</span><b>{last ? `${new Date(last.started_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}: ${last.items} anúncios, ${last.priced} com preço, ${last.purged} limpos, ${last.errors} erros` : "nenhum registrado ainda"}</b></li>
          <li><span>Variáveis</span><b>{ENV.map(({ k, why, opt }) => <span key={k} title={why} className={`pill ${process.env[k] ? "ok" : opt ? "" : "no"}`}>{k}</span>)}<span className="muted" style={{ display: "block", fontWeight: 400, marginTop: 4 }}>Passe o mouse para ver o que cada uma faz; cinza = opcional.</span></b></li>
          {!process.env.CRON_SECRET ? <li><span>⚠ Cron</span><b>CRON_SECRET não definida: o crawl agendado das 06:00/18:00 é recusado (401) e os preços só atualizam quando você clica em Atualizar tudo. Defina na Vercel (Settings → Environment Variables) e faça redeploy.</b></li> : null}
        </ul>
      </section>

      <section className="adm-sec">
        <h2>Google, últimos 28 dias</h2>
        <p className="muted" style={{ marginTop: -4 }}>Dados do Google chegam com atraso: Search Console 2–3 dias, Analytics até 24 h. Para ver cliques em tempo real use <Link href="/admin/cliques">Cliques nas ofertas</Link>.</p>
        {!g.sa ? <p className="muted">Configure a conta de serviço em <Link href="/admin/google">Google</Link> para ver Search Console e GA4 aqui.</p> : null}
        {gsc && "error" in gsc ? <p className="muted">Search Console: {gsc.error}</p> : gsc ? (
          <>
            <h3 style={{ margin: "8px 0 4px", fontSize: 14 }}>Search Console — busca orgânica do Google</h3>
            <div className="adm-cards"><div><b>{gsc.totals.clicks}</b><span>cliques na busca</span></div><div><b>{gsc.totals.impressions}</b><span>impressões</span></div><div><b>{(gsc.totals.ctr * 100).toFixed(1)}%</b><span>CTR</span></div><div><b>{gsc.totals.position.toFixed(1)}</b><span>posição média</span></div></div>
            {gsc.queries.length ? <div className="tablewrap"><table><thead><tr><th>Consulta</th><th>Cliques</th><th>Impressões</th><th>Posição</th></tr></thead><tbody>{gsc.queries.map((q) => <tr key={q.keys[0]}><td>{q.keys[0]}</td><td>{q.clicks}</td><td>{q.impressions}</td><td>{q.position.toFixed(1)}</td></tr>)}</tbody></table></div> : <p className="muted">Ainda sem impressões na busca: o site é recente e o Google leva semanas para começar a exibi-lo. Isso não é erro.</p>}
          </>
        ) : null}
        {ga && "error" in ga ? <p className="muted">GA4: {ga.error}</p> : ga ? (
          <>
            <h3 style={{ margin: "14px 0 4px", fontSize: 14 }}>Google Analytics — visitas ao site</h3>
            <div className="adm-cards"><div><b>{ga.rows.reduce((a, r) => a + r.sessions, 0)}</b><span>sessões</span></div><div><b>{ga.rows.reduce((a, r) => a + r.users, 0)}</b><span>usuários</span></div><div><b>{ga.offerClicks}</b><span>cliques em oferta (medidos pelo GA; bloqueadores escondem parte)</span></div></div>
            <p className="muted">Por canal: {ga.rows.map((r) => `${r.channel} ${r.sessions}`).join(", ")}</p>
          </>
        ) : null}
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
