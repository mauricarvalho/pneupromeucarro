// Envio por Resend (API REST, sem SDK). Sem RESEND_API_KEY, registra no log e segue: o alerta fica salvo e é enviado quando a chave existir.
const FROM = process.env.EMAIL_FROM || "Pneu pro Meu Carro <alertas@pneupromeucarro.com.br>";

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.warn("RESEND_API_KEY ausente; e-mail não enviado:", subject, to); return false; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html }),
  });
  if (!r.ok) console.warn("Resend", r.status, await r.text());
  return r.ok;
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function confirmHtml(site: string, size: string, target: number, token: string) {
  return `<p>Você pediu para ser avisado quando o pneu <b>${size}</b> ficar abaixo de <b>${brl(target)}</b> por pneu.</p>
<p><a href="${site}/alerta?c=${token}" style="background:#f2c400;color:#1c1f22;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:700">Confirmar alerta</a></p>
<p style="color:#666;font-size:13px">Se não foi você, ignore este e-mail. Nada será enviado sem a confirmação.</p>`;
}

export function dealHtml(site: string, size: string, min: number, slug: string, token: string) {
  return `<p>O pneu <b>${size}</b> está por <b>${brl(min)}</b> por pneu, abaixo do valor que você pediu.</p>
<p><a href="${site}/pneu/${slug}" style="background:#f2c400;color:#1c1f22;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:700">Ver as ofertas</a></p>
<p style="color:#666;font-size:13px">Avisamos no máximo uma vez por semana. <a href="${site}/alerta?d=${token}">Cancelar este alerta</a>.</p>`;
}
