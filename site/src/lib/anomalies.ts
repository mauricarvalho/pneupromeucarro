// Detecção de anomalias de preço/quantidade com três referências, da mais específica para a mais geral:
// mesmo modelo na medida → mesma marca na medida → medida. Usa a mais específica que tenha 3+ anúncios.
// Assinaturas: ~4× a referência = kit de 4 lido como unidade; ~2× = kit de 2; ~1/4 = unidade lida como kit.
import { allPricedItems, type MlItemRow } from "./db";
import { canonicalModel } from "./models";

const isRemold = (t: string) => /remold|recauchut|reform|recap/i.test(t);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

export type Anomaly2 = {
  item: MlItemRow & { url: string | null }; unit: number;
  refs: { model: { med: number; n: number } | null; brand: { med: number; n: number } | null; size: { med: number; n: number } };
  ref: { kind: "modelo" | "marca" | "medida"; med: number; n: number }; ratio: number;
  kind: "kit4" | "kit2" | "unidade" | "baixo" | "alto"; suggest: number | null; confidence: "alta" | "média";
};

export async function detectAnomalies(limit = 200): Promise<Anomaly2[]> {
  const rows = (await allPricedItems()).filter((r) => !r.hidden && !isRemold(r.title));
  const unit = (r: MlItemRow) => Number(r.price) / Math.max(1, r.quantity);
  const by = <K extends string>(key: (r: MlItemRow) => K) => { const m = new Map<K, number[]>(); for (const r of rows) { const k = key(r); (m.get(k) || m.set(k, []).get(k)!).push(unit(r)); } return m; };
  const bySize = by((r) => r.size);
  const byBrand = by((r) => `${r.size}|${r.brand || "?"}`);
  const byModel = by((r) => `${r.size}|${r.brand || "?"}|${canonicalModel(r.brand, r.title).model.toLowerCase()}`);
  // mediana "robusta": tira o próprio item para não se comparar consigo mesmo
  const stat = (xs: number[] | undefined, self: number) => { if (!xs) return null; const o = [...xs]; const i = o.indexOf(self); if (i >= 0) o.splice(i, 1); return o.length ? { med: median(o), n: o.length } : null; };
  const out: Anomaly2[] = [];
  for (const r of rows) {
    if (r.reviewed) continue;
    const u = unit(r);
    const refs = { model: stat(byModel.get(`${r.size}|${r.brand || "?"}|${canonicalModel(r.brand, r.title).model.toLowerCase()}`), u), brand: stat(byBrand.get(`${r.size}|${r.brand || "?"}`), u), size: stat(bySize.get(r.size), u) || { med: u, n: 0 } };
    const pick = refs.model && refs.model.n >= 3 ? { kind: "modelo" as const, ...refs.model } : refs.brand && refs.brand.n >= 3 ? { kind: "marca" as const, ...refs.brand } : refs.size.n >= 5 ? { kind: "medida" as const, ...refs.size } : null;
    if (!pick) continue;
    const ratio = u / pick.med;
    let kind: Anomaly2["kind"] | null = null, suggest: number | null = null, confidence: Anomaly2["confidence"] = "média";
    if (r.quantity === 1 && ratio >= 3.2 && ratio <= 5) { kind = "kit4"; suggest = 4; confidence = ratio >= 3.5 && ratio <= 4.6 ? "alta" : "média"; }
    else if (r.quantity === 1 && ratio >= 1.75 && ratio <= 2.35 && /kit|jogo|par|\b2\b/i.test(r.title)) { kind = "kit2"; suggest = 2; }
    else if (r.quantity > 1 && ratio <= 0.32) { kind = "unidade"; suggest = 1; confidence = ratio >= 0.2 ? "alta" : "média"; }
    else if (ratio <= 0.45) { kind = "baixo"; }
    else if (ratio >= 2.4) { kind = "alto"; }
    if (!kind) continue;
    // segunda checagem: se a referência de marca/modelo discorda muito da medida, confiança cai (premium caro não é kit)
    if (kind === "kit4" && refs.size.n >= 5 && u / refs.size.med < 2.2) confidence = "média";
    out.push({ item: r, unit: u, refs, ref: pick, ratio, kind, suggest, confidence });
  }
  const order = { kit4: 0, unidade: 1, kit2: 2, baixo: 3, alto: 4 };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || (a.confidence === b.confidence ? Math.abs(Math.log(b.ratio)) - Math.abs(Math.log(a.ratio)) : a.confidence === "alta" ? -1 : 1)).slice(0, limit);
}
