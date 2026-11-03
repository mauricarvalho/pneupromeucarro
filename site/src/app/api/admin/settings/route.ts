import { revalidatePath } from "next/cache";
import { setSettings } from "@/lib/db";

export const dynamic = "force-dynamic";
const ALLOWED = /^(aff_|seo_|site_|home_|ai_|g_)[a-z0-9_]+$/;

export async function POST(req: Request) {
  const { entries } = await req.json().catch(() => ({}));
  if (!entries || typeof entries !== "object") return new Response("bad request", { status: 400 });
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(entries)) if (ALLOWED.test(k) && typeof v === "string" && v.length <= 8000) clean[k] = v.trim();
  await setSettings(clean);
  revalidatePath("/", "layout"); // configurações afetam todas as páginas (links, SEO)
  return Response.json({ ok: true, saved: Object.keys(clean) });
}
