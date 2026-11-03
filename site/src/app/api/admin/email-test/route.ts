import { sendEmail } from "@/lib/email";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const { to } = await req.json().catch(() => ({}));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to || ""))) return Response.json({ error: "E-mail inválido." }, { status: 400 });
  const sent = await sendEmail(to, "Teste: Pneu pro Meu Carro", "<p>Se você recebeu isto, o envio está funcionando.</p>");
  return Response.json({ sent });
}
