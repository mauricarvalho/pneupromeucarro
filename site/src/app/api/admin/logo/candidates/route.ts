import { getSettings } from "@/lib/db";
import { findCandidates } from "@/lib/logoFetch";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** POST {slug, q?} → lista de candidatos para curadoria (URL remota + origem). Nada é gravado. */
export async function POST(req: Request) {
  const { slug, q, domain, label } = (await req.json().catch(() => ({}))) as { slug?: string; q?: string; domain?: string; label?: string };
  const s = String(slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!s) return new Response("slug obrigatório", { status: 400 });
  const { site_brandfetch_id, g_cse_key, g_cse_cx } = await getSettings(["site_brandfetch_id", "g_cse_key", "g_cse_cx"]);
  return Response.json({ candidates: await findCandidates(s, site_brandfetch_id || "", String(q || "").slice(0, 80), String(domain || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "").slice(0, 80), { key: g_cse_key || "", cx: g_cse_cx || "" }, String(label || "").slice(0, 60)) });
}
