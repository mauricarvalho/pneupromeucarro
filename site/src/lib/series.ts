import { priceHistoryBySize } from "./db";

export type DayPoint = { d: string; min: number; med: number; n: number };

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Série diária da medida: menor preço e mediana por pneu entre os anúncios do dia.
 *  A mediana é o que vai para o painel (o mínimo pula com um anúncio errado; a mediana não). */
export async function sizeDaily(size: string, days = 90): Promise<DayPoint[]> {
  const byItem = await priceHistoryBySize(size, days);
  const byDay = new Map<string, number[]>();
  for (const series of Object.values(byItem)) for (const h of series) if (h.p > 0) (byDay.get(h.d) || byDay.set(h.d, []).get(h.d)!).push(h.p);
  return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, ps]) => ({ d, min: Math.min(...ps), med: median(ps), n: ps.length }));
}

export function seriesSummary(s: DayPoint[]) {
  if (!s.length) return null;
  const last = s[s.length - 1], meds = s.map((x) => x.med);
  const d30 = s.filter((x) => x.d >= new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
  const avg30 = d30.length ? d30.reduce((a, x) => a + x.med, 0) / d30.length : last.med;
  const first = s[0];
  return { today: last.med, min: Math.min(...meds), max: Math.max(...meds), avg30, vsAvg: (last.med / avg30 - 1) * 100, since: first.d, delta: last.med - first.med, days: s.length, n: last.n };
}
