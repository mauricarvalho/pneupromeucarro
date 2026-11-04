"use client";
import { useEffect, useMemo, useState } from "react";
import Price from "@/components/Price";

type Index = Record<string, Record<string, { nome: string; anos: [number, number] }>>;
type Cheap = { price: number; brand: string | null; seller: string | null; n: number; free: boolean } | null;
type Version = { versao: string; sizes: { canonical: string; slug: string; cheapest: Cheap }[] };

const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cap = (s: string) => s ? s.charAt(0) + s.slice(1).toLowerCase() : "";
const PICKUP = /hilux|s10|ranger|toro|strada|saveiro|amarok|montana|l200|frontier|maverick|oroch|rampage/i;
const SUV = /creta|compass|renegade|t-cross|tcross|kicks|hr-v|hrv|tracker|duster|nivus|tiguan|corolla cross|pulse|fastback|kardian|commander|taos|tucson|sportage|sw4|trailblazer|pajero|ecosport|captur|cr-v|rav4|equinox|haval|song|yuan|dolphin/i;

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
  const kind = PICKUP.test(modeloNome) ? "pickup" : SUV.test(modeloNome) ? "suv" : "hatch";
  const carHref = `${siteUrl}/carro/${slugify(marca)}/${modelo}/${ano}${embed ? "?utm_source=embed&utm_medium=wizard" : ""}`;
  const filteredMarcas = q ? marcas.filter((m) => m.toLowerCase().includes(q.toLowerCase())) : marcas;

  return (
    <div className={`wiz${embed ? " embed-wiz" : ""}`} data-step={step}>
      <div className="wiz-car" aria-hidden="true"><CarSvg kind={kind} lit={step >= 4 && !!best} label={best?.canonical} /></div>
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
                      <span className="what"><b>{cap(best.cheapest.brand || "") || "Pneu"}</b><span>{best.cheapest.seller || "loja parceira"}{best.cheapest.free ? " · frete grátis" : ""} · {best.cheapest.n} anúncios nesta medida</span></span>
                      <span className="price"><Price v={best.cheapest.price} size="lg" accent /><span>por pneu</span></span>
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

/** Silhuetas originais (hatch, SUV, picape) em vista lateral; as rodas acendem no passo final e mostram a medida. */
function CarSvg({ kind, lit, label }: { kind: "hatch" | "suv" | "pickup"; lit: boolean; label?: string }) {
  const body = kind === "pickup"
    ? "M14 58 L14 40 Q14 36 18 36 L52 36 L62 20 Q64 18 68 18 L98 18 Q102 18 104 21 L112 36 L112 36 L186 36 Q190 36 190 40 L190 58 Z"
    : kind === "suv"
    ? "M14 58 L14 38 Q14 34 18 34 L40 34 L56 16 Q58 14 62 14 L128 14 Q132 14 134 16 L156 34 L182 34 Q190 34 190 40 L190 58 Z"
    : "M16 58 L16 40 Q16 36 20 36 L44 36 L62 18 Q64 16 68 16 L120 16 Q126 16 130 20 L150 36 L178 36 Q188 36 188 42 L188 58 Z";
  const win = kind === "pickup" ? "M64 34 L70 22 L96 22 L104 34 Z" : kind === "suv" ? "M58 32 L64 19 L126 19 L146 32 Z M92 19 L92 32" : "M62 34 L70 20 L118 20 L138 34 Z M96 20 L96 34";
  const wheels = kind === "pickup" ? [52, 158] : [54, 150];
  return (
    <svg viewBox="0 0 204 84" className={`carsvg ${kind}${lit ? " lit" : ""}`}>
      <path d={body} className="body" />
      <path d={win} className="win" />
      {wheels.map((cx) => (
        <g key={cx} className="wheel">
          <circle cx={cx} cy="58" r="15" className="tire" />
          <circle cx={cx} cy="58" r="7" className="rim" />
          <circle cx={cx} cy="58" r="18" className="halo" />
        </g>
      ))}
      <rect x="10" y="73" width="184" height="2" rx="1" className="ground" />
      {lit && label ? <g className="tag"><rect x="62" y="62" width="80" height="18" rx="9" /><text x="102" y="75" textAnchor="middle">{label}</text></g> : null}
    </svg>
  );
}
