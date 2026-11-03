/** Linha do menor preço por dia. Sem dependência: SVG direto. `series` é [{d, p}] ordenado por data. */
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const fmt = (d: string) => { const [, m, dd] = d.split("-"); return `${dd}/${m}`; };

export default function PriceChart({ series, small, label }: { series: { d: string; p: number }[]; small?: boolean; label?: string }) {
  if (!series.length) return null;
  const W = small ? 120 : 600, H = small ? 32 : 140, px = small ? 2 : 8, py = small ? 3 : 18;
  const ps = series.map((s) => s.p);
  const min = Math.min(...ps), max = Math.max(...ps);
  const span = max - min || max * 0.1 || 1;
  const x = (i: number) => series.length === 1 ? W / 2 : px + (i / (series.length - 1)) * (W - 2 * px);
  const y = (p: number) => H - py - ((p - min) / span) * (H - 2 * py);
  const d = series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s.p).toFixed(1)}`).join(" ");
  const last = series[series.length - 1];
  const first = series[0];
  const delta = last.p - first.p;
  if (small) {
    return (
      <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label || `Preço de ${brl(first.p)} para ${brl(last.p)}`}>
        <path d={d} fill="none" stroke={delta > 0 ? "var(--bad)" : delta < 0 ? "var(--good)" : "var(--muted)"} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx={x(series.length - 1)} cy={y(last.p)} r="2.2" fill="currentColor" />
      </svg>
    );
  }
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label || "Histórico de preço"} preserveAspectRatio="none">
        <line x1={px} x2={W - px} y1={y(min)} y2={y(min)} stroke="var(--line)" strokeDasharray="3 3" />
        <line x1={px} x2={W - px} y1={y(max)} y2={y(max)} stroke="var(--line)" strokeDasharray="3 3" />
        <path d={d} fill="none" stroke="var(--fg)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {series.map((s, i) => <circle key={s.d} cx={x(i)} cy={y(s.p)} r="2.5" fill="var(--fg)" />)}
      </svg>
      <figcaption>
        <span>{fmt(first.d)}</span>
        <span>menor {brl(min)}, maior {brl(max)}{series.length > 1 ? `, hoje ${brl(last.p)} (${delta > 0 ? "+" : ""}${brl(delta)} desde ${fmt(first.d)})` : ""}</span>
        <span>{fmt(last.d)}</span>
      </figcaption>
    </figure>
  );
}
