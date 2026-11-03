import Link from "next/link";
import type { BrandSummary } from "@/lib/brands";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Tile de marca: nome em texto (tipografia própria) + foto de um pneu da marca. Se existir /logos/<slug>.png, usa o logo. */
export default function BrandTile({ b, logos }: { b: BrandSummary; logos: Set<string> }) {
  const logo = logos.has(b.slug) ? `/logos/${b.slug}.png` : null;
  return (
    <Link className="btile" href={`/marca/${b.slug}`}>
      <span className="bimg">{logo ? <img src={logo} alt={b.label} /> : b.thumb ? <img src={b.thumb} alt="" loading="lazy" /> : null}</span>
      <span className="bname">{logo ? null : b.label}</span>
      <span className="bmeta">{b.sizes} medidas, a partir de <b>{brl(b.min)}</b></span>
    </Link>
  );
}
