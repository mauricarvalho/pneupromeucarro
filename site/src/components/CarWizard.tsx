"use client";
import { useEffect, useMemo, useState } from "react";
import Price from "@/components/Price";
import PriceChart from "@/components/PriceChart";
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
import { BODIES, kindOf, type Kind } from "./carBodies";

type Index = Record<string, Record<string, { nome: string; anos: [number, number] }>>;
type Cheap = { price: number; brand: string | null; seller: string | null; ml?: boolean; n: number; free: boolean } | null;
type Version = { versao: string; sizes: { canonical: string; slug: string; cheapest: Cheap; avg?: { avg: number; days: number } | null; series?: { d: string; p: number }[] }[] };

const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cap = (s: string) => s ? s.charAt(0) + s.slice(1).toLowerCase() : "";
/** Assistente "qual pneu pro meu carro": marca → modelo → ano → (versão) → medida e pneu mais barato. Mesmo componente na home e no embed. */
export default function CarWizard({ index, siteUrl = "", embed = false }: { index: Index; siteUrl?: string; embed?: boolean }) {
  const marcas = useMemo(() => Object.keys(index).sort((a, b) => a.localeCompare(b)), [index]);
  const [marca, setMarca] = useState(""); const [modelo, setModelo] = useState(""); const [ano, setAno] = useState(0); const [vi, setVi] = useState(0);
  const [data, setData] = useState<{ versions: Version[] } | null>(null); const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const modelos = useMemo(() => Object.entries(index[marca] || {}).sort((a, b) => a[1].nome.localeCompare(b[1].nome)), [index, marca]);
  const anos = useMemo(() => { const e = index[marca]?.[modelo]; if (!e) return []; const out: number[] = []; for (let y = e.anos[1]; y >= e.anos[0]; y--) out.push(y); return out; }, [index, marca, modelo]);
  const step = !marca ? 1 : !modelo ? 2 : !ano ? 3 : 4;
  useEffect(() => {
    if (step !== 4) { setData(null); return; }
    let on = true; setBusy(true);
    fetch(`${siteUrl}/api/wizard?marca=${slugify(marca)}&modelo=${modelo}&ano=${ano}`).then((r) => r.json()).then((j) => { if (on) { setData(j); setVi(0); } }).catch(() => on && setData({ versions: [] })).finally(() => on && setBusy(false));
    return () => { on = false; };
  }, [step, marca, modelo, ano, siteUrl]);

  // Versões que têm a mesma medida viram uma só opção (o que importa é a medida, não o nome da versão)
  const groups = useMemo(() => {
    const m = new Map<string, { key: string; names: string[]; sizes: Version["sizes"] }>();
    for (const v of data?.versions || []) { const key = v.sizes.map((s) => s.slug).join("+"); const g = m.get(key) || { key, names: [], sizes: v.sizes }; g.names.push(v.versao); m.set(key, g); }
    return [...m.values()];
  }, [data]);
  const g = groups[Math.min(vi, groups.length - 1)];
  const best = g ? [...g.sizes].filter((s) => s.cheapest).sort((a, b) => a.cheapest!.price - b.cheapest!.price)[0] || g.sizes[0] : null;
  const modeloNome = index[marca]?.[modelo]?.nome || "";
  const kind = kindOf(modeloNome);
  const carHref = `${siteUrl}/carro/${slugify(marca)}/${modelo}/${ano}${embed ? "?utm_source=embed&utm_medium=wizard" : ""}`;
  const filteredMarcas = q ? marcas.filter((m) => m.toLowerCase().includes(q.toLowerCase())) : marcas;

  return (
    <div className={`wiz${embed ? " embed-wiz" : ""}`} data-step={step}>
      <div className="wiz-car" aria-hidden="true"><CarSvg kind={kind} lit={step >= 4 && !!best} label={best?.canonical} size={best?.canonical} /></div>
      <div className="wiz-body">
        <ol className="wiz-steps">
          {[["Marca", marca], ["Modelo", modeloNome], ["Ano", ano ? String(ano) : ""], ["Pneu", best?.canonical || ""]].map(([l, v], i) => (
            <li key={l} className={step === i + 1 ? "on" : step > i + 1 ? "done" : ""}><button type="button" disabled={step <= i + 1} onClick={() => { if (i === 0) { setMarca(""); setModelo(""); setAno(0); } else if (i === 1) { setModelo(""); setAno(0); } else if (i === 2) setAno(0); }}><i>{step > i + 1 ? "✓" : i + 1}</i><span>{l}</span>{v ? <b>{v}</b> : null}</button></li>
          ))}
        </ol>

        {step === 1 ? (
          <div className="wiz-pane">
            <h3>Qual é a marca do seu carro?</h3>
            {marcas.length > 12 ? <input className="wiz-q" placeholder="digite para filtrar" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
            <div className="wiz-chips">{filteredMarcas.map((m) => <button key={m} type="button" onClick={() => { setMarca(m); setQ(""); }}>{m}</button>)}</div>
          </div>
        ) : step === 2 ? (
          <div className="wiz-pane">
            <h3>{marca}: qual modelo?</h3>
            <div className="wiz-chips">{modelos.map(([slug, e]) => <button key={slug} type="button" onClick={() => setModelo(slug)}>{e.nome}</button>)}</div>
          </div>
        ) : step === 3 ? (
          <div className="wiz-pane">
            <h3>{marca} {modeloNome}: de que ano?</h3>
            <div className="wiz-chips years">{anos.map((y) => <button key={y} type="button" onClick={() => setAno(y)}>{y}</button>)}</div>
          </div>
        ) : (
          <div className="wiz-pane result">
            {busy || !data ? <p className="muted">procurando a medida e o menor preço…</p> : !g ? <p className="muted">Não temos a medida desse ano. <a href={`${siteUrl}/pneu`}>Procure pela medida gravada no pneu →</a></p> : (
              <>
                {groups.length > 1 ? <div className="wiz-ver"><span>Versão:</span>{groups.map((x, i) => <button key={x.key} type="button" className={i === vi ? "on" : ""} onClick={() => setVi(i)}>{x.names[0].split(" / ")[0]}{x.names.length > 1 ? ` +${x.names.length - 1}` : ""}</button>)}</div> : null}
                <p className="wiz-size">Medida de fábrica: <b>{g.sizes.map((s) => s.canonical).join(" ou ")}</b></p>
                {best?.cheapest ? (
                  <div className="wiz-best">
                    <span className="lbl">Pneu mais barato hoje · {best.canonical}</span>
                    <div className="row">
                      <span className="what"><b>{cap(best.cheapest.brand || "") || "Pneu"}</b><span>{best.cheapest.seller || (best.cheapest.ml ? "Mercado Livre" : "loja parceira")}{best.cheapest.ml && best.cheapest.seller ? " · Mercado Livre" : ""}{best.cheapest.free ? " · frete grátis" : ""} · {best.cheapest.n} anúncios nesta medida</span></span>
                      <span className="price ctx">
                        <Price v={best.cheapest.price} size="xl" />
                        <span>por pneu · jogo <b>{brl(best.cheapest.price * 4)}</b></span>
                        {best.avg && best.avg.days >= 2 ? (Math.abs(best.cheapest.price - best.avg.avg) < 2 ? <span className="ctx-avg muted">na média dos últimos {best.avg.days} dias</span> : best.cheapest.price < best.avg.avg ? <span className="ctx-avg good">{brl(best.avg.avg - best.cheapest.price)} abaixo da média do mês</span> : <span className="ctx-avg bad">{brl(best.cheapest.price - best.avg.avg)} acima da média do mês</span>) : null}
                        {best.series && best.series.length >= 2 ? <PriceChart series={best.series} small label={`Mediana de ${best.canonical} nos últimos ${best.series.length} dias`} /> : null}
                      </span>
                    </div>
                    <a className="go" href={carHref}>Ver as ofertas do {marca} {modeloNome} {ano} →</a>
                  </div>
                ) : <a className="go" href={carHref}>Ver ofertas de {best?.canonical} →</a>}
                <button type="button" className="lnk" onClick={() => { setMarca(""); setModelo(""); setAno(0); }}>outro carro</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Silhuetas originais em vista lateral, uma por tipo de carroceria; roda e aro em escala com a medida escolhida. */
function CarSvg({ kind, lit, label, size }: { kind: Kind; lit: boolean; label?: string; size?: string }) {
  const b = BODIES[kind];
  // 175/70 R14 ≈ 596 mm → r 14; 265/60 R18 ≈ 775 mm → r 18. Aro proporcional ao diâmetro do aro.
  const m = size?.match(/(\d{3})\/(\d{2})\s*R(\d{2})/);
  const diam = m ? +m[3] * 25.4 + 2 * (+m[1] * +m[2]) / 100 : 620;
  const r = m ? Math.max(12, Math.min(20, 14 + (diam - 596) / 45)) : b.r0;
  const rr = m ? Math.max(5.5, Math.min(11.5, (+m[3] - 13) * 0.8 + 6)) : b.r0 * 0.52;
  const cy = 70;
  return (
    <svg viewBox="0 0 240 104" className={`carsvg ${kind}${lit ? " lit" : ""}`} role="img" aria-label={b.label}>
      <rect x="4" y={cy + r + 2} width="232" height="2" rx="1" className="ground" />
      <path d={b.body} className="body" />
      {b.wheels.map((cx) => <circle key={`a${cx}`} cx={cx} cy={cy} r={r + 3.5} className="arch" />)}
      <path d={b.glass} className="glass" />
      <path d={b.lines} className="line" />
      {b.wheels.map((cx) => (
        <g key={cx} className="wheel">
          <circle cx={cx} cy={cy} r={r} className="tire" />
          <circle cx={cx} cy={cy} r={rr} className="rim" />
          <circle cx={cx} cy={cy} r={rr * 0.35} className="hub" />
          <circle cx={cx} cy={cy} r={r + 3} className="halo" />
        </g>
      ))}
      {lit && label ? <g className="tag"><rect x="78" y={cy + 12} width="84" height="18" rx="9" /><text x="120" y={cy + 25} textAnchor="middle">{label}</text></g> : null}
    </svg>
  );
}
