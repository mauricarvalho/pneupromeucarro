import EmailTest from "./EmailTest";
import { alertStats } from "@/lib/db";
export const dynamic = "force-dynamic";
const dt = (s: string | null) => s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
export default async function Email() {
  const key = !!process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM || "";
  const al = await alertStats().catch(() => ({ total: 0, confirmed: 0, pending: 0, notified: 0, week: 0, recent: [], bySize: [] }));
  return (
    <>
      <h1>Alertas de preço (e-mail)</h1>
      <p className="muted">Envio transacional pelo Resend: confirmação e disparo dos alertas de preço. A chave fica só nas variáveis da Vercel.</p>
      <div className="adm-cards">
        <div><b>{al.total}</b><span>alertas cadastrados</span></div>
        <div><b>{al.confirmed}</b><span>confirmados (recebem aviso)</span></div>
        <div><b>{al.pending}</b><span>aguardando confirmação</span></div>
        <div><b>{al.notified}</b><span>já avisados ao menos 1 vez</span></div>
        <div><b>{al.week}</b><span>novos nos últimos 7 dias</span></div>
      </div>
      <section className="adm-sec">
        <h2>Últimos cadastros</h2>
        {al.recent.length ? (
          <div className="tablewrap"><table className="adm-table">
            <thead><tr><th>Quando</th><th>E-mail</th><th>Medida</th><th>Abaixo de</th><th>Estado</th></tr></thead>
            <tbody>{al.recent.map((a) => (
              <tr key={a.id}><td>{dt(a.created_at)}</td><td>{a.email}</td><td>{a.size}</td><td>R$ {Number(a.target).toFixed(0)}</td>
                <td>{a.notified_at ? <span className="pill ok">avisado {dt(a.notified_at)}</span> : a.confirmed_at ? <span className="pill ok">confirmado</span> : <span className="pill no">pendente</span>}</td></tr>
            ))}</tbody>
          </table></div>
        ) : <p className="muted">Nenhum alerta ainda. O formulário aparece em todas as páginas de medida quando a chave do Resend está definida.</p>}
        {al.bySize.length ? <p className="muted" style={{ marginTop: 8 }}>Medidas mais pedidas: {al.bySize.map((b) => `${b.size} (${b.n})`).join(" · ")}</p> : null}
      </section>
      <section className="adm-sec">
        <h2>Configuração e testes</h2>
        <ul className="adm-list">
          <li><span>RESEND_API_KEY</span><b><span className={`pill ${key ? "ok" : "no"}`}>{key ? "definida" : "ausente"}</span></b></li>
          <li><span>EMAIL_FROM</span><b>{from || <span className="pill no">ausente (padrão: alertas@pneupromeucarro.com.br)</span>}</b></li>
        </ul>
        <p className="muted">Os exemplos usam dados reais da 185/65 R15 e links de demonstração (não confirmam nem cancelam nada).</p>
        <EmailTest />
      </section>
    </>
  );
}
