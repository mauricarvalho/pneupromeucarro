import { revalidatePath } from "next/cache";
import { putLogo } from "@/lib/db";
import { fetchLogoUrl } from "@/lib/logoFetch";
import { normalizeLogo } from "@/lib/logoNormalize";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** POST {slug, url} → baixa o candidato escolhido, normaliza (600×240 PNG transparente) e grava. */
export async function POST(req: Request) {
  const { slug, url } = (await req.json().catch(() => ({}))) as { slug?: string; url?: string };
  const s = String(slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!s || !url) return new Response("slug e url obrigatórios", { status: 400 });
  try {
    const f = await fetchLogoUrl(url);
    const n = await normalizeLogo(f.buf, f.mime);
    await putLogo(s, n.mime, n.buf);
    revalidatePath("/"); revalidatePath("/marcas"); revalidatePath(`/marca/${s}`);
    return Response.json({ ok: true, slug: s, source: url, bytes: n.buf.length, size: `${n.width}x${n.height}` });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message) }, { status: 422 });
  }
}
