import { revalidatePath } from "next/cache";
import { putLogo, deleteLogo } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Upload de logo (PNG/SVG/WebP/JPEG até 4 MB), gravado como veio: a normalização 600×240 é feita no navegador (logoCanvas.ts). Servido em /logos/<slug>. */
export async function POST(req: Request) {
  const form = await req.formData();
  const slug = String(form.get("slug") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const file = form.get("file");
  if (!slug || !(file instanceof File)) return new Response("slug e file obrigatórios", { status: 400 });
  if (!/^image\/(png|svg\+xml|webp|jpeg)$/.test(file.type)) return new Response("use PNG, SVG, WebP ou JPEG", { status: 415 });
  if (file.size > 4_000_000) return new Response("máximo 4 MB", { status: 413 });
  await putLogo(slug, file.type, Buffer.from(await file.arrayBuffer()));
  revalidatePath("/"); revalidatePath("/marcas"); revalidatePath(`/marca/${slug}`);
  return Response.json({ ok: true, url: `/logos/${slug}` });
}

export async function DELETE(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") || "";
  await deleteLogo(slug);
  revalidatePath("/"); revalidatePath("/marcas");
  return Response.json({ ok: true });
}
