import Link from "next/link";
import { confirmAlert, deleteAlert } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alerta de preço", robots: { index: false } };

/** Confirmação (?c=token) e cancelamento (?d=token) de alerta, pelos links do e-mail. */
export default async function AlertaPage({ searchParams }: { searchParams: Promise<{ c?: string; d?: string }> }) {
  const { c, d } = await searchParams;
  let title = "Link inválido", text = "Esse link não corresponde a nenhum alerta.";
  if (c) {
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
