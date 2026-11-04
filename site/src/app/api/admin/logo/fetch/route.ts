import { revalidatePath } from "next/cache";
import { putLogo, getSettings } from "@/lib/db";
import { findLogo } from "@/lib/logoFetch";
import { normalizeLogo } from "@/lib/logoNormalize";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** POST {slug} → procura o logo na web e grava. Uma marca por chamada (o cliente itera, com progresso). */
export async function POST(req: Request) {
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
  const s = String(slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!s) return new Response("slug obrigatório", { status: 400 });
  const { site_brandfetch_id } = await getSettings(["site_brandfetch_id"]);
  try {
  const f = await findLogo(s, site_brandfetch_id || "");
  if (!f) return Response.json({ ok: false, slug: s, error: "não encontrado nas fontes (Commons/Brandfetch/Clearbit)" });
  const n = await normalizeLogo(f.buf, f.mime);
  await putLogo(s, n.mime, n.buf);
  revalidatePath("/"); revalidatePath("/marcas"); revalidatePath(`/marca/${s}`);
  return Response.json({ ok: true, slug: s, source: f.source, bytes: n.buf.length, mime: n.mime });
  } catch (e) { return Response.json({ ok: false, slug: s, error: String((e as Error).message) }); }
}
