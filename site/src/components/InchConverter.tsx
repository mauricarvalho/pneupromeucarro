"use client";
import { useState } from "react";
import Link from "next/link";
import { inchToMetric, metricToInch, geometry, label, slugOf, WIDTHS, ASPECTS, RIMS } from "@/lib/tireCalc";

const f = (v: number, d = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });

/** Conversor polegadas (31x10.50R15) ↔ métrico (265/75 R15), nos dois sentidos, com a conta aberta. */
export default function InchConverter({ known = [] }: { known?: string[] }) {
  const [od, setOd] = useState(31), [wi, setWi] = useState(10.5), [rim, setRim] = useState(15);
  const [m, setM] = useState({ width: 265, aspect: 70, rim: 17 });
  const toM = inchToMetric(od, wi, rim);
  const toI = metricToInch(m);
  const ks = new Set(known);
  return (
    <div className="conv">
      <section className="conv-box">
        <h2>Polegadas → métrico</h2>
        <div className="conv-row">
          <label><span>Diâmetro (pol.)</span><input type="number" step="0.5" min={20} max={44} value={od} onChange={(e) => setOd(+e.target.value)} /></label>
          <label><span>Largura (pol.)</span><input type="number" step="0.25" min={6} max={15} value={wi} onChange={(e) => setWi(+e.target.value)} /></label>
          <label><span>Aro</span><select value={rim} onChange={(e) => setRim(+e.target.value)}>{RIMS.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
        </div>
        {toM.options.map((o, i) => (
          <p className="conv-out" key={label(o.dim)} style={i ? { opacity: 0.8 } : undefined}><b style={i ? { fontSize: 22 } : undefined}>{label(o.dim)}</b><span className="muted" style={{ fontSize: 13 }}>{o.delta > 0 ? "+" : ""}{f(o.delta)}% no diâmetro ({f(geometry(o.dim).diameter / 25.4, 1)}")</span>{ks.has(slugOf(o.dim)) ? <Link href={`/pneu/${slugOf(o.dim)}`}>ver preços →</Link> : null}</p>
        ))}
        <p className="muted">Largura {f(toM.exact.width)} mm → {toM.options[0]?.dim.width} (largura comercial mais próxima); perfil exato {f(toM.exact.aspect)}%, entre os dois múltiplos de 5 acima. A primeira opção é a de diâmetro mais próximo; a segunda é a vizinha, que muitas tabelas também listam.</p>
      </section>
      <section className="conv-box">
        <h2>Métrico → polegadas</h2>
        <div className="conv-row">
          <label><span>Largura</span><select value={m.width} onChange={(e) => setM({ ...m, width: +e.target.value })}>{WIDTHS.map((w) => <option key={w} value={w}>{w}</option>)}</select></label>
          <label><span>Perfil</span><select value={m.aspect} onChange={(e) => setM({ ...m, aspect: +e.target.value })}>{ASPECTS.map((w) => <option key={w} value={w}>{w}</option>)}</select></label>
          <label><span>Aro</span><select value={m.rim} onChange={(e) => setM({ ...m, rim: +e.target.value })}>{RIMS.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
        </div>
        <p className="conv-out"><b>{f(toI.od)}x{f(toI.width, 2)}R{m.rim}</b></p>
        <p className="muted">Diâmetro {f(geometry(m).diameter)} mm ÷ 25,4 = {f(toI.od)}"; largura {m.width} ÷ 25,4 = {f(toI.width, 2)}". No mercado a nomenclatura em polegadas arredonda (ex.: 31x10.50).</p>
      </section>
    </div>
  );
}
