import EmailTest from "./EmailTest";
export const dynamic = "force-dynamic";
export default function Email() {
  const key = !!process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM || "";
  return (
    <>
      <h1>E-mail</h1>
      <p className="muted">Envio transacional pelo Resend: confirmação e disparo dos alertas de preço. Por segurança a chave fica só nas variáveis da Vercel.</p>
      <section className="adm-sec">
        <ul className="adm-list">
          <li><span>RESEND_API_KEY</span><b><span className={`pill ${key ? "ok" : "no"}`}>{key ? "definida" : "ausente"}</span></b></li>
          <li><span>EMAIL_FROM</span><b>{from || <span className="pill no">ausente (padrão: alertas@pneupromeucarro.com.br)</span>}</b></li>
        </ul>
        <p className="muted">Passos: resend.com → Domains → adicionar pneupromeucarro.com.br → criar os registros DNS (SPF, DKIM, DMARC) no registro.br → API Keys → copiar para a Vercel → Redeploy. Depois, religar o formulário de alerta nas páginas (está desligado no código até isso existir).</p>
        <EmailTest />
      </section>
    </>
  );
}
