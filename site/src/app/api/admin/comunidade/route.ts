import { isAdmin } from "@/lib/admin";
import { setCommunityStatus } from "@/lib/db";
export const dynamic = "force-dynamic";
/** POST {id, status: replied|ignored|new} */
export async function POST(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const { id, status } = (await req.json().catch(() => ({}))) as { id?: number; status?: string };
  if (!id || !["replied", "ignored", "new"].includes(status || "")) return new Response("inválido", { status: 400 });
  await setCommunityStatus(Number(id), status!);
  return Response.json({ ok: true });
}
