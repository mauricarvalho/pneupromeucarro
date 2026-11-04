"use client";
import { useSearchParams } from "next/navigation";
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** "a partir de" do topo: com ?marca= na URL mostra o mínimo da marca (igual ao cartão filtrado) e o geral em letra menor. */
export default function FromPrice({ min, byBrand }: { min: number; byBrand: Record<string, number> }) {
  const sp = useSearchParams();
  const b = (sp.get("marca") || "").toUpperCase().replace(/-/g, " ");
  const bm = b && byBrand[b];
  if (bm) return <p className="from"><small>{cap(b)} a partir de</small><strong>{brl(bm)}</strong><small className="sub">todas as marcas: {brl(min)}</small></p>;
  return <p className="from"><small>a partir de</small><strong>{brl(min)}</strong></p>;
}
