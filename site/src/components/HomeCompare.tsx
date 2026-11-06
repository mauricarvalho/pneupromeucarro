import Link from "next/link";
import type { Offer } from "@/lib/ml";
import { brandTier, sellerLabel } from "@/lib/brandTier";
import { canonicalModel } from "@/lib/models";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");

/** Amostra do comparador na home: as 3 marcas mais baratas (pneu novo) da medida mais procurada, lado a lado, com dados reais. */
export default function HomeCompare({ offers, size, slug }: { offers: Offer[]; size: string; slug: string }) {
  const byBrand = new Map<string, Offer>();
  for (const o of offers) {
    if (!o.brand || o.price <= 0 || /remold|recauchut|reform|recap/i.test(o.title) || brandTier(o.brand) === "entrada") continue;
    const u = o.price / o.quantity;
    const cur = byBrand.get(o.brand);
    if (!cur || u < cur.price / cur.quantity) byBrand.set(o.brand, o);
  }
  const picks = [...byBrand.values()].sort((a, b) => a.price / a.quantity - b.price / b.quantity).slice(0, 3);
  if (picks.length < 2) return null;
  const base = picks[0].price / picks[0].quantity;
  const rows: { label: string; cell: (o: Offer) => React.ReactNode }[] = [
    { label: "Por pneu", cell: (o) => <strong className={o === picks[0] ? "win" : ""}>{brl(o.price / o.quantity)}</strong> },
    { label: "4 pneus", cell: (o) => brl((o.price / o.quantity) * 4) },
    { label: "Diferença", cell: (o) => o === picks[0] ? "mais barato" : `+${brl((o.price / o.quantity - base) * 4)} no jogo` },
    { label: "Mais barato em", cell: (o) => sellerLabel(o.seller, o.id) },
    { label: "Frete grátis", cell: (o) => (o.freeShipping ? "sim" : "não") },
  ];
  return (
    <section className="showcase">
      <div className="showcase-head">
        <h2>Compare lado a lado</h2>
        <p className="muted">Em cada medida, toque em <b>+</b> nos pneus que quiser e veja preço, diferença no jogo, vendedores e histórico. Abaixo, uma amostra real de {size}.</p>
      </div>
      <div className="compare demo">
        <div className="tablewrap">
          <table>
            <thead><tr><th></th>{picks.map((o) => <th key={o.id}><div className="col">{o.thumbnail ? <img src={o.thumbnail} alt="" width={40} height={40} /> : null}<span className="brand">{cap(o.brand)}</span><span className="model">{canonicalModel(o.brand, o.title).model}</span></div></th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{picks.map((o) => <td key={o.id}>{r.cell(o)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
      <Link className="go" href={`/pneu/${slug}`}>Comparar pneus {size}</Link>
    </section>
  );
}
