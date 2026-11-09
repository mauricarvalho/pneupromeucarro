import { isAdmin } from "@/lib/admin";
import { setSocialStatus } from "@/lib/db";
export const dynamic = "force-dynamic";
/** POST {id, status: posted|skipped|draft} */
export async function POST(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const { id, status } = (await req.json().catch(() => ({}))) as { id?: number; status?: string };
  if (!id || !["posted", "skipped", "draft"].includes(status || "")) return new Response("inválido", { status: 400 });
  await setSocialStatus(Number(id), status!);
  return Response.json({ ok: true });
}
