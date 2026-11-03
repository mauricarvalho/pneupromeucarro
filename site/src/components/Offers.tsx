"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Offer } from "@/lib/ml";
import PriceChart from "@/components/PriceChart";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");
const unitOf = (o: Offer) => (o.price > 0 ? o.price / o.quantity : 0);
const isRemold = (o: Offer) => /remold|recauchut|reform|recap/i.test(o.title);

/** Tira do título o que já está na linha (a medida, "pneu", "kit 4", a marca) e deixa o modelo. */
const modelOf = (o: Offer, size: string) => {
  const re = new RegExp(`${size.replace(/[/ ]/g, "\\s*[/ ]?\\s*")}|\\bpneus?\\b|\\bkit\\s*(de\\s*)?\\d\\b|\\baro\\s*\\d+\\b${o.brand ? `|\\b${o.brand}\\b` : ""}`, "gi");
  return o.title.replace(re, " ").replace(/\s{2,}/g, " ").replace(/^[\s\-–,]+|[\s\-–,]+$/g, "") || o.title;
};
/** Chave de agrupamento marca+modelo: sem índice de carga/velocidade, sem palavras de anúncio, só as 2 primeiras palavras. */
const modelKey = (o: Offer, size: string) =>
  modelOf(o, size)
    .toLowerCase()
    .replace(/\b\d{2,3}[a-z]\b|\bxl\b|\brun\s*flat\b|\bnovo\b|\boriginal\b|\bpromo[çc][aã]o\b|\b(?:com|de|para)\b|[^a-z0-9 ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => !/^\d+$/.test(w))
    .slice(0, 2)
    .join(" ");

type Sort = "price" | "sold" | "brand";
type View = "marcas" | "anuncios";

/** Comparador da medida. Visão "por pneu": um pneu (marca + modelo) por linha, com o menor preço entre todos os
 *  vendedores e quantos vendem; abre para ver cada anúncio. Visão "anúncios": lista corrida ordenável. */
export default function Offers({ offers, size }: { offers: Offer[]; size: string }) {
  const [view, setView] = useState<View>("marcas");
  const [sort, setSort] = useState<Sort>("price");
  const [brand, setBrand] = useState("");
  const sp = useSearchParams();
  useEffect(() => {
    const m = (sp.get("marca") || "").toUpperCase().replace(/-/g, " ");
    if (m && offers.some((o) => o.brand === m)) setBrand(m);
  }, [sp, offers]);
  const [freeOnly, setFreeOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(true); // remold fora por padrão: comparar remold com novo engana
  const [compare, setCompare] = useState<string[]>([]); // chaves de grupo escolhidas para o lado a lado (até 3)

  const brands = useMemo(() => {
    const c = new Map<string, number>();
    for (const o of offers) if (o.brand) c.set(o.brand, (c.get(o.brand) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [offers]);

  const rows = useMemo(() => {
    const r = offers.filter((o) => (!brand || o.brand === brand) && (!freeOnly || o.freeShipping) && (!newOnly || !isRemold(o)));
    return [...r].sort((a, b) => {
      if (sort === "sold") return (b.sold || 0) - (a.sold || 0);
      if (sort === "brand") return (a.brand || "zz").localeCompare(b.brand || "zz") || unitOf(a) - unitOf(b);
      return (unitOf(a) || Infinity) - (unitOf(b) || Infinity);
    });
  }, [offers, sort, brand, freeOnly, newOnly]);

  // Agrupa por marca+modelo; dentro do grupo, anúncios do mais barato ao mais caro.
  const groups = useMemo(() => {
    const m = new Map<string, { brand: string; model: string; items: Offer[] }>();
    for (const o of rows) {
      const k = `${o.brand || "?"}|${modelKey(o, size)}`;
      const g = m.get(k) || { brand: o.brand, model: modelOf(o, size), items: [] };
      g.items.push(o);
      m.set(k, g);
    }
    const out = [...m.entries()].map(([key, g]) => {
      const priced = g.items.filter((o) => unitOf(o) > 0).sort((a, b) => unitOf(a) - unitOf(b));
      return { ...g, key, items: [...priced, ...g.items.filter((o) => unitOf(o) <= 0)], min: priced.length ? unitOf(priced[0]) : 0, max: priced.length ? unitOf(priced[priced.length - 1]) : 0, sellers: new Set(g.items.map((o) => o.seller || o.id)).size };
    });
    return out.sort((a, b) => {
      if (sort === "sold") return Math.max(...b.items.map((o) => o.sold || 0)) - Math.max(...a.items.map((o) => o.sold || 0));
      if (sort === "brand") return (a.brand || "zz").localeCompare(b.brand || "zz") || (a.min || Infinity) - (b.min || Infinity);
      return (a.min || Infinity) - (b.min || Infinity);
    });
  }, [rows, sort, size]);

  const cheapest = rows.find((o) => unitOf(o) > 0);

  if (!offers.length) {
    return (
      <section className="offers-empty">
        <h2>Ainda não temos anúncios de {size}</h2>
        <p>Buscamos novos anúncios todo dia. Volte amanhã ou escolha outra medida.</p>
      </section>
    );
  }

  const OfferRow = ({ o, best }: { o: Offer; best?: boolean }) => {
    const unit = unitOf(o);
    return (
      <li className={best ? "best" : ""}>
        <a href={o.url} rel={o.affiliate ? "sponsored nofollow noopener" : "nofollow noopener"} target="_blank">
          {o.thumbnail ? <img src={o.thumbnail} alt="" loading="lazy" width={56} height={56} /> : <span className="noimg" />}
          <span className="what">
            <span className="brand">{view === "marcas" ? (o.seller || "Mercado Livre") : cap(o.brand) || "Pneu"}</span>
            <span className="title">{view === "marcas" ? o.title : modelOf(o, size)}</span>
            <span className="meta">{view === "marcas" ? "" : (o.seller || "Mercado Livre")}{o.sold ? `${view === "marcas" ? "" : ", "}${o.sold.toLocaleString("pt-BR")} vendidos` : ""}</span>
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
  };

  return (
    <section className="offers" id="ofertas">
      <div className="filters" role="toolbar" aria-label="Ordenar e filtrar">
        <div className="seg" role="group" aria-label="Visão">
          <button type="button" aria-pressed={view === "marcas"} onClick={() => setView("marcas")}>Por pneu</button>
          <button type="button" aria-pressed={view === "anuncios"} onClick={() => setView("anuncios")}>Todos os anúncios</button>
        </div>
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
        {offers.some(isRemold) ? (
          <label className="check">
            <input type="checkbox" checked={newOnly} onChange={(e) => setNewOnly(e.target.checked)} />
            <span>só pneu novo</span>
          </label>
        ) : null}
      </div>

      {view === "marcas" && compare.length > 0 ? (
        <ComparePanel groups={groups.filter((g) => compare.includes(g.key))} onRemove={(k) => setCompare((c) => c.filter((x) => x !== k))} onClear={() => setCompare([])} />
      ) : null}
      {view === "marcas" && compare.length === 0 ? <p className="hint">Toque em <b>+</b> em até 3 pneus para comparar lado a lado.</p> : null}

      {view === "marcas" ? (
        <div className="olist groups">
          {groups.map((g, i) => (
            <details key={g.key} className={i === 0 && g.min > 0 ? "best" : ""}>
              <summary>
                <button type="button" className={`cmp${compare.includes(g.key) ? " on" : ""}`} aria-pressed={compare.includes(g.key)} title="Comparar lado a lado"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCompare((c) => c.includes(g.key) ? c.filter((k) => k !== g.key) : c.length >= 3 ? c : [...c, g.key]); }}>
                  {compare.includes(g.key) ? "✓" : "+"}
                </button>
                {g.items[0].thumbnail ? <img src={g.items[0].thumbnail} alt="" loading="lazy" width={56} height={56} /> : <span className="noimg" />}
                <span className="what">
                  <span className="brand">{cap(g.brand) || "Pneu"}{g.items.every(isRemold) ? <em className="tag">remold</em> : null}</span>
                  <span className="title">{g.model}</span>
                  <span className="meta">{g.sellers === 1 ? "1 vendedor" : `${g.sellers} vendedores`}{g.items.some((o) => o.freeShipping) ? ", frete grátis" : ""}</span>
                </span>
                <span className="price">
                  {g.min > 0 ? (
                    <>
                      <strong>{brl(g.min)}</strong>
                      <span className="per">por pneu</span>
                      <span className="kit">{g.max > g.min ? `até ${brl(g.max)}` : `4 pneus: ${brl(g.min * 4)}`}</span>
                      {groupSeries(g.items).length > 1 ? <PriceChart series={groupSeries(g.items)} small /> : null}
                    </>
                  ) : <span className="per">ver preço</span>}
                </span>
              </summary>
              {groupSeries(g.items).length > 0 ? (
                <div className="hist">
                  <h3>Menor preço por dia</h3>
                  {groupSeries(g.items).length > 1 ? <PriceChart series={groupSeries(g.items)} label={`Histórico do ${cap(g.brand)} ${g.model}`} /> : <p className="muted">Começamos a acompanhar hoje: {brl(groupSeries(g.items)[0].p)}. A curva aparece a partir do segundo dia.</p>}
                </div>
              ) : null}
              <ol className="sellers">{g.items.map((o) => <OfferRow key={o.id} o={o} />)}</ol>
            </details>
          ))}
        </div>
      ) : (
        <ol className="olist">{rows.map((o) => <OfferRow key={o.id} o={o} best={o === cheapest} />)}</ol>
      )}
      {rows.length === 0 ? <p className="muted" style={{ padding: 16 }}>Nenhum anúncio com esse filtro.</p> : null}
      <p className="fine">Preços e frete são do Mercado Livre e podem mudar; atualizamos uma vez por dia. Parte dos links é de afiliado e nos paga comissão sem alterar o seu preço.</p>
    </section>
  );
}

type Group = { key: string; brand: string; model: string; items: Offer[]; min: number; max: number; sellers: number };

/** Menor preço do dia entre os anúncios do grupo (como o comprador veria "o mais barato daquele pneu" naquele dia). */
function groupSeries(items: Offer[]): { d: string; p: number }[] {
  const byDay = new Map<string, number>();
  for (const o of items) for (const h of o.history || []) byDay.set(h.d, Math.min(byDay.get(h.d) ?? Infinity, h.p));
  return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, p]) => ({ d, p }));
}
const stats30 = (s: { d: string; p: number }[]) => {
  const cut = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const w = s.filter((x) => x.d >= cut);
  if (!w.length) return null;
  const ps = w.map((x) => x.p);
  return { min: Math.min(...ps), max: Math.max(...ps), first: w[0].p, last: w[w.length - 1].p, days: w.length };
};

/** Lado a lado: cada pneu escolhido vira uma coluna; linhas são os critérios. A diferença é sempre contra o mais barato. */
function ComparePanel({ groups, onRemove, onClear }: { groups: Group[]; onRemove: (k: string) => void; onClear: () => void }) {
  const base = Math.min(...groups.filter((g) => g.min > 0).map((g) => g.min));
  const rows: { label: string; cell: (g: Group) => React.ReactNode }[] = [
    { label: "Por pneu", cell: (g) => g.min > 0 ? <strong className={g.min === base ? "win" : ""}>{brl(g.min)}</strong> : "—" },
    { label: "4 pneus", cell: (g) => g.min > 0 ? brl(g.min * 4) : "—" },
    { label: "Diferença", cell: (g) => g.min > 0 ? (g.min === base ? "mais barato" : `+${brl((g.min - base) * 4)} no jogo`) : "—" },
    { label: "Menor em 30 dias", cell: (g) => { const t = stats30(groupSeries(g.items)); return t ? <>{brl(t.min)}{t.days > 1 && g.min > t.min ? <span className="muted"> (hoje +{brl(g.min - t.min)})</span> : t.days > 1 ? <span className="muted"> (é hoje)</span> : <span className="muted"> (1 dia)</span>}</> : "—"; } },
    { label: "Tendência", cell: (g) => { const s = groupSeries(g.items); const t = stats30(s); if (!t || t.days < 2) return "sem dados ainda"; const dl = t.last - t.first; return <><PriceChart series={s} small /> <span className="muted">{dl > 0 ? "+" : ""}{brl(dl)}</span></>; } },
    { label: "Quem vende", cell: (g) => `${g.sellers}${g.max > g.min ? ` (${brl(g.min)} a ${brl(g.max)})` : ""}` },
    { label: "Loja", cell: () => "Mercado Livre" },
    { label: "Mais barato em", cell: (g) => g.items[0]?.seller || "—" },
    { label: "Frete grátis", cell: (g) => g.items.some((o) => o.freeShipping) ? "sim" : "não" },
    { label: "Vendidos", cell: (g) => { const n = g.items.reduce((a, o) => a + (o.sold || 0), 0); return n ? n.toLocaleString("pt-BR") : "—"; } },
  ];
  return (
    <div className="compare" role="region" aria-label="Comparação lado a lado">
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th><button type="button" className="lnk" onClick={onClear}>limpar</button></th>
              {groups.map((g) => (
                <th key={g.key}><div className="col">
                  {g.items[0]?.thumbnail ? <img src={g.items[0].thumbnail} alt="" width={40} height={40} /> : null}
                  <span className="brand">{cap(g.brand) || "Pneu"}</span>
                  <span className="model">{g.model}</span>
                  <button type="button" className="lnk" onClick={() => onRemove(g.key)}>tirar</button>
                </div></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{groups.map((g) => <td key={g.key}>{r.cell(g)}</td>)}</tr>)}
            <tr><th scope="row"></th>{groups.map((g) => <td key={g.key}>{g.items[0] ? <a className="go small" href={g.items[0].url} rel={g.items[0].affiliate ? "sponsored nofollow noopener" : "nofollow noopener"} target="_blank">Ver oferta</a> : null}</td>)}</tr>
          </tbody>
        </table>
      </div>
      {groups.length < 3 ? <p className="fine">Pode adicionar mais {3 - groups.length}.</p> : null}
    </div>
  );
}
