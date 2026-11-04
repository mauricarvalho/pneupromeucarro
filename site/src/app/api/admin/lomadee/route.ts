import { crawlLomadee } from "@/lib/lomadee";
import { sizeFromSlug } from "@/lib/tireSize";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** POST {slug?} → busca uma medida no Lomadee e devolve o diagnóstico (contagens, lojas, amostra bruta). */
export async function POST(req: Request) {
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
  const s = sizeFromSlug(slug || "185-65-r15");
  if (!s) return new Response("medida inválida", { status: 400 });
  try { return Response.json(await crawlLomadee(s)); } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
