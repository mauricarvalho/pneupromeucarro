"use client";
import { useEffect, useRef, useState } from "react";
/** Linha do menor preço por dia. SVG direto, em pixels reais (sem esticar): cada dia ocupa um passo fixo, então 2 dias viram
 *  um gráfico curto e 30 dias ocupam a largura toda. Hover/toque mostra dia e valor. `series` é [{d, p}] ordenado por data. */
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brl2 = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt = (d: string) => { const [, m, dd] = d.split("-"); return `${dd}/${m}`; };
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const fmtLong = (d: string) => { const [, m, dd] = d.split("-"); return `${Number(dd)} ${MESES[Number(m) - 1]}`; };

export default function PriceChart({ series, small, label }: { series: { d: string; p: number }[]; small?: boolean; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(small ? 120 : 600);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el || small) return;
    const ro = new ResizeObserver(([e]) => setAvail(Math.max(160, Math.floor(e.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, [small]);
  if (!series.length) return null;
  const n = series.length;
  const H = small ? 32 : 140, px = small ? 3 : 10, py = small ? 4 : 18;
  // Passo por dia: no máximo 36 px (gráfico curto quando há poucos dias), no mínimo o que couber na largura disponível.
  const step = small ? (120 - 2 * px) / Math.max(1, n - 1) : Math.min(36, (avail - 2 * px) / Math.max(1, n - 1));
  const W = small ? 120 : Math.max(60, Math.round(2 * px + step * Math.max(1, n - 1)));
  const ps = series.map((s) => s.p);
  const min = Math.min(...ps), max = Math.max(...ps);
  const span = max - min || max * 0.1 || 1;
  const x = (i: number) => n === 1 ? W / 2 : px + i * step;
  const y = (p: number) => H - py - ((p - min) / span) * (H - 2 * py);
  const d = series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s.p).toFixed(1)}`).join(" ");
  const last = series[n - 1], first = series[0];
  const delta = last.p - first.p;
  if (small) {
    return (
      <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label || `Preço de ${brl(first.p)} para ${brl(last.p)}`}>
        <title>{label || `De ${brl(first.p)} (${fmt(first.d)}) para ${brl(last.p)} (${fmt(last.d)})`}</title>
        <path d={d} fill="none" stroke={delta > 0 ? "var(--bad)" : delta < 0 ? "var(--good)" : "var(--muted)"} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx={x(n - 1)} cy={y(last.p)} r="2.2" fill="currentColor" />
      </svg>
    );
  }
  const pick = (clientX: number, el: SVGSVGElement) => { const r = el.getBoundingClientRect(); const lx = clientX - r.left; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(x(i) - lx) < Math.abs(x(best) - lx)) best = i; setHover(best); };
  const h = hover == null ? null : series[hover];
  return (
    <figure className="chart" ref={ref}>
      <div className="chart-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label || "Histórico de preço"}
          onMouseMove={(e) => pick(e.clientX, e.currentTarget)} onMouseLeave={() => setHover(null)} onTouchStart={(e) => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={(e) => pick(e.touches[0].clientX, e.currentTarget)}>
          <line x1={px} x2={W - px} y1={y(min)} y2={y(min)} stroke="var(--line)" strokeDasharray="3 3" />
          <line x1={px} x2={W - px} y1={y(max)} y2={y(max)} stroke="var(--line)" strokeDasharray="3 3" />
          <path d={d} fill="none" stroke="var(--fg)" strokeWidth="2" strokeLinejoin="round" />
          {series.map((s, i) => <circle key={s.d} cx={x(i)} cy={y(s.p)} r={hover === i ? 4.5 : 2.5} fill={hover === i ? "var(--accent)" : "var(--fg)"} />)}
          {h && hover != null ? <line x1={x(hover)} x2={x(hover)} y1={py - 6} y2={H - py + 6} stroke="var(--accent)" strokeDasharray="2 3" /> : null}
        </svg>
        {h && hover != null ? <div className="chart-tip" style={{ left: `${Math.min(Math.max(x(hover), 60), W - 60)}px` }}><b>{brl2(h.p)}</b><span>{fmtLong(h.d)}</span></div> : null}
      </div>
      <figcaption>
        <span>{fmt(first.d)}</span>
        <span>menor {brl(min)}, maior {brl(max)}{n > 1 ? `, hoje ${brl(last.p)} (${delta > 0 ? "+" : ""}${brl(delta)} desde ${fmt(first.d)})` : ""}</span>
        <span>{fmt(last.d)}</span>
      </figcaption>
    </figure>
  );
}
