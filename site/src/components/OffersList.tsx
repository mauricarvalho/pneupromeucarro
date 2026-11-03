import type { Offer } from "@/lib/ml";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function OffersList({ offers, size }: { offers: Offer[]; size: string }) {
  if (!offers.length) {
    return (
      <section className="verdict">
        <p><b>Ofertas de {size} em lojas parceiras: em breve.</b> Estamos integrando Mercado Livre e PneuStore. Enquanto isso, a calculadora acima ajuda a decidir entre faixas de pneu.</p>
      </section>
    );
  }
  return (
    <section>
      <h2>Pneus {size} no Mercado Livre</h2>
      <p className="muted">{offers.length} anúncios, ordenados por preço por pneu. Preços e disponibilidade são da loja e podem mudar; atualizamos uma vez por dia.</p>
      <div className="offers">
        {offers.slice(0, 12).map((o) => {
          const unit = o.price > 0 ? o.price / o.quantity : 0;
          return (
            <a key={o.id} className="offer" href={o.url} rel="sponsored nofollow noopener" target="_blank">
              {o.thumbnail ? <img src={o.thumbnail} alt="" loading="lazy" width={120} height={120} /> : <span className="noimg" />}
              <span className="ot">
                <b>{o.brand ? o.brand.charAt(0) + o.brand.slice(1).toLowerCase() + " · " : ""}{o.title}</b>
                <span className="muted">{o.seller ? `vendido por ${o.seller}` : ""}{o.sold ? ` · ${o.sold} vendidos` : ""}</span>
              </span>
              <span className="op">
                {unit > 0 ? <><strong>{brl(unit)}</strong><span className="muted">{o.quantity > 1 ? `por pneu · kit ${o.quantity} ${brl(o.price)}` : "por pneu"}{o.freeShipping ? " · frete grátis" : ""}</span></> : <span className="muted">ver preço na loja</span>}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
