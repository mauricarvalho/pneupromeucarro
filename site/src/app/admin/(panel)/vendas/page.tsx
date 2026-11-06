import Link from "next/link";
import Refresh from "../Refresh";
import { getLomadeeConfig, lomadeeOrders } from "@/lib/lomadee";
import { clickStats } from "@/lib/db";
export const dynamic = "force-dynamic";
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const day = (d: Date) => d.toISOString().slice(0, 10);
const STATUS: Record<string, string> = { pending: "pendente", approved: "aprovada", rejected: "recusada", repproved: "recusada" };

/** Vendas e comissões nos programas de afiliado. Lomadee vem da API (orders:read); o Mercado Livre não tem API para afiliados,
 *  então mostramos nossos cliques para o ML e o link do painel oficial. */
export default async function Vendas({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const sp = await searchParams; const days = Math.min(365, Math.max(1, Number(sp.dias) || 30));
  const to = new Date(), from = new Date(Date.now() - days * 864e5);
  const cfg = await getLomadeeConfig();
  const [lm, ck] = await Promise.all([lomadeeOrders(cfg, day(from), day(to)), clickStats(days).catch(() => null)]);
  const mlClicks = ck?.byStore.filter((s) => /mercado/i.test(s.k)).reduce((a, s) => a + s.n, 0) ?? 0;
  const lmClicks = ck?.byStore.filter((s) => !/mercado/i.test(s.k)).reduce((a, s) => a + s.n, 0) ?? 0;
  const appr = lm.byStatus.approved || { n: 0, value: 0, commission: 0 }, pend = lm.byStatus.pending || { n: 0, value: 0, commission: 0 };
  return (
    <>
      <div className="h1row"><h1>Vendas e comissões</h1><Refresh at={new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })} /></div>
      <p className="muted">Período: {[7, 30, 90, 365].map((d) => <Link key={d} href={`?dias=${d}`} className={`pill ${d === days ? "ok" : ""}`} style={{ marginRight: 6 }}>{d} dias</Link>)}</p>

      <section className="adm-sec">
        <h2>Mercado Livre (Mercado Afiliados)</h2>
        <div className="adm-cards">
          <div><b>{mlClicks}</b><span>cliques nossos para o ML em {days} dias</span></div>
          <div><b>—</b><span>vendas e comissões: só no painel oficial</span></div>
        </div>
        <p className="muted">O programa de afiliados do Mercado Livre não oferece API de relatórios; cliques, vendas e ganhos ficam em <a href="https://www.mercadolivre.com.br/afiliados/dashboard" target="_blank" rel="noopener">mercadolivre.com.br/afiliados → Dashboard</a> (atualiza em ~24 h, comissão confirmada após o prazo de devolução). Compare os cliques de lá com os nossos: se o ML contar bem menos, o link está perdendo a atribuição.</p>
      </section>

      <section className="adm-sec">
        <h2>Lomadee (lojas parceiras)</h2>
        {lm.error ? <p className="muted">Não foi possível ler os pedidos: <b>{lm.error}</b>. A chave fica em <Link href="/admin/afiliados">Afiliados → Lomadee</Link>.</p> : (
          <>
            <div className="adm-cards">
              <div><b>{lmClicks}</b><span>cliques nossos para as lojas</span></div>
              <div><b>{lm.total}</b><span>pedidos no período</span></div>
              <div><b>{brl(appr.commission)}</b><span>comissão aprovada ({appr.n})</span></div>
              <div><b>{brl(pend.commission)}</b><span>comissão pendente ({pend.n})</span></div>
              <div><b>{brl(appr.value + pend.value)}</b><span>valor vendido (aprovado + pendente)</span></div>
            </div>
            {lm.orders.length ? (
              <div className="tablewrap"><table className="adm-table"><thead><tr><th>Data</th><th>Loja</th><th>Produto</th><th>Valor</th><th>Comissão</th><th>Status</th></tr></thead><tbody>
                {lm.orders.slice(0, 100).map((o) => <tr key={o.id}><td>{new Date(o.createdAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td><td>{lm.stores[o.organizationId || ""] || o.organizationId || "—"}</td><td>{(o.items || []).map((i) => i.name).filter(Boolean).join("; ").slice(0, 80) || "—"}</td><td>{brl(Number(o.value) || 0)}</td><td>{brl(Number(o.commission) || 0)}</td><td><span className={`pill ${/approved/.test(o.commissionStatus || o.status) ? "ok" : /reject|reprov/.test(o.commissionStatus || o.status) ? "no" : ""}`}>{STATUS[(o.commissionStatus || o.status || "").toLowerCase()] || o.status}</span></td></tr>)}
              </tbody></table></div>
            ) : <p className="muted">Nenhum pedido rastreado nos últimos {days} dias. Pedidos aparecem aqui horas depois da compra, com status pendente até a loja confirmar.</p>}
          </>
        )}
      </section>
    </>
  );
}
