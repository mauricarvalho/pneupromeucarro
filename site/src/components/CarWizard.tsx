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
const BODIES: Record<Kind, { body: string; win: string; wheels: [number, number]; h: number; r0: number; extra?: string }> = {
  compact: { body: "M26 62 L26 46 Q26 42 30 42 L50 42 L62 26 Q65 22 70 22 L116 22 Q124 22 128 28 L140 42 L164 42 Q172 42 172 48 L172 62 Z", win: "M64 40 L72 26 L114 26 L128 40 Z M96 26 L96 40", wheels: [58, 144], h: 62, r0: 12.5 },
  hatch:   { body: "M16 62 L16 44 Q16 40 20 40 L44 40 L60 22 Q63 18 68 18 L124 18 Q132 18 136 24 L152 40 L180 40 Q188 40 188 46 L188 62 Z", win: "M62 38 L70 22 L122 22 L140 38 Z M98 22 L98 38", wheels: [54, 154], h: 62, r0: 13.5 },
  sedan:   { body: "M8 62 L8 46 Q8 42 12 42 L38 42 L56 24 Q59 20 64 20 L120 20 Q128 20 134 26 L150 42 L190 42 Q198 42 198 48 L198 62 Z", win: "M58 40 L66 24 L118 24 L140 40 Z M96 24 L96 40", wheels: [48, 160], h: 62, r0: 13.5 },
  suv:     { body: "M12 60 L12 34 Q12 30 16 30 L36 30 L50 14 Q53 10 58 10 L138 10 Q143 10 146 14 L164 30 L188 30 Q196 30 196 36 L196 60 Z", win: "M52 28 L60 14 L136 14 L156 28 Z M98 14 L98 28", wheels: [52, 156], h: 62, r0: 16, extra: "M60 8 L136 8" },
  pickup:  { body: "M6 60 L6 40 Q6 36 10 36 L58 36 L70 16 Q72 12 76 12 L110 12 Q114 12 116 15 L126 36 L198 36 Q202 36 202 40 L202 60 Z M126 36 L126 22 L198 22 L198 36", win: "M72 34 L78 18 L110 18 L120 34 Z", wheels: [46, 170], h: 62, r0: 16.5 },
  van:     { body: "M12 62 L12 28 Q12 22 18 22 L46 22 L56 10 Q58 8 62 8 L186 8 Q194 8 194 16 L194 62 Z", win: "M50 26 L58 12 L188 12 L188 26 Z M100 12 L100 26 M146 12 L146 26", wheels: [48, 160], h: 62, r0: 14 },
};
function CarSvg({ kind, lit, label, size }: { kind: Kind; lit: boolean; label?: string; size?: string }) {
  const b = BODIES[kind];
  // 175/70 R14 ≈ 596 mm → r 14; 265/60 R18 ≈ 775 mm → r 18. Aro proporcional ao diâmetro do aro.
  const m = size?.match(/(\d{3})\/(\d{2})\s*R(\d{2})/);
  const diam = m ? +m[3] * 25.4 + 2 * (+m[1] * +m[2]) / 100 : 620;
  const r = m ? Math.max(12, Math.min(20, 14 + (diam - 596) / 45)) : b.r0;
  const rr = m ? Math.max(5, Math.min(11, (+m[3] - 13) * 0.8 + 5.5)) : b.r0 * 0.5;
  const cy = b.h;
  return (
    <svg viewBox="0 0 208 88" className={`carsvg ${kind}${lit ? " lit" : ""}`}>
      <path d={b.body} className="body" />
      <path d={b.win} className="win" />
      {b.extra ? <path d={b.extra} className="win" /> : null}
      {b.wheels.map((cx) => (
        <g key={cx} className="wheel">
          <circle cx={cx} cy={cy} r={r} className="tire" />
          <circle cx={cx} cy={cy} r={rr} className="rim" />
          <circle cx={cx} cy={cy} r={r + 3} className="halo" />
        </g>
      ))}
      <rect x="4" y={cy + r + 2} width="200" height="2" rx="1" className="ground" />
      {lit && label ? <g className="tag"><rect x="62" y={cy + 6} width="84" height="18" rx="9" /><text x="104" y={cy + 19} textAnchor="middle">{label}</text></g> : null}
    </svg>
  );
}
