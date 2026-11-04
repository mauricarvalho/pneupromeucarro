import { sizeFromSlug } from "@/lib/tireSize";
import { sizeDaily, seriesSummary } from "@/lib/series";
import SeriesChart from "@/components/SeriesChart";
export const revalidate = 3600;
export const metadata = { title: "Histórico de preço", robots: { index: false } };
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export default async function EmbedGrafico({ params }: { params: Promise<{ medida: string }> }) {
  const { medida } = await params;
  const s = sizeFromSlug(medida);
  if (!s) return <div className="embed"><p className="muted">Medida inválida.</p></div>;
  const series = await sizeDaily(s.canonical, 90); const sum = seriesSummary(series);
  return (
    <div className="embed">
      <SeriesChart series={series} title={`Preço por pneu ${s.canonical}, últimos ${series.length} dias`} height={200} />
      <p className="embed-by">{sum ? <span>Hoje <b>{brl(sum.today)}</b> (mediana) · média 30 d {brl(sum.avg30)}</span> : null}<span>· <a href={`https://pneupromeucarro.com.br/pneu/${medida}?utm_source=embed&utm_medium=chart`} target="_blank" rel="noopener">compare ofertas de {s.canonical}</a></span><span>· por <a href="https://pneupromeucarro.com.br/precos?utm_source=embed&utm_medium=chart" target="_blank" rel="noopener">Pneu pro Meu Carro</a></span></p>
    </div>
  );
}
