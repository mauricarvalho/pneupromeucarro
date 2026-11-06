"use client";
import { useSearchParams } from "next/navigation";
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** "a partir de" do topo: com ?marca= na URL mostra o mínimo da marca (igual ao cartão filtrado) e o geral em letra menor. */
export default function FromPrice({ min, byBrand, avg, days, n, brands }: { min: number; byBrand: Record<string, number>; avg?: number | null; days?: number; n: number; brands: number }) {
  const sp = useSearchParams();
  const b = (sp.get("marca") || "").toUpperCase().replace(/-/g, " ");
  const bm = b && byBrand[b];
  if (bm) return <p className="from"><small>{cap(b)} a partir de</small><strong>{brl(bm)}</strong><small className="sub">todas as marcas: {brl(min)}</small></p>;
  // Sem filtro, o cartão já mostra o menor preço; aqui vai a média de 30 dias (outro número, outra função) ou a contagem.
  if (avg && days && days >= 2) return <p className="from"><small>média dos últimos {days} dias</small><strong className="plain">{brl(avg)}</strong></p>;
  return <p className="from"><small>{n} ofertas · {brands} marcas</small><strong className="plain" style={{ fontSize: 16 }}>atualizado hoje</strong></p>;
}
