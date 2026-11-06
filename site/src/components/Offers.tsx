"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Offer } from "@/lib/ml";
import PriceChart from "@/components/PriceChart";
import Price from "@/components/Price";
import ReportLink from "@/components/ReportLink";
import { brandTier, TIER_LABEL, sellerName, sellerLabel, brandOrder } from "@/lib/brandTier";
import { canonicalModel, modelLabel } from "@/lib/models";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cap = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");
const unitOf = (o: Offer) => (o.price > 0 ? o.price / o.quantity : 0);
const isRemold = (o: Offer) => /remold|recauchut|reform|recap/i.test(o.title);
const brandSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, "-");
/** Foto do anúncio com o logo da marca em faixa na base; a faixa some se a marca não tem logo. */
function Thumb({ o, big, v }: { o: Offer; big?: boolean; v?: number }) {
  const logo = o.brand ? `/logos/${brandSlug(o.brand)}${v ? `?v=${v}` : ""}` : null;
  return (
    <span className="thumb">
      {o.thumbnail ? <img src={o.thumbnail} alt="" loading="lazy" width={big ? 56 : undefined} height={big ? 56 : undefined} /> : <span className="noimg" />}
      {logo ? <img className="blogo" src={logo} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
    </span>
  );
}

/** Nome do modelo pelo dicionário (marca + modelo canônico + índice); fallback limpo quando não casa. */
const modelOf = (o: Offer) => modelLabel(canonicalModel(o.brand, o.title));
const modelKey = (o: Offer) => canonicalModel(o.brand, o.title).model.toLowerCase();

type Group = { key: string; brand: string; model: string; items: Offer[]; min: number; max: number; sellers: number; series: { d: string; p: number }[]; delta7: number | null; min30: number | null };
type Sort = "price" | "sold" | "brand";

function groupSeries(items: Offer[]) {
  const byDay = new Map<string, number>();
  for (const o of items) for (const h of o.history || []) byDay.set(h.d, Math.min(byDay.get(h.d) ?? Infinity, h.p));
  return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, p]) => ({ d, p }));
}
const cutoff = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);

