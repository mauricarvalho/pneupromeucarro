import TireCalc from "@/components/TireCalc";
import { allSizes } from "@/lib/vehicles";
export const revalidate = 86400;
export const metadata = { title: "Calculadora de pneus", robots: { index: false } };
/** Versão incorporável (iframe): sem header/footer, com link de atribuição. */
export default async function EmbedCalc({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const { a, b } = await searchParams;
  return (
    <div className="embed">
      <TireCalc a={a} b={b} known={allSizes().map((s) => s.slug)} compact />
      <p className="embed-by">Calculadora por <a href="https://pneupromeucarro.com.br/calculadora?utm_source=embed&utm_medium=widget" target="_blank" rel="noopener">Pneu pro Meu Carro</a> · compare preços por pneu</p>
    </div>
  );
}
