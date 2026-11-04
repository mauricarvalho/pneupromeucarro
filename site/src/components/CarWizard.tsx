"use client";
import { useEffect, useMemo, useState } from "react";
import Price from "@/components/Price";

type Index = Record<string, Record<string, { nome: string; anos: [number, number] }>>;
type Cheap = { price: number; brand: string | null; seller: string | null; n: number; free: boolean } | null;
type Version = { versao: string; sizes: { canonical: string; slug: string; cheapest: Cheap }[] };

const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cap = (s: string) => s ? s.charAt(0) + s.slice(1).toLowerCase() : "";
type Kind = "hatch" | "sedan" | "suv" | "pickup" | "van" | "compact";
const KINDS: [Kind, RegExp][] = [
  ["pickup", /hilux|s10|s-10|ranger|toro|strada|saveiro|amarok|montana|l200|triton|frontier|maverick|oroch|rampage|f-250|silverado|ram\b/i],
  ["van", /spin|doblo|doblò|kangoo|fiorino|partner|berlingo|expert|ducato|master|sprinter|hr\b|bongo|zafira|livina|carnival|sharan/i],
  ["suv", /creta|compass|renegade|t-cross|tcross|kicks|hr-v|hrv|wr-v|tracker|duster|nivus|tiguan|corolla cross|pulse|fastback|kardian|commander|taos|tucson|sportage|sw4|trailblazer|pajero|ecosport|captur|cr-v|rav4|equinox|haval|song|yuan|dolphin mini|territory|tiggo|jolion|land cruiser|x1|x3|q3|q5|gla|glc|evoque|discovery|outlander|asx|eclipse|xc|tr4|vitara|jimny|grand cherokee|cherokee|wrangler|bronco|blazer|tucson|santa fe|seltos|sorento|niro|3008|2008|5008|c3 aircross|c4 cactus|captiva|crossfox|crossover/i],
  ["sedan", /corolla(?! cross)|civic|virtus|cronos|onix plus|hb20s|prisma|cobalt|versa|sentra|city(?! hatch)|yaris sedan|jetta|logan|voyage|siena|grand siena|polo sedan|camry|accord|fusion|cruze(?! sport)|focus sedan|classic|fluence|c4 lounge|408|lancer|elantra|azera|cerato|k5|optima|a3 sedan|a4|c-class|série 3|3 series|model 3|bora|passat|arrizo|q50|altima|maxima|neon|linea|marea|vectra|astra sedan|corsa sedan|ka sedan|ka\+/i],
  ["compact", /\bup!?\b|mobi|kwid|uno|mille|ka\b|celta|gol\b|fox|march|picanto|i10|c1|107|108|500\b|twingo|smart|spark|agile|sandero(?! stepway)|argo|onix(?! plus)|hb20(?!s)|polo(?! sedan)|208|c3(?! aircross)|clio|fiesta|fit|etios|yaris(?! sedan)|golf|i30|soul|swift|ignis|punto|palio|siena|bravo|stilo|206|207|307|corsa|astra|vectra gt|focus|cruze sport|a3|a1|mini|118|classe a|dolphin|leaf|bolt|e-208|kona/i],
];
const kindOf = (name: string): Kind => KINDS.find(([, re]) => re.test(name))?.[0] || "hatch";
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

/** Silhuetas originais em vista lateral, uma por tipo de carroceria; roda e aro em escala com a medida escolhida. */
type Body = { body: string; glass: string; wheels: [number, number]; r0: number; extra?: string };
/** Vista lateral, frente à direita, viewBox 0 0 220 92; chão em y=78, eixo das rodas em y=66.
 *  Cada tipo tem proporção própria: altura da cabine, comprimento do porta-malas/caçamba, vão livre. */
