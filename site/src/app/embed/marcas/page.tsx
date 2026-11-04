import { marketReport } from "@/lib/marketReport";
import { IndexBars } from "@/components/SeriesChart";
export const revalidate = 3600;
export const metadata = { title: "Índice de preço por marca", robots: { index: false } };
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
export default async function EmbedMarcas() {
  const r = await marketReport();
  return (
    <div className="embed">
      <h3 style={{ margin: 0, fontSize: 16 }}>Marcas de pneu: índice de preço vs. mediana da medida ({r.month})</h3>
      <IndexBars rows={r.brandIdx.map((b) => ({ label: cap(b.brand), idx: b.idx, n: b.n }))} />
      <p className="embed-by">1,00 = preço mediano da medida; abaixo é mais barata que o mercado · <a href="https://pneupromeucarro.com.br/precos?utm_source=embed&utm_medium=brands" target="_blank" rel="noopener">Pneu pro Meu Carro</a></p>
    </div>
  );
}
