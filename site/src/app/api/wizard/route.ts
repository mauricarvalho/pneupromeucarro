import { versionsFor } from "@/lib/vehicles";
import { cheapestBySize, sizeAvg30, type Cheapest } from "@/lib/db";
import { sizeDaily } from "@/lib/series";

export const revalidate = 3600;

/** Passo final do assistente: versões do carro naquele ano, com medidas e o anúncio mais barato de cada medida. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const marca = u.searchParams.get("marca") || "", modelo = u.searchParams.get("modelo") || "", ano = Number(u.searchParams.get("ano") || 0);
  if (!marca || !modelo || !ano) return Response.json({ error: "params" }, { status: 400 });
  const rows = versionsFor(marca, modelo, ano);
  const cheap: Record<string, Cheapest> = await cheapestBySize().catch(() => ({}));
  // Média de 30 dias e série diária só das medidas deste carro (poucas): alimentam a linha "abaixo da média" e o mini-gráfico.
  const uniq = [...new Set(rows.flatMap((v) => v.sizes.map((s) => s.canonical)))];
  const extra = Object.fromEntries(await Promise.all(uniq.map(async (c) => [c, { avg: await sizeAvg30(c).catch(() => null), series: (await sizeDaily(c, 30).catch(() => [])).map((d) => ({ d: d.d, p: d.med })) }])));
  const versions = rows.map((v) => ({ versao: v.versao, sizes: v.sizes.map((s) => ({ canonical: s.canonical, slug: s.slug, avg: extra[s.canonical]?.avg || null, series: extra[s.canonical]?.series || [], cheapest: cheap[s.canonical] ? { price: cheap[s.canonical].price, brand: cheap[s.canonical].brand, seller: cheap[s.canonical].seller, ml: /^MLB/i.test(cheap[s.canonical].item_id || ""), n: cheap[s.canonical].n, free: cheap[s.canonical].free } : null })) }));
  return Response.json({ versions }, { headers: { "cache-control": "public, max-age=3600, s-maxage=3600" } });
}
