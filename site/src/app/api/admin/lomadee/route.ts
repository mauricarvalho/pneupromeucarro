import { crawlLomadee, getLomadeeConfig, probeProducts, attachPanelLinks, attachPanelLinksBulk } from "@/lib/lomadee";
import { revalidatePath } from "next/cache";
import { sizeFromSlug } from "@/lib/tireSize";
import { crawlStores } from "@/lib/storeCrawl";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** POST {slug?, orgs?, search?} → busca uma medida no Lomadee e devolve o diagnóstico (contagens, lojas, amostra bruta).
 *  Com `search` (sem slug) faz só uma sondagem: quantos produtos cada org devolve para o termo. */
export async function POST(req: Request) {
  const { slug, orgs, search, stores, links } = (await req.json().catch(() => ({}))) as { slug?: string; orgs?: string; search?: string; stores?: boolean; links?: { name: string; url: string }[] };
  const cfg = await getLomadeeConfig();
  if (orgs !== undefined) cfg.orgs = orgs.split(",").map((x) => x.trim()).filter(Boolean);
  try {
    if (search) return Response.json(await probeProducts(cfg, search));
    const s = sizeFromSlug(slug || "185-65-r15");
    if (!s && !links) return new Response("medida inválida", { status: 400 });
    if (links) { // links gerados no painel do Lomadee (automação no navegador); sem slug, agrupa pela medida do título
      if (slug && s) { const r = await attachPanelLinks(s, links.slice(0, 500), cfg); revalidatePath(`/pneu/${slug}`); return Response.json(r); }
      const r = await attachPanelLinksBulk(links.slice(0, 1000), cfg); revalidatePath("/", "layout"); return Response.json(r);
    }
    if (!s) return new Response("medida inválida", { status: 400 });
    if (stores) return Response.json(await crawlStores(s, cfg));
    return Response.json(await crawlLomadee(s, cfg));
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
