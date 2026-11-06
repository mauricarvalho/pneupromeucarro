import { crawlLomadee, getLomadeeConfig, probeProducts } from "@/lib/lomadee";
import { sizeFromSlug } from "@/lib/tireSize";
import { crawlStores } from "@/lib/storeCrawl";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** POST {slug?, orgs?, search?} → busca uma medida no Lomadee e devolve o diagnóstico (contagens, lojas, amostra bruta).
 *  Com `search` (sem slug) faz só uma sondagem: quantos produtos cada org devolve para o termo. */
export async function POST(req: Request) {
  const { slug, orgs, search, stores } = (await req.json().catch(() => ({}))) as { slug?: string; orgs?: string; search?: string; stores?: boolean };
  const cfg = await getLomadeeConfig();
  if (orgs !== undefined) cfg.orgs = orgs.split(",").map((x) => x.trim()).filter(Boolean);
  try {
    if (search) return Response.json(await probeProducts(cfg, search));
    const s = sizeFromSlug(slug || "185-65-r15");
    if (!s) return new Response("medida inválida", { status: 400 });
    if (stores) return Response.json(await crawlStores(s, cfg));
    return Response.json(await crawlLomadee(s, cfg));
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
