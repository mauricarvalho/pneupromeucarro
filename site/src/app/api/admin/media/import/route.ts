import { sql } from "@/lib/db";
import { mediaSchema } from "@/lib/media";
import { brandSlug } from "@/lib/brands";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "POST, OPTIONS" };
export async function OPTIONS() { return new Response(null, { headers: cors }); }
/** POST { videos: { [brandLabel]: [{id,title,ch,date}] }, links?: { [brandLabel]: [{url,title,site}] } } → grava em brand_media. CORS + Bearer (middleware). */
export async function POST(req: Request) {
  const db = sql(); if (!db) return Response.json({ error: "sem banco" }, { status: 500, headers: cors });
  await mediaSchema();
  const b = (await req.json().catch(() => ({}))) as { videos?: Record<string, { id: string; title: string; ch?: string; date?: string }[]>; links?: Record<string, { url: string; title: string; site?: string }[]> };
  let v = 0, l = 0;
  const slugOf = (label: string) => brandSlug(label.replace(/ Tire$| Pirelli$/i, ""));
  for (const [label, items] of Object.entries(b.videos || {})) {
    const slug = slugOf(label);
    for (const it of (items || []).slice(0, 8)) {
      if (!/^[\w-]{11}$/.test(it.id)) continue;
      await db`INSERT INTO brand_media (slug, kind, ref, title, source, thumb, published) VALUES (${slug}, 'video', ${it.id}, ${it.title.slice(0, 200)}, ${(it.ch || "YouTube").slice(0, 100)}, ${`https://i.ytimg.com/vi/${it.id}/mqdefault.jpg`}, null)
               ON CONFLICT (slug, kind, ref) DO UPDATE SET title = EXCLUDED.title, source = EXCLUDED.source, thumb = EXCLUDED.thumb, updated_at = now()`;
      v++;
    }
  }
  for (const [label, items] of Object.entries(b.links || {})) {
    const slug = slugOf(label);
    for (const it of (items || []).slice(0, 8)) {
      if (!/^https?:\/\//.test(it.url)) continue;
      await db`INSERT INTO brand_media (slug, kind, ref, title, source, thumb) VALUES (${slug}, 'link', ${it.url}, ${it.title.slice(0, 200)}, ${(it.site || new URL(it.url).hostname).slice(0, 100)}, null)
               ON CONFLICT (slug, kind, ref) DO UPDATE SET title = EXCLUDED.title, updated_at = now()`;
      l++;
    }
  }
  return Response.json({ ok: true, videos: v, links: l }, { headers: cors });
}
