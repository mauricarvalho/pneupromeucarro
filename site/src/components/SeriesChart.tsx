"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { DayPoint } from "@/lib/series";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const fmtLong = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Linha da mediana (preta) + menor preço do dia (laranja, tracejado), crosshair com tooltip, legenda e tabela acessível.
 *  Eixo único em R$; sem área preenchida para não sugerir volume. */
export default function SeriesChart({ series, title, height = 220 }: { series: DayPoint[]; title: string; height?: number }) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720); // largura real do contêiner: o SVG usa pixels 1:1, então o texto não encolhe no celular
  useEffect(() => { const el = wrap.current; if (!el) return; const ro = new ResizeObserver(() => setW(Math.max(300, Math.round(el.clientWidth)))); ro.observe(el); return () => ro.disconnect(); }, [table]);
  if (series.length < 2) return <p className="muted">Ainda não há histórico suficiente para esta medida.</p>;
  const H = height, L = 50, R = 10, T = 14, B = 26;
  const all = series.flatMap((s) => [s.min, s.med]);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo || hi * 0.1 || 1) * 0.12; lo -= pad; hi += pad;
  const x = (i: number) => L + (i / (series.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const path = (k: "min" | "med") => series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s[k]).toFixed(1)}`).join(" ");
  const ticks = 4;
  const yt = Array.from({ length: ticks + 1 }, (_, i) => lo + ((hi - lo) * i) / ticks);
  const xt = series.length > 8 ? (W < 480 ? [0, Math.round(series.length / 2), series.length - 1] : [0, Math.round(series.length / 3), Math.round((2 * series.length) / 3), series.length - 1]) : series.map((_, i) => i);
  function move(e: React.PointerEvent) {
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(series.length - 1, Math.round(((px - L) / (W - L - R)) * (series.length - 1)))));
  }
  const h = hover != null ? series[hover] : null;
  return (
    <figure className="schart">
      <div className="schart-head">
        <figcaption id={id}>{title}</figcaption>
        <ul className="schart-legend" aria-hidden="true"><li><i className="med" />mediana do dia</li><li><i className="min" />menor preço do dia</li></ul>
        <button type="button" className="lnk" onClick={() => setTable((t) => !t)}>{table ? "ver gráfico" : "ver tabela"}</button>
      </div>
      {table ? (
        <div className="tablewrap"><table className="schart-table"><thead><tr><th>Dia</th><th>Mediana</th><th>Menor</th><th>Anúncios</th></tr></thead><tbody>{[...series].reverse().map((s) => <tr key={s.d}><td>{fmt(s.d)}</td><td>{brl(s.med)}</td><td>{brl(s.min)}</td><td>{s.n}</td></tr>)}</tbody></table></div>
      ) : (
        <div className="schart-wrap" ref={wrap}>
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} onPointerMove={move} onPointerLeave={() => setHover(null)}>
            {yt.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{brl(v)}</text></g>)}
            {xt.map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--muted)">{fmt(series[i].d)}</text>)}
            <path d={path("min")} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={path("med")} fill="none" stroke="var(--fg)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <circle cx={x(series.length - 1)} cy={y(series[series.length - 1].med)} r="4" fill="var(--fg)" stroke="var(--panel)" strokeWidth="2" />
            {h && hover != null ? <g><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="2 3" /><circle cx={x(hover)} cy={y(h.med)} r="5" fill="var(--fg)" stroke="var(--panel)" strokeWidth="2" /><circle cx={x(hover)} cy={y(h.min)} r="5" fill="var(--accent)" stroke="var(--panel)" strokeWidth="2" /></g> : null}
          </svg>
          {h && hover != null ? <div className="schart-tip" style={{ left: `${(x(hover) / W) * 100}%`, transform: hover > series.length / 2 ? "translateX(-100%)" : undefined }}><b>{fmtLong(h.d)}</b><span>mediana <b>{brl(h.med)}</b></span><span>menor <b>{brl(h.min)}</b></span><span className="muted">{h.n} anúncios</span></div> : null}
        </div>
      )}
    </figure>
  );
}

/** Barras horizontais de índice (1,00 = mediana da medida). Uma cor; o valor é o rótulo. */
export function IndexBars({ rows, hrefBase }: { rows: { label: string; idx: number; n: number; slug?: string }[]; hrefBase?: string }) {
  const max = Math.max(...rows.map((r) => r.idx), 1.2);
  return (
    <ol className="ibars">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="lbl">{hrefBase && r.slug ? <a href={`${hrefBase}${r.slug}`}>{r.label}</a> : r.label}</span>
          <span className="bar"><i style={{ width: `${(r.idx / max) * 100}%` }} className={r.idx < 0.97 ? "lo" : r.idx > 1.03 ? "hi" : ""} /><em style={{ left: `${(1 / max) * 100}%` }} /></span>
          <span className="val">{r.idx.toFixed(2).replace(".", ",")}<small>{r.n}</small></span>
        </li>
      ))}
    </ol>
  );
}
