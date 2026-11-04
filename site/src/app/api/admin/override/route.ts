import { revalidatePath } from "next/cache";
import { setOverride } from "@/lib/db";
export const dynamic = "force-dynamic";
/** POST {item_id, quantity?, hidden?, remold?, reviewed?, note?} → grava a curadoria e aplica no anúncio. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { item_id?: string; quantity?: number | null; hidden?: boolean; remold?: boolean; reviewed?: boolean; note?: string; size?: string };
  const id = String(b.item_id || "").replace(/[^A-Z0-9]/gi, "");
  if (!id) return new Response("item_id obrigatório", { status: 400 });
  const patch: Record<string, unknown> = {};
  if (b.quantity !== undefined) patch.quantity = b.quantity == null ? null : Math.min(8, Math.max(1, Math.round(+b.quantity)));
  for (const k of ["hidden", "remold", "reviewed"] as const) if (typeof b[k] === "boolean") patch[k] = b[k];
  if (typeof b.note === "string") patch.note = b.note.slice(0, 200);
  await setOverride(id, patch);
  revalidatePath("/"); if (b.size) revalidatePath(`/pneu/${b.size.toLowerCase().replace(/[/ ]+/g, "-")}`);
  return Response.json({ ok: true });
}
