import { revalidatePath } from "next/cache";
import { putLogo, deleteLogo } from "@/lib/db";
import { normalizeLogo } from "@/lib/logoNormalize";

export const dynamic = "force-dynamic";

/** Upload de logo (PNG/SVG/WebP/JPEG até 4 MB). Normaliza para 600×240 PNG transparente (?raw=1 grava como veio). Servido em /logos/<slug>. */
export async function POST(req: Request) {
  const form = await req.formData();
  const slug = String(form.get("slug") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const file = form.get("file");
  if (!slug || !(file instanceof File)) return new Response("slug e file obrigatórios", { status: 400 });
  if (!/^image\/(png|svg\+xml|webp|jpeg)$/.test(file.type)) return new Response("use PNG, SVG, WebP ou JPEG", { status: 415 });
  if (file.size > 4_000_000) return new Response("máximo 4 MB", { status: 413 });
  const raw = new URL(req.url).searchParams.get("raw") === "1";
  const src = Buffer.from(await file.arrayBuffer());
  const out = raw ? { buf: src, mime: file.type } : await normalizeLogo(src, file.type);
  await putLogo(slug, out.mime, out.buf);
  revalidatePath("/"); revalidatePath("/marcas"); revalidatePath(`/marca/${slug}`);
  return Response.json({ ok: true, url: `/logos/${slug}` });
}

export async function DELETE(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") || "";
  await deleteLogo(slug);
  revalidatePath("/"); revalidatePath("/marcas");
  return Response.json({ ok: true });
}
