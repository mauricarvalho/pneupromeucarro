import { addReport } from "@/lib/db";
export const dynamic = "force-dynamic";
const REASONS = new Set(["preco", "quantidade", "fora", "medida", "outro"]);
/** POST {item_id, size?, reason, note?} — reporte público de anúncio errado. Sem login; limitado por IP. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { item_id?: string; size?: string; reason?: string; note?: string; hp?: string };
  if (b.hp) return Response.json({ ok: true }); // honeypot
  const id = String(b.item_id || "").replace(/[^A-Z0-9-]/gi, "").slice(0, 40);
  const reason = String(b.reason || "");
  if (!id || !REASONS.has(reason)) return new Response("bad request", { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null;
  const r = await addReport({ item_id: id, size: String(b.size || "").slice(0, 20), reason, note: String(b.note || "").slice(0, 300), ip: ip || undefined });
  if (!r.ok) return new Response(r.reason === "limite" ? "Muitos reportes; tente mais tarde." : "Indisponível", { status: 429 });
  return Response.json({ ok: true });
}
