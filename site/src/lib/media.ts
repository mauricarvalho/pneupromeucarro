// Vídeos (YouTube Data API v3) e reviews externos (Google Custom Search) por marca. Mesma chave g_cse_key.
import { getSettings, sql, ensureSchema } from "./db";

export type MediaRow = { slug: string; kind: "video" | "link"; ref: string; title: string; source: string; thumb: string | null; published: string | null; hidden: boolean };

export async function mediaSchema() {
  const db = sql(); if (!db) return;
  await ensureSchema();
  await db`CREATE TABLE IF NOT EXISTS brand_media (slug TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, title TEXT NOT NULL, source TEXT NOT NULL, thumb TEXT, published TIMESTAMPTZ, hidden BOOLEAN NOT NULL DEFAULT false, updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (slug, kind, ref))`;
}
export async function mediaFor(slug: string, includeHidden = false): Promise<MediaRow[]> {
  const db = sql(); if (!db) return [];
  await mediaSchema();
  return (await db`SELECT slug, kind, ref, title, source, thumb, published::text, hidden FROM brand_media WHERE slug = ${slug} ${includeHidden ? db`` : db`AND NOT hidden`} ORDER BY kind, published DESC NULLS LAST`) as MediaRow[];
}
export async function mediaCounts(): Promise<Record<string, { video: number; link: number }>> {
  const db = sql(); if (!db) return {};
  await mediaSchema();
  const rows = (await db`SELECT slug, kind, COUNT(*)::int AS n FROM brand_media WHERE NOT hidden GROUP BY slug, kind`) as { slug: string; kind: string; n: number }[];
  const out: Record<string, { video: number; link: number }> = {};
  for (const r of rows) { (out[r.slug] ||= { video: 0, link: 0 })[r.kind as "video" | "link"] = r.n; }
  return out;
}
export async function setMediaHidden(slug: string, kind: string, ref: string, hidden: boolean) {
  const db = sql(); if (!db) return;
  await db`UPDATE brand_media SET hidden = ${hidden} WHERE slug = ${slug} AND kind = ${kind} AND ref = ${ref}`;
}

/** Busca no YouTube (até 6, pt-BR, por relevância) e no Google (até 6 páginas de review, excluindo lojas) e grava. */
export async function fetchMedia(slug: string, label: string): Promise<{ videos: number; links: number; errors: string[] }> {
  const { g_cse_key, g_cse_cx } = await getSettings(["g_cse_key", "g_cse_cx"]);
  const errors: string[] = [];
  const db = sql(); if (!db) return { videos: 0, links: 0, errors: ["sem banco"] };
  await mediaSchema();
  let videos = 0, links = 0;
  if (!g_cse_key) return { videos, links, errors: ["Chave de API do Google não configurada (Marcas → Fontes de busca)"] };
  try {
    const u = new URL("https://www.googleapis.com/youtube/v3/search");
    u.search = new URLSearchParams({ key: g_cse_key, part: "snippet", type: "video", q: `pneu ${label} é bom review`, relevanceLanguage: "pt", regionCode: "BR", maxResults: "8", safeSearch: "strict", videoEmbeddable: "true" }).toString();
    const j = (await (await fetch(u, { signal: AbortSignal.timeout(8000) })).json()) as { items?: { id: { videoId: string }; snippet: { title: string; channelTitle: string; publishedAt: string; thumbnails?: { medium?: { url: string } } } }[]; error?: { message: string } };
    if (j.error) errors.push(`YouTube: ${j.error.message}`);
    for (const it of j.items || []) {
      await db`INSERT INTO brand_media (slug, kind, ref, title, source, thumb, published) VALUES (${slug}, 'video', ${it.id.videoId}, ${it.snippet.title}, ${it.snippet.channelTitle}, ${it.snippet.thumbnails?.medium?.url || null}, ${it.snippet.publishedAt})
               ON CONFLICT (slug, kind, ref) DO UPDATE SET title = EXCLUDED.title, source = EXCLUDED.source, thumb = EXCLUDED.thumb, updated_at = now()`;
      videos++;
    }
  } catch (e) { errors.push(`YouTube: ${String((e as Error).message)}`); }
  if (g_cse_cx) {
    try {
      const u = new URL("https://www.googleapis.com/customsearch/v1");
      u.search = new URLSearchParams({ key: g_cse_key, cx: g_cse_cx, q: `pneu ${label} é bom review opinião -site:mercadolivre.com.br -site:pneustore.com.br -site:youtube.com -site:magazineluiza.com.br -site:amazon.com.br -site:shopee.com.br`, num: "8", lr: "lang_pt", gl: "br" }).toString();
      const j = (await (await fetch(u, { signal: AbortSignal.timeout(8000) })).json()) as { items?: { link: string; title: string; displayLink: string }[]; error?: { message: string } };
      if (j.error) errors.push(`Google: ${j.error.message}`);
      for (const it of (j.items || []).filter((x) => !/pneupromeucarro/.test(x.link))) {
        await db`INSERT INTO brand_media (slug, kind, ref, title, source, thumb) VALUES (${slug}, 'link', ${it.link}, ${it.title}, ${it.displayLink}, null)
                 ON CONFLICT (slug, kind, ref) DO UPDATE SET title = EXCLUDED.title, updated_at = now()`;
        links++;
      }
    } catch (e) { errors.push(`Google: ${String((e as Error).message)}`); }
  } else errors.push("cx do mecanismo de pesquisa vazio: sem reviews externos (vídeos ok)");
  return { videos, links, errors };
}
