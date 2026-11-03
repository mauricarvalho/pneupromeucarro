import { getLogo } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = await getLogo(slug.replace(/\.(png|svg|webp|jpg)$/, ""));
  if (!l) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(l.data), { headers: { "content-type": l.mime, "cache-control": "public, max-age=86400, stale-while-revalidate=604800" } });
}
