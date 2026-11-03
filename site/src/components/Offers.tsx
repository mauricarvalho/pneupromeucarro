"use client";
import { useMemo, useState } from "react";
import type { Offer } from "@/lib/ml";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");
const unitOf = (o: Offer) => (o.price > 0 ? o.price / o.quantity : 0);
/** Tira do título o que já está na linha (a medida, "pneu", "kit 4", a marca) e deixa o modelo. */
const modelOf = (o: Offer, size: string) => {
  const re = new RegExp(`${size.replace(/[/ ]/g, "\\s*[/ ]?\\s*")}|\\bpneus?\\b|\\bkit\\s*(de\\s*)?\\d\\b|\\baro\\s*\\d+\\b${o.brand ? `|\\b${o.brand}\\b` : ""}`, "gi");
  return o.title.replace(re, " ").replace(/\s{2,}/g, " ").replace(/^[\s\-–,]+|[\s\-–,]+$/g, "") || o.title;
};

type Sort = "price" | "sold" | "brand";

/** Lista de ofertas da medida com ordenação e filtro por marca. Preço por pneu é o número principal;
 *  kit e frete ficam em apoio. Linhas, não cartões: comparação é leitura em coluna. */
export default function Offers({ offers, size }: { offers: Offer[]; size: string }) {
  const [sort, setSort] = useState<Sort>("price");
  const [brand, setBrand] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const brands = useMemo(() => {
    const c = new Map<string, number>();
    for (const o of offers) if (o.brand) c.set(o.brand, (c.get(o.brand) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [offers]);

  const rows = useMemo(() => {
    let r = offers.filter((o) => (!brand || o.brand === brand) && (!freeOnly || o.freeShipping));
    r = [...r].sort((a, b) => {
      if (sort === "sold") return (b.sold || 0) - (a.sold || 0);
      if (sort === "brand") return (a.brand || "zz").localeCompare(b.brand || "zz") || unitOf(a) - unitOf(b);
      const ua = unitOf(a) || Infinity, ub = unitOf(b) || Infinity;
      return ua - ub;
    });
    return r;
  }, [offers, sort, brand, freeOnly]);

  const cheapest = rows.find((o) => unitOf(o) > 0);

  if (!offers.length) {
    return (
      <section className="offers-empty">
        <h2>Ainda não temos anúncios de {size}</h2>
        <p>Buscamos novos anúncios todo dia. Volte amanhã ou escolha outra medida.</p>
      </section>
    );
  }

  return (
    <section className="offers" id="ofertas">
      <div className="filters" role="toolbar" aria-label="Ordenar e filtrar">
        <label>
          <span>Ordenar</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="price">menor preço por pneu</option>
            <option value="sold">mais vendidos</option>
            <option value="brand">marca</option>
          </select>
        </label>
        <label>
          <span>Marca</span>
          <select value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">todas ({offers.length})</option>
            {brands.map(([b, n]) => <option key={b} value={b}>{cap(b)} ({n})</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />
          <span>só frete grátis</span>
        </label>
      </div>

      <ol className="olist">
        {rows.map((o) => {
          const unit = unitOf(o);
          const best = o === cheapest;
          return (
            <li key={o.id} className={best ? "best" : ""}>
              <a href={o.url} rel={o.affiliate ? "sponsored nofollow noopener" : "nofollow noopener"} target="_blank">
                {o.thumbnail ? <img src={o.thumbnail} alt="" loading="lazy" width={64} height={64} /> : <span className="noimg" />}
                <span className="what">
                  <span className="brand">{cap(o.brand) || "Pneu"}</span>
                  <span className="title">{modelOf(o, size)}</span>
                  <span className="meta">{o.seller ? `${o.seller}` : "Mercado Livre"}{o.sold ? `, ${o.sold.toLocaleString("pt-BR")} vendidos` : ""}</span>
                </span>
                <span className="price">
                  {unit > 0 ? (
                    <>
                      <strong>{brl(unit)}</strong>
                      <span className="per">por pneu</span>
                      <span className="kit">{o.quantity > 1 ? `kit de ${o.quantity}: ${brl(o.price)}` : `4 pneus: ${brl(unit * 4)}`}</span>
                      {o.freeShipping ? <span className="ship">frete grátis</span> : null}
                    </>
                  ) : <span className="per">ver preço</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {rows.length === 0 ? <p className="muted" style={{ padding: 16 }}>Nenhum anúncio com esse filtro.</p> : null}
      <p className="fine">Preços e frete são do Mercado Livre e podem mudar; atualizamos uma vez por dia. Parte dos links é de afiliado e nos paga comissão sem alterar o seu preço.</p>
    </section>
  );
}
