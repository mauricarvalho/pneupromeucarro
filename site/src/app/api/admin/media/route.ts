import { revalidatePath } from "next/cache";
import { fetchMedia, setMediaHidden, mediaFor } from "@/lib/media";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** POST {action:"fetch", slug, label} | {action:"hide"|"show", slug, kind, ref} | {action:"list", slug} */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { action?: string; slug?: string; label?: string; kind?: string; ref?: string };
  const slug = String(b.slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!slug) return new Response("slug obrigatório", { status: 400 });
  if (b.action === "fetch") { const r = await fetchMedia(slug, String(b.label || slug)); revalidatePath(`/marca/${slug}`); return Response.json(r); }
  if ((b.action === "hide" || b.action === "show") && b.kind && b.ref) { await setMediaHidden(slug, b.kind, b.ref, b.action === "hide"); revalidatePath(`/marca/${slug}`); return Response.json({ ok: true }); }
  return Response.json({ items: await mediaFor(slug, true) });
}
