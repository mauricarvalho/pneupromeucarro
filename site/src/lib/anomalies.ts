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
  kind: "kit4" | "kit2" | "unidade" | "baixo" | "alto"; suggest: number | null; confidence: "alta" | "média"; why: string; ficha: Record<string, string>; similar: { item_id: string; title: string; unit: number; quantity: number; seller: string | null; url: string }[];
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
    const ficha = (r.attrs || {}) as Record<string, string>;
    const fichaQty = Number(ficha["Quantidade de pneus"]) || 0;
    // A ficha do ML é a evidência mais forte: se ela diz a quantidade, ela decide.
    if (fichaQty && fichaQty === r.quantity && (kind === "kit4" || kind === "kit2" || kind === "unidade")) { kind = ratio >= 1 ? "alto" : "baixo"; suggest = null; confidence = "média"; }
    if (fichaQty && fichaQty !== r.quantity) { suggest = fichaQty; kind = fichaQty > 1 ? (fichaQty === 2 ? "kit2" : "kit4") : "unidade"; confidence = "alta"; }
    const modelKey = `${r.size}|${r.brand || "?"}|${canonicalModel(r.brand, r.title).model.toLowerCase()}`;
    const similar = rows.filter((x) => x !== r && `${x.size}|${x.brand || "?"}|${canonicalModel(x.brand, x.title).model.toLowerCase()}` === modelKey).map((x) => ({ item_id: x.item_id, title: x.title, unit: unit(x), quantity: x.quantity, seller: x.seller, url: x.url || x.permalink })).sort((a, b) => a.unit - b.unit).slice(0, 5);
    const t = r.title;
    const kitWord = /kit|jogo|\bjg\b|combo|conjunto|unid|\bun\b|\bpar\b|x\s?[2-8]|pcs|pe[cç]as/i.exec(t)?.[0];
    const why = fichaQty
      ? `ficha do ML diz "Quantidade de pneus: ${fichaQty}"${fichaQty === r.quantity ? " (lido igual)" : ` — lido como ${r.quantity}: corrigir`}`
      : r.quantity > 1
      ? (kitWord ? `lido como kit de ${r.quantity} porque o título diz "${kitWord}"` : `lido como kit de ${r.quantity} pela foto (título e ficha não dizem)`)
      : (kitWord ? `lido como unidade apesar de "${kitWord}" no título (sem número de pneus)` : "lido como unidade: título e ficha não mencionam kit");
    out.push({ item: r, unit: u, refs, ref: pick, ratio, kind, suggest, confidence, why, ficha, similar });
  }
  const order = { kit4: 0, unidade: 1, kit2: 2, baixo: 3, alto: 4 };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || (a.confidence === b.confidence ? Math.abs(Math.log(b.ratio)) - Math.abs(Math.log(a.ratio)) : a.confidence === "alta" ? -1 : 1)).slice(0, limit);
}
