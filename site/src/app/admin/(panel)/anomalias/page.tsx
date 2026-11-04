import { anomalies, overridesCount } from "@/lib/db";
import AnomalyList from "./AnomalyList";
export const dynamic = "force-dynamic";

export default async function Anomalias() {
  const [rows, counts] = await Promise.all([anomalies().catch(() => []), overridesCount().catch(() => ({ hidden: 0, qty: 0, remold: 0, reviewed: 0 }))]);
  return (
    <>
      <h1>Anomalias</h1>
      <p className="muted">Anúncios que fogem do padrão da medida: preço por pneu muito abaixo ou acima da mediana (quase sempre kit lido como unidade, ou o contrário) e quantidade que não bate com o título. Corrija a quantidade, esconda ou marque remold; "ok" tira da lista. Vale 2 minutos por dia. Curadorias ativas: {counts.qty} quantidades, {counts.hidden} escondidos, {counts.remold} remold, {counts.reviewed} revisados.</p>
      <AnomalyList rows={rows.map((r) => ({ item_id: r.item_id, size: r.size, title: r.title, brand: r.brand, price: Number(r.price), quantity: r.quantity, unit: r.unit, med: r.med, kind: r.kind, thumb: r.thumbnail, url: r.url || r.permalink }))} />
    </>
  );
}
