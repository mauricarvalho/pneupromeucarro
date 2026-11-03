import { randomBytes } from "node:crypto";
import { upsertAlert } from "@/lib/db";
import { sendEmail, confirmHtml } from "@/lib/email";
import { parseTireSize } from "@/lib/tireSize";

export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

/** Cria/atualiza um alerta de preço e manda o e-mail de confirmação (double opt-in). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const size = parseTireSize(String(body.size || ""));
  const target = Number(body.target);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return Response.json({ error: "E-mail inválido." }, { status: 400 });
  if (!size) return Response.json({ error: "Medida inválida." }, { status: 400 });
  if (!(target >= 50 && target <= 5000)) return Response.json({ error: "Informe um valor entre R$ 50 e R$ 5.000 por pneu." }, { status: 400 });
  const token = randomBytes(16).toString("hex");
  const row = await upsertAlert(email, size.canonical, target, token);
  if (!row) return Response.json({ error: "Alertas indisponíveis no momento." }, { status: 503 });
  // Já confirmado antes (mesmo e-mail e medida): só atualiza o alvo, sem novo e-mail.
  if (row.confirmed_at) return Response.json({ ok: true, confirmed: true });
  const sent = await sendEmail(email, `Confirme o alerta de preço: pneu ${size.canonical}`, confirmHtml(SITE, size.canonical, target, row.token));
  return Response.json({ ok: true, confirmed: false, sent });
}
