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
  const back = geometry(toM);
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
        <p className="conv-out"><b>{label(toM)}</b>{ks.has(slugOf(toM)) ? <Link href={`/pneu/${slugOf(toM)}`}>ver preços →</Link> : null}</p>
        <p className="muted">Largura exata {f(toM.exact.width)} mm → {toM.width}; perfil exato {f(toM.exact.aspect)}% → {toM.aspect}. A métrica arredondada tem {f(back.diameter / 25.4, 2)}" de diâmetro ({f((back.diameter / 25.4 / od - 1) * 100)}% em relação a {od}").</p>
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
