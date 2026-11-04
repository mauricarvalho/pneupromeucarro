import Link from "next/link";
import type { BrandSummary } from "@/lib/brands";
import { brandFlag } from "@/lib/brandInfo";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Tile de marca: nome em texto (tipografia própria) + foto de um pneu da marca. Se existir /logos/<slug>.png, usa o logo. */
export default function BrandTile({ b, logos, versions = {} }: { b: BrandSummary; logos: Set<string>; versions?: Record<string, number> }) {
  const logo = logos.has(b.slug) ? `/logos/${b.slug}?v=${versions[b.slug] || 0}` : null;
  return (
    <Link className="btile" href={`/marca/${b.slug}`}>
      <span className="bimg">{logo ? <img src={logo} alt={b.label} /> : b.thumb ? <img src={b.thumb} alt="" loading="lazy" /> : null}</span>
      <span className="bname">{b.label}{(() => { const f = brandFlag(b.brand); return f ? <span className="flag" title={f.country} aria-label={f.country}>{f.flag}</span> : null; })()}</span>
      <span className="bmeta">{b.sizes} medidas, a partir de <b>{brl(b.min)}</b></span>
    </Link>
  );
}
