"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ASPECTS, RIMS, WIDTHS, alternatives, diameterDelta, geometry, label, parseDim, realSpeed, rimWidths, slugOf, type Dim } from "@/lib/tireCalc";

type Props = { a?: string; b?: string; known?: string[]; compact?: boolean };
const fmt = (v: number, d = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (v: number) => { const r = Math.round(v * 10) / 10 || 0; return `${r > 0 ? "+" : ""}${fmt(r)}%`; };

/** Calculadora de medidas: compara a original com uma substituta (diâmetro, circunferência, rotações/km,
 *  velocímetro, tala) com desenho em escala, e sugere medidas dentro de ±3%. Tudo no cliente. */
export default function TireCalc({ a = "185-65-r15", b, known = [], compact = false }: Props) {
  const [A, setA] = useState<Dim>(parseDim(a) || { width: 185, aspect: 65, rim: 15 });
  const [B, setB] = useState<Dim>(parseDim(b || "") || { ...(parseDim(a) || { width: 185, aspect: 65, rim: 15 }), rim: (parseDim(a)?.rim || 15) + 1, aspect: Math.max(25, (parseDim(a)?.aspect || 65) - 10) });
  const [unit, setUnit] = useState<"mm" | "in">("mm");
  const [altRim, setAltRim] = useState<number | 0>(0);
  const ga = geometry(A), gb = geometry(B);
  const delta = diameterDelta(A, B);
  const ok = Math.abs(delta) <= 3;
  const alts = useMemo(() => alternatives(A, 3, altRim || undefined).slice(0, 18), [A, altRim]);
  const knownSet = useMemo(() => new Set(known), [known]);
  const u = (mm: number) => (unit === "mm" ? `${fmt(mm)} mm` : `${fmt(mm / 25.4, 2)}"`);

  // Desenho em escala: o maior diâmetro ocupa 180 px.
  const scale = 176 / Math.max(ga.diameter, gb.diameter);
  const Tire = ({ d, g, x, n }: { d: Dim; g: ReturnType<typeof geometry>; x: number; n: number }) => {
    const r = (g.diameter * scale) / 2, rr = (d.rim * 25.4 * scale) / 2, w = d.width * scale * 0.6;
    const cy = 98, wx = x + 60 + r; // roda à direita do perfil, sem invadir o próximo par
    return (
      <g>
        {/* perfil (visto de frente): largura × altura do flanco */}
        <rect x={x - w / 2} y={cy - r} width={w} height={r * 2} rx={w * 0.18} fill="#1c1f22" />
        <rect x={x - w / 2 + 3} y={cy - rr} width={w - 6} height={rr * 2} rx={3} fill="#d9d9d4" />
        <text x={x} y={cy + r + 14} textAnchor="middle" fontSize="11" fill="var(--muted)">{d.width} mm</text>
        {/* roda (vista de lado) */}
        <circle cx={wx} cy={cy} r={r} fill="#1c1f22" />
        <circle cx={wx} cy={cy} r={rr} fill="#d9d9d4" />
        <circle cx={wx} cy={cy} r={rr * 0.82} fill="none" stroke="#b9b9b3" strokeWidth="2" />
        <circle cx={wx} cy={cy} r={16} fill={n === 1 ? "var(--fg)" : "var(--accent)"} />
        <text x={wx} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={n === 1 ? "#fff" : "#111315"}>{n}</text>
        <text x={wx} y={cy + r + 14} textAnchor="middle" fontSize="11" fill="var(--muted)">Ø {u(g.diameter)}</text>
      </g>
    );
  };

  const Sel = ({ d, set, name }: { d: Dim; set: (d: Dim) => void; name: string }) => (
    <fieldset className="tc-sel">
      <legend>{name}</legend>
      <label><span>Largura</span><select value={d.width} onChange={(e) => set({ ...d, width: +e.target.value })}>{WIDTHS.map((w) => <option key={w} value={w}>{w}</option>)}</select></label>
      <label><span>Perfil</span><select value={d.aspect} onChange={(e) => set({ ...d, aspect: +e.target.value })}>{ASPECTS.map((w) => <option key={w} value={w}>{w}</option>)}</select></label>
      <label><span>Aro</span><select value={d.rim} onChange={(e) => set({ ...d, rim: +e.target.value })}>{RIMS.map((w) => <option key={w} value={w}>{w}</option>)}</select></label>
      <small className="muted">Tala: {(() => { const t = rimWidths(d); return `${fmt(t.min)}" a ${fmt(t.max)}" (ideal ${fmt(t.ideal)}")`; })()}</small>
    </fieldset>
  );

  return (
    <div className={`tc ${compact ? "compact" : ""}`}>
      <div className="tc-grid">
        <div className="tc-inputs">
          <Sel d={A} set={setA} name="Medida 1 · original" />
          <Sel d={B} set={setB} name="Medida 2 · substituta" />
          <div className="tc-unit"><span>Unidade</span><button type="button" className={unit === "mm" ? "on" : ""} onClick={() => setUnit("mm")}>mm</button><button type="button" className={unit === "in" ? "on" : ""} onClick={() => setUnit("in")}>pol.</button></div>
        </div>

        <div className="tc-out">
          <svg viewBox="0 0 540 226" role="img" aria-label={`Comparação em escala entre ${label(A)} e ${label(B)}`}>
            <Tire d={A} g={ga} x={40} n={1} />
            <Tire d={B} g={gb} x={300} n={2} />
          </svg>
          <div className={`tc-verdict ${ok ? "ok" : "bad"}`}>
            <strong>{pct(delta)}</strong>
            <span>{ok ? "dentro da tolerância usual de ±3% no diâmetro" : "fora da tolerância usual de ±3%: velocímetro, ABS e folga na caixa de roda podem ser afetados"}</span>
          </div>
          <div className="tc-tablewrap"><table className="tc-table">
            <thead><tr><th>Medida</th><th>1 · {label(A)}</th><th>2 · {label(B)}</th><th>Diferença</th></tr></thead>
            <tbody>
              <tr><td>Diâmetro</td><td>{u(ga.diameter)}</td><td>{u(gb.diameter)}</td><td className={ok ? "" : "bad"}>{pct(delta)}</td></tr>
              <tr><td>Circunferência</td><td>{u(ga.circumference)}</td><td>{u(gb.circumference)}</td><td className={ok ? "" : "bad"}>{pct(delta)}</td></tr>
              <tr><td>Altura do flanco</td><td>{u(ga.sidewall)}</td><td>{u(gb.sidewall)}</td><td>{u(gb.sidewall - ga.sidewall)}</td></tr>
              <tr><td>Rotações por km</td><td>{fmt(ga.revsPerKm, 0)}</td><td>{fmt(gb.revsPerKm, 0)}</td><td>{fmt(gb.revsPerKm - ga.revsPerKm, 0)}</td></tr>
            </tbody>
          </table></div>
          <div className="tc-speed">
            <span>Velocímetro marca</span>{[40, 60, 80, 100, 120].map((v) => <b key={v}>{v}</b>)}
            <span>Velocidade real</span>{[40, 60, 80, 100, 120].map((v) => <em key={v} className={ok ? "" : "bad"}>{fmt(realSpeed(A, B, v))}</em>)}
          </div>
        </div>
      </div>

      {!compact ? (
        <div className="tc-alts">
          <div className="sec-head"><h2>Medidas equivalentes a {label(A)}</h2>
            <span className="tc-rimpick">aro: <button type="button" className={altRim === 0 ? "on" : ""} onClick={() => setAltRim(0)}>todos</button>{[A.rim, A.rim + 1, A.rim + 2].map((r) => <button key={r} type="button" className={altRim === r ? "on" : ""} onClick={() => setAltRim(r)}>{r}</button>)}</span>
          </div>
          <p className="muted">Diâmetro dentro de ±3% do original, da menor para a maior variação. Clique para usar como Medida 2; as que temos ofertas levam para os preços.</p>
          <ul className="tc-altlist">
            {alts.map(({ dim, delta: d }) => (
              <li key={slugOf(dim)}>
                <button type="button" onClick={() => setB(dim)}>{label(dim)}</button>
                <span className={Math.abs(d) <= 1.5 ? "good" : ""}>{pct(d)}</span>
                {knownSet.has(slugOf(dim)) ? <Link href={`/pneu/${slugOf(dim)}`}>ver preços →</Link> : <span className="muted">—</span>}
              </li>
            ))}
          </ul>
          <p className="trust">Referência geométrica, não homologação. Antes de trocar de medida confira o manual, a largura da roda (tala) e os índices de carga e velocidade; medidas fora do original podem exigir aprovação do fabricante e afetar seguro e vistoria.</p>
        </div>
      ) : null}
    </div>
  );
}