const BODIES: Record<Kind, Body> = {
  compact: { body: "M34 66 V50 Q34 44 40 43 L54 41 L68 24 Q72 18 80 18 H130 Q140 18 146 26 L160 42 L176 44 Q184 45 184 52 V66 Q184 70 180 70 H38 Q34 70 34 66 Z", glass: "M62 41 L72 25 Q74 22 80 22 H104 V41 Z M110 41 V22 H130 Q136 22 140 27 L152 41 Z", wheels: [62, 158], r0: 12.5 },
  hatch:   { body: "M26 66 V46 Q26 40 32 39 L38 38 L50 18 Q54 13 62 13 H134 Q144 13 150 21 L170 40 L194 43 Q202 44 202 52 V66 Q202 70 198 70 H30 Q26 70 26 66 Z", glass: "M44 38 L54 18 Q56 17 62 17 H100 V38 Z M106 38 V17 H134 Q140 17 144 22 L162 38 Z", wheels: [56, 168], r0: 13.5 },
  sedan:   { body: "M14 66 V48 Q14 42 20 41 L52 39 L68 20 Q72 14 80 14 H136 Q146 14 152 22 L170 39 L202 42 Q208 43 208 50 V66 Q208 70 204 70 H18 Q14 70 14 66 Z", glass: "M60 39 L72 20 Q74 18 80 18 H108 V39 Z M114 39 V18 H136 Q142 18 146 23 L162 39 Z", wheels: [50, 170], r0: 13.5 },
  suv:     { body: "M18 64 V40 Q18 33 25 32 L44 31 L56 12 Q59 7 66 7 H142 Q150 7 156 14 L172 31 L198 34 Q206 35 206 43 V64 Q206 68 202 68 H22 Q18 68 18 64 Z", glass: "M50 31 L60 12 Q62 11 66 11 H104 V31 Z M110 31 V11 H142 Q147 11 150 15 L166 31 Z", wheels: [54, 168], r0: 16, extra: "M62 5 H146 M18 56 H206" },
  pickup:  { body: "M10 64 V36 Q10 32 14 32 H92 L98 12 Q100 8 106 8 H140 Q147 8 152 15 L164 32 L200 35 Q208 36 208 44 V64 Q208 68 204 68 H14 Q10 68 10 64 Z", glass: "M100 32 L106 12 H138 Q142 12 144 16 L156 32 Z", wheels: [46, 172], r0: 16.5, extra: "M14 36 H90 M92 32 V36" },
  van:     { body: "M14 66 V22 Q14 12 24 12 H148 Q160 12 168 20 L196 42 Q206 46 206 56 V66 Q206 70 202 70 H18 Q14 70 14 66 Z", glass: "M24 16 H70 V36 H24 Z M78 16 H126 V36 H78 Z M134 16 H148 Q154 16 158 20 L176 36 H134 Z", wheels: [50, 168], r0: 14 },
};
function CarSvg({ kind, lit, label, size }: { kind: Kind; lit: boolean; label?: string; size?: string }) {
  const b = BODIES[kind];
  // 175/70 R14 ≈ 596 mm → r 14; 265/60 R18 ≈ 775 mm → r 18. Aro proporcional ao diâmetro do aro.
  const m = size?.match(/(\d{3})\/(\d{2})\s*R(\d{2})/);
  const diam = m ? +m[3] * 25.4 + 2 * (+m[1] * +m[2]) / 100 : 620;
  const r = m ? Math.max(12, Math.min(20, 14 + (diam - 596) / 45)) : b.r0;
  const rr = m ? Math.max(5, Math.min(11, (+m[3] - 13) * 0.8 + 5.5)) : b.r0 * 0.5;
  const cy = 66;
  return (
    <svg viewBox="0 0 220 96" className={`carsvg ${kind}${lit ? " lit" : ""}`}>
      <rect x="6" y={cy + r + 2} width="208" height="2" rx="1" className="ground" />
      <path d={b.body} className="body" />
      {b.wheels.map((cx) => <circle key={`a${cx}`} cx={cx} cy={cy} r={r + 3.5} className="arch" />)}
      <path d={b.glass} className="glass" />
      {b.extra ? <path d={b.extra} className="line" /> : null}
      {b.wheels.map((cx) => (
        <g key={cx} className="wheel">
          <circle cx={cx} cy={cy} r={r} className="tire" />
          <circle cx={cx} cy={cy} r={rr} className="rim" />
          <circle cx={cx} cy={cy} r={rr * 0.35} className="hub" />
          <circle cx={cx} cy={cy} r={r + 3} className="halo" />
        </g>
      ))}
      {lit && label ? <g className="tag"><rect x="68" y={cy + 8} width="84" height="18" rx="9" /><text x="110" y={cy + 21} textAnchor="middle">{label}</text></g> : null}
    </svg>
  );
}
