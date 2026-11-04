import InchConverter from "@/components/InchConverter";
import { allSizes } from "@/lib/vehicles";
export const revalidate = 86400;
export const metadata = { title: "Conversor polegadas ↔ métrico", robots: { index: false } };
export default function EmbedConv() {
  return (
    <div className="embed">
      <InchConverter known={allSizes().map((s) => s.slug)} />
      <p className="embed-by">Conversor por <a href="https://pneupromeucarro.com.br/conversor-polegadas?utm_source=embed&utm_medium=widget" target="_blank" rel="noopener">Pneu pro Meu Carro</a> · compare preços por pneu</p>
    </div>
  );
}
