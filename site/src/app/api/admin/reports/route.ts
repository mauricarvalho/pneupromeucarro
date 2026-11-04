import { resolveReports } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { item_id?: string };
  const id = String(b.item_id || "").replace(/[^A-Z0-9-]/gi, "");
  if (!id) return new Response("item_id obrigatório", { status: 400 });
  await resolveReports(id);
  return Response.json({ ok: true });
}
