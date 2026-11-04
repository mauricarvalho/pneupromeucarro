import CarWizard from "@/components/CarWizard";
import { pickerIndex } from "@/lib/vehicles";
export const revalidate = 86400;
export const metadata = { title: "Qual pneu pro meu carro?", robots: { index: false } };
export default function EmbedMeuCarro() {
  return (
    <div className="embed">
      <CarWizard index={pickerIndex()} siteUrl="https://pneupromeucarro.com.br" embed />
      <p className="embed-by"><span>Assistente por <a href="https://pneupromeucarro.com.br/?utm_source=embed&utm_medium=wizard" target="_blank" rel="noopener">Pneu pro Meu Carro</a> · preço por pneu comparado entre lojas</span></p>
    </div>
  );
}
