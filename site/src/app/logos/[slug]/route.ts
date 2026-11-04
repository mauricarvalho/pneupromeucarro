import { getLogo } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = await getLogo(slug.replace(/\.(png|svg|webp|jpg)$/, ""));
  if (!l) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(l.data), { headers: { "content-type": l.mime, "cache-control": "no-store", "cdn-cache-control": "no-store", "vercel-cdn-cache-control": "no-store" } });
}
