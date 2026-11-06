import Link from "next/link";
import { confirmAlert, deleteAlert } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alerta de preço", robots: { index: false } };

/** Confirmação (?c=token) e cancelamento (?d=token) de alerta, pelos links do e-mail. */
export default async function AlertaPage({ searchParams }: { searchParams: Promise<{ c?: string; d?: string }> }) {
  const { c, d } = await searchParams;
  let title = "Link inválido", text = "Esse link não corresponde a nenhum alerta. Se você já confirmou antes, está tudo certo; se o alerta tem mais de 30 dias sem confirmação, cadastre de novo.";
  if (c === "exemplo" || d === "exemplo") { title = "Isto é um e-mail de exemplo"; text = c ? "Num alerta real, este botão confirmaria o seu cadastro e os avisos começariam. O exemplo foi enviado pelo painel do site só para mostrar o layout." : "Num alerta real, este link cancelaria o alerta em um clique."; }
  else if (c) {
    const row = await confirmAlert(c);
    if (row) { title = "Alerta confirmado"; text = `Avisamos quando o pneu ${row.size} ficar abaixo de R$ ${Number(row.target).toFixed(0)} por pneu, no máximo uma vez por semana.`; }
  } else if (d) {
    await deleteAlert(d);
    title = "Alerta cancelado"; text = "Você não receberá mais avisos desse alerta.";
  }
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)" }}>{title}</h1>
      <p>{text}</p>
      <p><Link href="/">Voltar ao início</Link></p>
    </div></main>
  );
}
