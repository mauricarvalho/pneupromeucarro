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
const brl2 = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Moldura comum: cabeçalho preto com a marca, miolo branco, rodapé cinza. Inline CSS (clientes de e-mail não leem <style>). */
function shell(site: string, body: string, foot: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:0;background:#f3f3ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c1f22">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f3ef;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%">
<tr><td style="background:#111;color:#fff;padding:16px 22px;border-radius:12px 12px 0 0;font-weight:800;font-size:18px;letter-spacing:.2px">
<a href="${site}" style="color:#fff;text-decoration:none">PNEU PRO MEU CARRO</a></td></tr>
<tr><td style="background:#fff;padding:26px 22px;border:1px solid #e4e4df;border-top:0">${body}</td></tr>
<tr><td style="padding:14px 22px;color:#777;font-size:12px;line-height:1.5;border:1px solid #e4e4df;border-top:0;border-radius:0 0 12px 12px;background:#fafaf7">${foot}</td></tr>
</table></td></tr></table></body></html>`;
}
const btn = (href: string, label: string) => `<a href="${href}" style="display:inline-block;background:#ff6a00;color:#111;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:800;font-size:15px">${label}</a>`;

export function confirmHtml(site: string, size: string, target: number, token: string) {
  return shell(site,
    `<h1 style="margin:0 0 10px;font-size:22px">Confirme o alerta de ${size}</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.5">Você pediu para ser avisado quando algum pneu <b>${size}</b> ficar abaixo de <b>${brl(target)}</b> por pneu. Confirme para começarmos a acompanhar.</p>
<p style="margin:0 0 18px">${btn(`${site}/alerta?c=${token}`, "Confirmar alerta")}</p>
<p style="margin:0;color:#666;font-size:13px">Se não foi você, ignore este e-mail: nada será enviado sem a confirmação.</p>`,
    `Você recebeu este e-mail porque alguém pediu um alerta de preço em ${site.replace(/^https?:\/\//, "")}. <a href="${site}/privacidade" style="color:#777">Privacidade</a>`);
}

export type DealExtra = { brand?: string | null; model?: string | null; seller?: string | null; avg?: number | null; n?: number | null };
export function dealHtml(site: string, size: string, min: number, slug: string, token: string, x: DealExtra = {}) {
  const what = [x.brand, x.model].filter(Boolean).join(" ");
  const diff = x.avg && x.avg > min ? x.avg - min : 0;
  return shell(site,
    `<p style="margin:0 0 4px;color:#ff6a00;font-weight:800;font-size:12px;letter-spacing:.6px;text-transform:uppercase">Baixou o preço que você pediu</p>
<h1 style="margin:0 0 14px;font-size:22px">Pneu ${size} por <span style="white-space:nowrap">${brl2(min)}</span></h1>
<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;background:#f3f3ef;border-radius:10px;margin:0 0 18px"><tr>
<td style="padding:16px 18px;font-size:15px;line-height:1.5">
<div style="font-size:30px;font-weight:900;color:#111;line-height:1.1">${brl2(min)} <span style="font-size:13px;font-weight:600;color:#666;white-space:nowrap">por pneu</span></div>
<div style="margin-top:2px;color:#666;font-size:13px">jogo de 4: <b style="color:#111">${brl2(min * 4)}</b></div>
${what ? `<div style="margin-top:6px"><b>${what}</b>${x.seller ? ` · ${x.seller}` : ""}</div>` : ""}
${diff > 1 ? `<div style="margin-top:4px;color:#1a7f37;font-weight:700">${brl2(diff)} abaixo da média dos últimos 30 dias</div>` : ""}
${x.n ? `<div style="margin-top:4px;color:#666;font-size:13px">${x.n} anúncios comparados nesta medida</div>` : ""}
</td></tr></table>
<p style="margin:0 0 18px">${btn(`${site}/pneu/${slug}?utm_source=alerta&utm_medium=email`, "Ver as ofertas de " + size)}</p>
<p style="margin:0;color:#666;font-size:13px;line-height:1.5">Preço e frete são da loja e podem mudar; o link leva ao anúncio. Ganhamos comissão da loja, o seu preço não muda.</p>`,
    `Avisamos no máximo uma vez por semana por medida. <a href="${site}/alerta?d=${token}" style="color:#777">Cancelar este alerta</a> · <a href="${site}/privacidade" style="color:#777">Privacidade</a>`);
}