/** Comparador da medida: melhor oferta em cartão, demais pneus (marca+modelo) em lista com seleção para o lado a lado. */
export default function Offers({ offers, size, alerts, logoV = {}, avg30 = null }: { offers: Offer[]; size: string; alerts?: boolean; logoV?: Record<string, number>; avg30?: { avg: number; days: number } | null }) {
  const [perSet, setPerSet] = useState(false); // false: por pneu; true: jogo de 4
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState<Sort>("price");
  const [brand, setBrand] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const newOnly = true; // remold/recauchutado nunca entra: o programa de afiliados do ML veda promover produto usado ou reformado
  const [compare, setCompare] = useState<string[]>([]);
  const sp = useSearchParams();
  useEffect(() => { const m = (sp.get("marca") || "").toUpperCase().replace(/-/g, " "); if (m && offers.some((o) => o.brand === m)) setBrand(m); }, [sp, offers]);

  const fmt = (unit: number) => brl(perSet ? unit * 4 : unit);
  const brands = useMemo(() => { const c = new Map<string, number>(); for (const o of offers) if (o.brand) c.set(o.brand, (c.get(o.brand) || 0) + 1); return [...c.entries()].sort((x, y) => brandOrder({ brand: x[0], items: x[1] }, { brand: y[0], items: y[1] })); }, [offers]);
  const rows = useMemo(() => offers.filter((o) => (!brand || o.brand === brand) && (!freeOnly || o.freeShipping) && (!newOnly || !isRemold(o))), [offers, brand, freeOnly, newOnly]);

  const groups: Group[] = useMemo(() => {
    const m = new Map<string, { brand: string; model: string; items: Offer[] }>();
    for (const o of rows) { const k = `${o.brand || "?"}|${modelKey(o)}`; const g = m.get(k) || { brand: o.brand, model: canonicalModel(o.brand, o.title).model, items: [] }; g.items.push(o); m.set(k, g); }
    const out = [...m.entries()].map(([key, g]) => {
      const priced = g.items.filter((o) => unitOf(o) > 0).sort((a, b) => unitOf(a) - unitOf(b));
      const series = groupSeries(g.items);
      const w7 = series.filter((x) => x.d >= cutoff(7)), w30 = series.filter((x) => x.d >= cutoff(30));
      return { ...g, key, items: [...priced, ...g.items.filter((o) => unitOf(o) <= 0)], min: priced.length ? unitOf(priced[0]) : 0, max: priced.length ? unitOf(priced[priced.length - 1]) : 0,
        sellers: new Set(g.items.map((o) => o.seller || o.id)).size, series, delta7: w7.length > 1 ? w7[w7.length - 1].p - w7[0].p : null, min30: w30.length ? Math.min(...w30.map((x) => x.p)) : null };
    });
    return out.sort((a, b) => sort === "sold" ? Math.max(...b.items.map((o) => o.sold || 0)) - Math.max(...a.items.map((o) => o.sold || 0)) : sort === "brand" ? (a.brand || "zz").localeCompare(b.brand || "zz") || (a.min || 1e9) - (b.min || 1e9) : (a.min || 1e9) - (b.min || 1e9));
  }, [rows, sort]);

  const best = groups.find((g) => g.min > 0);
  const rest = groups.filter((g) => g !== best);
  const picked = groups.filter((g) => compare.includes(g.key));
  const nFilters = (brand ? 1 : 0) + (freeOnly ? 1 : 0);

  if (!offers.length) return <section className="offers-empty"><h2>Ainda não temos anúncios de {size}</h2><p>Buscamos novos anúncios todo dia. Volte amanhã ou escolha outra medida.</p></section>;

  const Delta = ({ g }: { g: Group }) => g.delta7 == null || Math.abs(g.delta7) < 1 ? null : g.delta7 < 0 ? <span className="delta up">↓ {brl(-g.delta7)} em 7 dias</span> : <span className="delta down">↑ subiu {brl(g.delta7)} em 7 dias</span>;

  return (
    <section className="offers" id="ofertas">
      <div className="controls">
        <div className="seg" role="group" aria-label="Mostrar preço">
          <button type="button" aria-pressed={!perSet} onClick={() => setPerSet(false)}>por pneu</button>
          <button type="button" aria-pressed={perSet} onClick={() => setPerSet(true)}>jogo de 4</button>
        </div>
        <button type="button" className="fbtn" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>Filtros{nFilters ? <span className="n">{nFilters}</span> : null}</button>
      </div>
      {nFilters ? (
        <div className="chips" aria-label="Filtros ativos">
          <span className="muted">Mostrando:</span>
          {brand ? <button type="button" className="chip" onClick={() => setBrand("")}>só {cap(brand)} <b>×</b></button> : null}
          {freeOnly ? <button type="button" className="chip" onClick={() => setFreeOnly(false)}>frete grátis <b>×</b></button> : null}
        </div>
      ) : null}
      {showFilters ? (
        <div className="filters" style={{ marginTop: 10 }}>
          <label><span>Ordenar</span><select value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="price">menor preço</option><option value="sold">mais vendidos</option><option value="brand">marca</option></select></label>
          <label><span>Marca</span><select value={brand} onChange={(e) => setBrand(e.target.value)}><option value="">todas ({offers.length})</option>{brands.map(([b, n]) => <option key={b} value={b}>{cap(b)} ({n})</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} /><span>só frete grátis</span></label>
        </div>
      ) : null}

      {picked.length >= 2 ? <ComparePanel groups={picked} perSet={perSet} onRemove={(k) => setCompare((c) => c.filter((x) => x !== k))} onClear={() => setCompare([])} /> : null}

      {best ? (
        <div className="bestcard" style={{ marginTop: 12 }}>
          <div className="bh"><span className="lbl">Melhor oferta {brand ? `${cap(brand)} ` : ""}hoje</span><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Delta g={best} /><button type="button" className={`cmp-pill${compare.includes(best.key) ? " on" : ""}`} aria-pressed={compare.includes(best.key)} onClick={() => setCompare((c) => c.includes(best.key) ? c.filter((k) => k !== best.key) : c.length >= 3 ? c : [...c, best.key])}>{compare.includes(best.key) ? "✓ na comparação" : "+ comparar"}</button></span></div>
          <div className="row">
            <Thumb o={best.items[0]} big v={logoV[brandSlug(best.brand || "")]} />
            <div className="what">
              <span className="brand">{cap(best.brand) || "Pneu"}{best.items.every(isRemold) ? <em className="tag">remold</em> : null}</span>
              <span className="title">{modelOf(best.items[0])}</span>
              <span className="meta">{sellerLabel(best.items[0].seller, best.items[0].id)}{best.sellers > 1 ? ` e mais ${best.sellers - 1}` : ""}{best.items[0].freeShipping ? " · frete grátis" : ""}</span>
            </div>
            <div className="price ctx">
              <Price v={perSet ? best.min * 4 : best.min} size="xl" />
              <span>{perSet ? <>jogo de 4 · por pneu <b>{brl(best.min)}</b></> : <>por pneu · jogo <b>{brl(best.min * 4)}</b></>}</span>
              {avg30 && avg30.days >= 2 ? (Math.abs(best.min - avg30.avg) < 2 ? <span className="ctx-avg muted">na média dos últimos {avg30.days} dias</span> : best.min < avg30.avg ? <span className="ctx-avg good">{brl((avg30.avg - best.min) * (perSet ? 4 : 1))} abaixo da média do mês</span> : <span className="ctx-avg bad">{brl((best.min - avg30.avg) * (perSet ? 4 : 1))} acima da média do mês</span>) : null}
              {best.series.length >= 2 ? <PriceChart series={best.series} small label={`Preço do ${cap(best.brand)} nos últimos ${best.series.length} dias`} /> : null}
            </div>
          </div>
          <a href={best.items[0].url} data-id={best.items[0].id} data-seller={sellerName(best.items[0].seller)} rel={best.items[0].affiliate ? "sponsored nofollow noopener" : "nofollow noopener"} target="_blank" className="go with-price">Ver na loja <span style={{ fontWeight: 600, fontSize: 14, opacity: .9 }}>{sellerName(best.items[0].seller)} →</span></a>
          <div className="best-foot">{alerts ? <a className="alert-cta" href="#alerta">🔔 Avisar quando {size} baixar</a> : null}<ReportLink itemId={best.items[0].id} size={size} /></div>
          {best.items.length > 1 ? <details className="more"><summary>Outros {best.items.length - 1} {best.items.length - 1 === 1 ? "anúncio" : "anúncios"} deste pneu{best.sellers > 1 ? ` (${best.sellers} vendedores)` : ""}</summary><ol className="olist sellers">{best.items.slice(1).map((o) => <SellerRow key={o.id} o={o} fmt={fmt} size={size} />)}</ol></details> : null}
        </div>
      ) : null}

      {rest.length ? (
        <>
          <div className="sec-head" style={{ marginTop: 14 }}><h2>Outras marcas</h2><span className="hint">marque para comparar</span></div>
          <div className="olist groups" style={{ marginTop: 6 }}>
            {rest.map((g) => (
              <details key={g.key}>
                <summary>
                  <button type="button" className={`cmp${compare.includes(g.key) ? " on" : ""}`} aria-pressed={compare.includes(g.key)} aria-label={`Comparar ${cap(g.brand)} ${g.model}`}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCompare((c) => c.includes(g.key) ? c.filter((k) => k !== g.key) : c.length >= 3 ? c : [...c, g.key]); }}>{compare.includes(g.key) ? "✓" : ""}</button>
                  <Thumb o={g.items[0]} v={logoV[brandSlug(g.brand || "")]} />
                  <span className="what">
                    <span className="brand">{cap(g.brand) || "Pneu"} {modelOf(g.items[0])}{g.items.every(isRemold) ? <em className="tag">remold</em> : null}</span>
                    <span className="meta">{TIER_LABEL[brandTier(g.brand)]} · {g.sellers === 1 ? "1 vendedor" : `${g.sellers} vendedores`}{g.items.some((o) => o.freeShipping) ? " · frete grátis" : ""}</span>
                    <Delta g={g} />
                  </span>
                  <span className="price">
                    {g.min > 0 ? <><Price v={perSet ? g.min * 4 : g.min} size="lg" /><span className={`per diff${best && (g.min - best.min) * (perSet ? 4 : 1) >= 20 ? " far" : ""}`}>{best ? `+${brl((g.min - best.min) * (perSet ? 4 : 1))}` : perSet ? "jogo de 4" : "por pneu"}</span></> : <span className="per">ver preço</span>}
                  </span>
                  <span className="chev" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M6 9l6 6 6-6" /></svg></span>
                </summary>
                <div className="panel">
                  <Hist g={g} />
                  <div className="sec-head"><h3>{g.sellers === 1 ? "Quem vende" : `Quem vende (${g.items.length} ${g.items.length === 1 ? "anúncio" : "anúncios"})`}</h3><span className="hint">do mais barato ao mais caro</span></div>
                  <ol className="sellers">{g.items.map((o) => <SellerRow key={o.id} o={o} fmt={fmt} size={size} />)}</ol>
                  <button type="button" className="lnk close" onClick={(e) => { const d = e.currentTarget.closest("details") as HTMLDetailsElement | null; if (d) { d.open = false; d.scrollIntoView({ block: "nearest" }); } }}>fechar ▴</button>
                </div>
              </details>
            ))}
          </div>
        </>
      ) : null}
      {rows.length === 0 ? <p className="muted" style={{ padding: 16 }}>Nenhum anúncio com esse filtro.</p> : null}
      <p className="fine">Preços e frete são das lojas (Mercado Livre, PneuStore e parceiras) e podem mudar; atualizamos uma vez por dia. Ganhamos comissão da loja; o seu preço não muda.</p>

      <div className={`actionbar${picked.length >= 2 ? " has-compare" : ""}`}>
        {picked.length >= 2 ? <a className="go dark" href="#ofertas" onClick={(e) => { e.preventDefault(); document.querySelector(".compare")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Comparar {picked.map((g) => cap(g.brand)).join(" × ")}</a>
          : picked.length === 1 ? <span className="go ghost" style={{ flex: 1 }}>Marque mais um para comparar</span>
          : <a className="go dark" href={best?.items[0].url || "#"} data-id={best?.items[0].id} data-seller={best ? sellerName(best.items[0].seller) : undefined} rel="sponsored nofollow noopener" target="_blank">Ver a melhor oferta</a>}
        {alerts ? <a className="ico" href="#alerta" aria-label="Avisar quando baixar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10 21a2 2 0 004 0" /></svg></a> : null}
      </div>
    </section>
  );
}

/** Histórico só quando diz algo: ≥ 2 dias e alguma variação. Antes disso, uma linha de texto em vez de um gráfico reto. */
function Hist({ g }: { g: Group }) {
  if (!g.series.length) return null;
  const ps = g.series.map((x) => x.p), lo = Math.min(...ps), hi = Math.max(...ps);
  if (g.series.length >= 2 && hi - lo >= 1) return <div className="hist"><h3>Menor preço por dia</h3><PriceChart series={g.series} label={`Histórico do ${cap(g.brand)} ${g.model}`} /></div>;
  const since = new Date(g.series[0].d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return <p className="hist-note">{g.series.length === 1 ? `Começamos a acompanhar hoje (${brl(lo)}).` : hi - lo < 1 ? `Preço estável em ${brl(lo)} desde ${since}.` : `Entre ${brl(lo)} e ${brl(hi)} desde ${since}.`} {g.series.length < 7 ? "O gráfico de tendência aparece após 7 dias." : ""}</p>;
}

/** Linha de vendedor: o modelo já está no cabeçalho do grupo; aqui só o que varia (loja, quantidade, frete, preço) e o botão. */
function SellerRow({ o, size }: { o: Offer; fmt?: (u: number) => string; size: string }) {
  const unit = unitOf(o);
  const rel = o.affiliate ? "sponsored nofollow noopener" : "nofollow noopener";
  return (
    <li>
      <a href={o.url} data-id={o.id} data-seller={sellerName(o.seller)} rel={rel} target="_blank">
        <span className="what"><span className="brand">{sellerLabel(o.seller, o.id)}</span><span className="meta">{o.quantity > 1 ? `anúncio de ${o.quantity} pneus` : "anúncio unitário"} · {o.freeShipping ? <b className="ship">frete grátis</b> : "frete à parte"}{o.sold ? ` · ${o.sold.toLocaleString("pt-BR")} vendidos` : ""}</span></span>
        <span className="price">{unit > 0 ? <Price v={unit} size="sm" /> : <span className="per">ver preço</span>}</span>
        <span className="go small">Ver na loja →</span>
      </a>
      <div className="seller-foot"><ReportLink itemId={o.id} size={size} /></div>
    </li>
  );
}

/** Lado a lado de 2–3 pneus com frase-resumo. A diferença é sempre contra o mais barato. */
function ComparePanel({ groups, perSet, onRemove, onClear }: { groups: Group[]; perSet: boolean; onRemove: (k: string) => void; onClear: () => void }) {
  const base = groups.reduce((a, g) => (g.min > 0 && (a == null || g.min < a.min) ? g : a), null as Group | null);
  const mostSold = groups.reduce((a, g) => { const s = g.items.reduce((x, o) => x + (o.sold || 0), 0); return s > a.s ? { g, s } : a; }, { g: null as Group | null, s: 0 }).g;
  const second = groups.filter((g) => g !== base && g.min > 0).sort((a, b) => a.min - b.min)[0];
  const mul = perSet ? 4 : 1;
  const rows: { label: string; cell: (g: Group) => React.ReactNode }[] = [
    { label: perSet ? "Jogo de 4" : "Por pneu", cell: (g) => g.min > 0 ? <strong className={g === base ? "win" : ""}>{brl(g.min * mul)}</strong> : "—" },
    { label: "Diferença", cell: (g) => g.min > 0 && base ? (g === base ? "mais barato" : `+${brl((g.min - base.min) * 4)} no jogo`) : "—" },
    { label: "Menor em 30 dias", cell: (g) => g.min30 != null ? <>{brl(g.min30 * mul)} <span className="muted">{g.min > g.min30 + 0.5 ? `(hoje +${brl((g.min - g.min30) * mul)})` : "(é hoje)"}</span></> : "—" },
    { label: "Tendência (7 d)", cell: (g) => g.series.length > 1 ? <><PriceChart series={g.series} small /> <span className={g.delta7 != null && g.delta7 < 0 ? "good" : "muted"}>{g.delta7 != null ? (Math.abs(g.delta7) < 1 ? "estável" : `${g.delta7 > 0 ? "+" : ""}${brl(g.delta7)}`) : ""}</span></> : <span className="muted">a partir de amanhã (1 dia de histórico)</span> },
    { label: "Quem vende", cell: (g) => `${g.sellers} ${g.sellers === 1 ? "loja" : "lojas"}${g.max > g.min ? ` (${brl(g.min * mul)} a ${brl(g.max * mul)})` : ""}` },
    { label: "Mais barato em", cell: (g) => sellerLabel(g.items[0]?.seller, g.items[0]?.id) },
    { label: "Faixa", cell: (g) => TIER_LABEL[brandTier(g.brand)] },
    { label: "Frete grátis", cell: (g) => g.items.some((o) => o.freeShipping) ? "sim" : "não" },
    { label: "Vendidos", cell: (g) => { const n = g.items.reduce((a, o) => a + (o.sold || 0), 0); return n ? n.toLocaleString("pt-BR") : "—"; } },
  ];
  return (
    <div className="compare" role="region" aria-label="Comparação lado a lado" style={{ marginTop: 12 }}>
      {base ? <p>O <b>{cap(base.brand)}</b> {second ? <>sai <b style={{ color: "var(--good)" }}>{brl((second.min - base.min) * 4)} mais barato no jogo</b> que o {cap(second.brand)}</> : "é o mais barato"}{base.sellers > 1 ? ` e tem ${base.sellers} vendedores` : ""}.{mostSold && mostSold !== base ? ` O ${cap(mostSold.brand)} é o mais vendido.` : ""}</p> : null}
      <div className="tablewrap">
        <table>
          <thead><tr><th><button type="button" className="lnk" onClick={onClear}>limpar</button></th>{groups.map((g) => <th key={g.key}><div className="col">{g.items[0]?.thumbnail ? <img src={g.items[0].thumbnail} alt="" width={44} height={44} /> : null}<span className="brand">{cap(g.brand) || "Pneu"}</span><span className="model">{g.model}</span><button type="button" className="lnk" onClick={() => onRemove(g.key)}>tirar</button></div></th>)}</tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{groups.map((g) => <td key={g.key}>{r.cell(g)}</td>)}</tr>)}
            <tr><th scope="row"></th>{groups.map((g) => <td key={g.key}>{g.items[0] ? <a className={`go small${g === base ? "" : " dark"}`} href={g.items[0].url} data-id={g.items[0].id} data-seller={sellerName(g.items[0].seller)} rel={g.items[0].affiliate ? "sponsored nofollow noopener" : "nofollow noopener"} target="_blank">Ver oferta</a> : null}</td>)}</tr>
          </tbody>
        </table>
      </div>
      {groups.length < 3 ? <p className="fine" style={{ padding: "0 8px 6px" }}>Marque mais um na lista para comparar três.</p> : null}
    </div>
  );
}
