import { versionsFor } from "@/lib/vehicles";
import { cheapestBySize, type Cheapest } from "@/lib/db";

export const revalidate = 3600;

/** Passo final do assistente: versões do carro naquele ano, com medidas e o anúncio mais barato de cada medida. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const marca = u.searchParams.get("marca") || "", modelo = u.searchParams.get("modelo") || "", ano = Number(u.searchParams.get("ano") || 0);
  if (!marca || !modelo || !ano) return Response.json({ error: "params" }, { status: 400 });
  const rows = versionsFor(marca, modelo, ano);
  const cheap: Record<string, Cheapest> = await cheapestBySize().catch(() => ({}));
  const versions = rows.map((v) => ({ versao: v.versao, sizes: v.sizes.map((s) => ({ canonical: s.canonical, slug: s.slug, cheapest: cheap[s.canonical] ? { price: cheap[s.canonical].price, brand: cheap[s.canonical].brand, seller: cheap[s.canonical].seller, n: cheap[s.canonical].n, free: cheap[s.canonical].free } : null })) }));
  return Response.json({ versions }, { headers: { "cache-control": "public, max-age=3600, s-maxage=3600" } });
}
