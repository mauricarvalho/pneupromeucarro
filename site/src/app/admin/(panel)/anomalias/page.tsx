import { overridesCount, openReports } from "@/lib/db";
import { detectAnomalies } from "@/lib/anomalies";
import AnomalyList from "./AnomalyList";
import ItemSearch from "./ItemSearch";
import Reports from "./Reports";
export const dynamic = "force-dynamic";

export default async function Anomalias() {
  const [rows, counts, reports] = await Promise.all([detectAnomalies().catch(() => []), overridesCount().catch(() => ({ hidden: 0, qty: 0, remold: 0, reviewed: 0 })), openReports().catch(() => [])]);
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  return (
    <>
      <h1>Preços estranhos</h1>
      <Reports rows={reports} />
      <p className="muted">Cada anúncio é comparado com a referência mais específica disponível: <b>mesmo modelo</b> na medida (3+ anúncios), senão <b>mesma marca</b> na medida, senão a <b>medida</b>. Um Pirelli caro não vira "kit" só por custar mais que um Xbri. Assinaturas: ~4× = kit de 4 lido como unidade; ~¼ = unidade lida como kit. Remold já fica fora do site e não entra aqui. Curadorias ativas: {counts.qty} quantidades, {counts.hidden} escondidos, {counts.remold} remold, {counts.reviewed} revisados.</p>
      <AnomalyList rows={rows.map((a) => ({
        item_id: a.item.item_id, size: a.item.size, title: a.item.title, brand: a.item.brand, price: Number(a.item.price), quantity: a.item.quantity, unit: a.unit, thumb: a.item.thumbnail, url: a.item.url || a.item.permalink,
        kind: a.kind, suggest: a.suggest, confidence: a.confidence, why: a.why, ficha: a.ficha, similar: a.similar,
        refLabel: `${a.ratio >= 1 ? `${a.ratio.toFixed(1)}× o` : `${(1 / a.ratio).toFixed(1)}× abaixo do`} ${a.ref.kind === "modelo" ? "mesmo modelo" : a.ref.kind === "marca" ? "mesma marca" : "mercado da medida"} (${brl(a.ref.med)}, ${a.ref.n} anúncios)`,
        detail: [a.refs.model ? `modelo ${brl(a.refs.model.med)} (${a.refs.model.n})` : null, a.refs.brand ? `marca ${brl(a.refs.brand.med)} (${a.refs.brand.n})` : null, a.refs.size.n ? `medida ${brl(a.refs.size.med)} (${a.refs.size.n})` : null].filter(Boolean).join(" · "),
      }))} />
      <ItemSearch />
    </>
  );
}
