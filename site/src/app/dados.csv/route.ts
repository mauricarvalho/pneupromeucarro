import { marketReport } from "@/lib/marketReport";

export const revalidate = 86400;

/** Índice mensal em CSV (CC BY): o que vai para Kaggle, data.world, Hugging Face e planilhas de jornalistas. */
export async function GET() {
  const r = await marketReport();
  const esc = (s: string | number | null) => (s == null ? "" : /[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
  const lines = ["tipo,chave,preco_mediano_por_pneu_brl,mes_anterior_brl,variacao_pct,anuncios"];
  for (const s of r.bySize) lines.push(["medida", s.size, s.now.toFixed(2), s.before?.toFixed(2) ?? "", s.delta?.toFixed(1) ?? "", s.n].map(esc).join(","));
  for (const t of r.byTier) lines.push(["faixa", t.label, t.med.toFixed(2), "", "", t.n].map(esc).join(","));
  for (const b of r.brandIdx) lines.push(["marca_indice_vs_mediana", b.brand, b.idx.toFixed(3), "", "", b.n].map(esc).join(","));
  const body = `# Índice de preço de pneus no Brasil · ${r.month} · fonte: https://pneupromeucarro.com.br/dados · licença CC BY 4.0\n${lines.join("\n")}\n`;
  return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `inline; filename="indice-pneus-${r.month.replace(/\W+/g, "-").toLowerCase()}.csv"` } });
}
