"use client";
import { useMemo, useState } from "react";
import Link from "next/link";

// Geometria ETRTO: altura do flanco = largura × perfil; diâmetro = aro + 2 flancos. Tudo em mm, sem fator de deformação
// (o pneu carregado é ~3% menor, mas a DIFERENÇA entre duas medidas é o que importa e ela se mantém).
const WIDTHS = Array.from({ length: 43 }, (_, i) => 125 + i * 5);
const ASPECTS = Array.from({ length: 13 }, (_, i) => 25 + i * 5);
const RIMS = Array.from({ length: 13 }, (_, i) => 12 + i);
const SPEEDS = [40, 60, 80, 100, 120];

export type Size = { w: number; a: number; r: number };
export function geom(s: Size) {
  const side = (s.w * s.a) / 100;
  const d = s.r * 25.4 + 2 * side;
  const c = Math.PI * d;
  return { side, d, c, rev: 1e6 / c };
}
// Faixa de tala (largura do aro, em polegadas) — regra prática ETRTO: tala de medição ≈ 70% da largura (perfil ≥ 50)
// ou 85% (perfil < 50); mínima −0,5", máxima +1" (+0,5" em perfil baixo). Arredonda a 0,5".
export function rimRange(s: Size) {
  const k = s.a >= 50 ? 0.7 : 0.85;
  const ideal = Math.round(((s.w / 25.4) * k) * 2) / 2;
  return { min: ideal - 0.5, ideal, max: ideal + (s.a >= 50 ? 1 : 0.5) };
}
export const label = (s: Size) => `${s.w}/${s.a} R${s.r}`;
export const slugOf = (s: Size) => `${s.w}-${s.a}-r${s.r}`;
export function parseSlug(x?: string | null): Size | null {
  const m = /^(\d{3})-(\d{2})-r(\d{2})$/i.exec(x || "");
  return m ? { w: +m[1], a: +m[2], r: +m[3] } : null;
}
const mm = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function Field({ s, set, title, hint }: { s: Size; set: (s: Size) => void; title: string; hint: string }) {
  const rr = rimRange(s);
  return (
    <fieldset className="calc-f">
      <legend>{title} <small>{hint}</small></legend>
      <div className="calc-sel">
        <label><span>Largura</span><select value={s.w} onChange={(e) => set({ ...s, w: +e.target.value })}>{WIDTHS.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label><span>Perfil</span><select value={s.a} onChange={(e) => set({ ...s, a: +e.target.value })}>{ASPECTS.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label><span>Aro</span><select value={s.r} onChange={(e) => set({ ...s, r: +e.target.value })}>{RIMS.map((v) => <option key={v}>{v}</option>)}</select></label>
      </div>
      <p className="calc-rim"><span>Tala da roda:</span> mín. <b>{rr.min}"</b> · ideal <b>{rr.ideal}"</b> · máx. <b>{rr.max}"</b></p>
    </fieldset>
  );
}

/** Desenho em escala: perfil lateral (largura × altura) e vista frontal (diâmetro). Escala comum às duas medidas. */
function Drawing({ a, b }: { a: Size; b: Size }) {
  const ga = geom(a), gb = geom(b);
  const S = 0.5; // px por mm
  const H = Math.max(ga.d, gb.d) * S + 40;
  const W = 760;
  const tire = (s: Size, g: ReturnType<typeof geom>, x: number, n: number) => {
    const w = s.w * S, h = g.d * S, y = (H - h) / 2 + 10, rim = s.r * 25.4 * S;
    return (
      <g key={`t${n}`}>
        <rect x={x - w / 2} y={y} width={w} height={h} rx={8} fill="#1b1d1f" />
        <rect x={x - w / 2 + 3} y={y + 3} width={w - 6} height={h - 6} rx={6} fill="none" stroke="#3a3d40" strokeWidth={1} />
        <rect x={x - w / 2 + 5} y={y + g.side * S} width={w - 10} height={rim} fill="#9aa0a6" rx={3} />
        <circle cx={x} cy={y + h / 2} r={12} fill={n === 1 ? "var(--fg)" : "var(--accent)"} /><text x={x} y={y + h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={n === 1 ? "#fff" : "#111315"}>{n}</text>
        <text x={x} y={y + h + 16} textAnchor="middle" fontSize={11} fill="var(--muted)">{s.w} mm</text>
        <text x={x - w / 2 - 6} y={y + h / 2 + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{Math.round(g.d)}</text>
      </g>
    );
  };
  const wheel = (s: Size, g: ReturnType<typeof geom>, x: number, n: number) => {
    const R = (g.d * S) / 2, r = (s.r * 25.4 * S) / 2, cy = H / 2 + 10;
    return (
      <g key={`w${n}`}>
        <circle cx={x} cy={cy} r={R} fill="#1b1d1f" />
        <circle cx={x} cy={cy} r={r} fill="#d6d9dc" />
        {Array.from({ length: 5 }, (_, i) => { const t = (i / 5) * Math.PI * 2; return <line key={i} x1={x} y1={cy} x2={x + Math.cos(t) * (r - 4)} y2={cy + Math.sin(t) * (r - 4)} stroke="#8d939a" strokeWidth={5} strokeLinecap="round" />; })}
        <circle cx={x} cy={cy} r={12} fill={n === 1 ? "var(--fg)" : "var(--accent)"} /><text x={x} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={n === 1 ? "#fff" : "#111315"}>{n}</text>
        <text x={x} y={cy - R - 6} textAnchor="middle" fontSize={11} fill="var(--muted)">{s.r}"</text>
        <text x={x} y={cy + R + 16} textAnchor="middle" fontSize={11} fill="var(--muted)">{Math.round(g.rev)} rot/km</text>
      </g>
    );
  };
  const ra = (ga.d * S) / 2, rb = (gb.d * S) / 2;
  return (
    <svg className="calc-svg" viewBox={`0 0 ${W} ${H + 30}`} role="img" aria-label={`Comparação visual ${label(a)} e ${label(b)}`}>
      {tire(a, ga, 70, 1)}{tire(b, gb, 70 + a.w * S / 2 + b.w * S / 2 + 30, 2)}
      {wheel(a, ga, 330 + ra, 1)}{wheel(b, gb, 330 + ra * 2 + 40 + rb, 2)}
    </svg>
  );
}

export default function SizeCalculator({ initialA, initialB }: { initialA?: Size | null; initialB?: Size | null }) {
  const [a, setA] = useState<Size>(initialA || { w: 185, a: 65, r: 15 });
  const [b, setB] = useState<Size>(initialB || { w: 195, a: 55, r: 16 });
  const ga = geom(a), gb = geom(b);
  const dd = ((gb.d - ga.d) / ga.d) * 100;
  const ok = Math.abs(dd) <= 3;
  // Equivalentes: para o aro da medida 2, todas as combinações com diâmetro dentro de ±3% da original, ordenadas pelo desvio.
  const equiv = useMemo(() => {
    const out: { s: Size; dev: number }[] = [];
    for (const w of WIDTHS) for (const asp of ASPECTS) { const s = { w, a: asp, r: b.r }; const dev = ((geom(s).d - ga.d) / ga.d) * 100; if (Math.abs(dev) <= 3 && Math.abs(w - a.w) <= 30) out.push({ s, dev }); }
    return out.sort((x, y) => Math.abs(x.dev) - Math.abs(y.dev)).slice(0, 8);
  }, [a, b.r, ga.d]);
  const rows: [string, string, string, string, boolean | null][] = [
    ["Altura do flanco (mm)", mm(ga.side), mm(gb.side), mm(gb.side - ga.side), null],
    ["Diâmetro externo (mm)", mm(ga.d), mm(gb.d), pct(dd), ok],
    ["Circunferência (mm)", mm(ga.c), mm(gb.c), pct(dd), ok],
    ["Rotações por km", Math.round(ga.rev).toString(), Math.round(gb.rev).toString(), Math.round(gb.rev - ga.rev).toString(), null],
    ["Altura do carro (mm)", "—", "—", pct((gb.d - ga.d) / 2 / ga.d * 100).replace("%", "") + " mm ≈ " + mm((gb.d - ga.d) / 2), null],
  ];
  return (
    <div className="calc">
      <div className="calc-in">
        <Field s={a} set={setA} title="Medida 1" hint="original do veículo" />
        <Field s={b} set={setB} title="Medida 2" hint="a que você quer colocar" />
        <p className={`calc-verdict ${ok ? "ok" : "bad"}`}>{ok ? `Diâmetro ${pct(dd)}: dentro da tolerância usual de ±3%. Confira o espaço na caixa de roda e a tala.` : `Diâmetro ${pct(dd)}: fora da tolerância de ±3%. O velocímetro erra ${Math.abs(dd).toFixed(1)}% e o ABS/controle de estabilidade podem reagir diferente. Veja equivalentes abaixo.`}</p>
      </div>
      <div className="calc-out">
        <Drawing a={a} b={b} />
        <div className="tablewrap"><table className="calc-t">
          <thead><tr><th>Medida</th><th>1 · {label(a)}</th><th>2 · {label(b)}</th><th>Diferença</th></tr></thead>
          <tbody>{rows.map(([k, x, y, d, good]) => <tr key={k}><td>{k}</td><td>{x}</td><td>{y}</td><td className={good == null ? "" : good ? "good" : "bad"}>{d}{good == null ? "" : good ? " ✓" : " ✕"}</td></tr>)}</tbody>
        </table></div>
        <div className="calc-speed">
          <div><b>Velocímetro marca</b>{SPEEDS.map((v) => <span key={v}>{v} km/h</span>)}</div>
          <div><b>Velocidade real com a 2</b>{SPEEDS.map((v) => <strong key={v} className={ok ? "" : "bad"}>{(v * gb.d / ga.d).toFixed(1)}</strong>)}</div>
        </div>
        {equiv.length ? (
          <div>
            <h3>Equivalentes em aro {b.r}" (até ±3% da medida 1)</h3>
            <ul className="calc-eq">{equiv.map(({ s, dev }) => <li key={label(s)}><button type="button" onClick={() => setB(s)} className={label(s) === label(b) ? "on" : ""}>{label(s)} <small>{pct(dev)}</small></button> <Link href={`/pneu/${slugOf(s)}`}>preços</Link></li>)}</ul>
          </div>
        ) : null}
        <p className="muted" style={{ fontSize: 13 }}>Medidas nominais ETRTO; o pneu real varia 1–2% entre fabricantes. Tolerância de ±3% é a prática do mercado, não norma; na dúvida, o manual do veículo manda.</p>
      </div>
    </div>
  );
}
