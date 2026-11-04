import { getSettings } from "@/lib/db";
import { findCandidates } from "@/lib/logoFetch";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** POST {slug, q?} → lista de candidatos para curadoria (URL remota + origem). Nada é gravado. */
export async function POST(req: Request) {
  const { slug, q, domain } = (await req.json().catch(() => ({}))) as { slug?: string; q?: string; domain?: string };
  const s = String(slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!s) return new Response("slug obrigatório", { status: 400 });
  const { site_brandfetch_id } = await getSettings(["site_brandfetch_id"]);
  return Response.json({ candidates: await findCandidates(s, site_brandfetch_id || "", String(q || "").slice(0, 80), String(domain || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "").slice(0, 80)) });
}
