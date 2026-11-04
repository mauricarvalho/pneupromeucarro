// Geometria de pneu (ISO/ETRTO simplificada). Puro, sem dependências; usado pela calculadora e por testes.
export type Dim = { width: number; aspect: number; rim: number };

export const WIDTHS = Array.from({ length: 21 }, (_, i) => 135 + i * 10);           // 135…335
export const ASPECTS = Array.from({ length: 13 }, (_, i) => 25 + i * 5);            // 25…85
export const RIMS = Array.from({ length: 10 }, (_, i) => 13 + i);                   // 13…22

export function geometry(d: Dim) {
  const sidewall = (d.width * d.aspect) / 100;              // mm
  const diameter = d.rim * 25.4 + 2 * sidewall;              // mm
  const circumference = Math.PI * diameter;                  // mm
  const revsPerKm = 1e6 / circumference;
  return { sidewall, diameter, circumference, revsPerKm };
}

/** Largura de tala (aro) em polegadas. ETRTO define uma "tala de medição" por medida; a razão tala/largura
 *  cresce conforme o perfil cai. Fatores calibrados contra a tabela ETRTO (acertam 155/70 … 275/35; ver teste):
 *  perfil ≥ 60 → 0,75 · 50–55 → 0,80 · 45 → 0,85 · ≤ 40 → 0,90. Faixa permitida ≈ ±1" (ETRTO varia entre −0,5/+1 e ±1). */
export function rimWidths(d: Dim) {
  const k = d.aspect >= 60 ? 0.75 : d.aspect >= 50 ? 0.8 : d.aspect >= 45 ? 0.85 : 0.9;
  const ideal = Math.round((d.width / 25.4) * k * 2) / 2;
  const spread = 1;
  return { min: ideal - spread, ideal, max: ideal + spread };
}

/** Diferença percentual do diâmetro de b em relação a a (positivo = b maior). */
export const diameterDelta = (a: Dim, b: Dim) => (geometry(b).diameter / geometry(a).diameter - 1) * 100;

/** Velocidade real quando o velocímetro marca `shown` com o pneu b no lugar do a. */
export const realSpeed = (a: Dim, b: Dim, shown: number) => shown * (geometry(b).diameter / geometry(a).diameter);

/** Medidas alternativas plausíveis (largura ±30 mm, aro de −1 a +3) com diâmetro dentro de ±tol%, da menor variação à maior. */
export function alternatives(a: Dim, tol = 3, rim?: number) {
  const out: { dim: Dim; delta: number }[] = [];
  const rims = rim ? [rim] : RIMS.filter((r) => r >= a.rim - 1 && r <= a.rim + 3);
  for (const r of rims) for (const w of WIDTHS) for (const asp of ASPECTS) {
    const dim = { width: w, aspect: asp, rim: r };
    if (dim.width === a.width && dim.aspect === a.aspect && dim.rim === a.rim) continue;
    if (Math.abs(w - a.width) > 30) continue;
    const delta = diameterDelta(a, dim);
    if (Math.abs(delta) <= tol) out.push({ dim, delta });
  }
  return out.sort((x, y) => Math.abs(x.delta) - Math.abs(y.delta));
}

export const label = (d: Dim) => `${d.width}/${d.aspect} R${d.rim}`;
export const slugOf = (d: Dim) => `${d.width}-${d.aspect}-r${d.rim}`;
export function parseDim(s: string): Dim | null {
  const m = /^(\d{3})[-/ ](\d{2})[-/ ]?r?(\d{2})$/i.exec(s.trim());
  return m ? { width: +m[1], aspect: +m[2], rim: +m[3] } : null;
}

/** Medida "flotation" (polegadas: 31x10.50R15) → métricas mais próximas. Largura vai para a largura comercial mais
 *  próxima (múltiplo de 10 terminado em 5); o perfil é escolhido pelo diâmetro mais próximo, e devolvemos as duas
 *  opções vizinhas com a diferença de diâmetro, porque o mercado não tem equivalência única (33x12.5 pode ser 315/70 ou 315/75). */
export function inchToMetric(odIn: number, widthIn: number, rim: number): { exact: { width: number; aspect: number }; options: { dim: Dim; delta: number }[] } {
  const widthMm = widthIn * 25.4;
  const width = WIDTHS.reduce((a, b) => (Math.abs(b - widthMm) < Math.abs(a - widthMm) ? b : a));
  const sidewall = ((odIn - rim) * 25.4) / 2;
  const aspectExact = (sidewall / width) * 100;
  const lo = Math.floor(aspectExact / 5) * 5, hi = lo + 5;
  const targetMm = odIn * 25.4;
  const options = [lo, hi].filter((a) => a >= 25 && a <= 85).map((aspect) => { const dim = { width, aspect, rim }; return { dim, delta: (geometry(dim).diameter / targetMm - 1) * 100 }; }).sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta));
  return { exact: { width: widthMm, aspect: aspectExact }, options };
}
export function metricToInch(d: Dim) {
  const g = geometry(d);
  return { od: g.diameter / 25.4, width: d.width / 25.4, rim: d.rim };
}
