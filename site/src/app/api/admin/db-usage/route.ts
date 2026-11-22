import { isAdmin } from "@/lib/admin";
import { dbUsage, purgeHistory, vacuumFull } from "@/lib/db";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET: tamanho do banco por tabela e lixo comprovado. ?apply=1 roda a limpeza (histórico de anúncios que já saíram, tentativas de login antigas).
 *  &vacuum=price_history devolve o espaço ao disco depois da limpeza (trava a tabela por alguns segundos; sem isso o tamanho cobrado pelo Neon não cai). */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams;
  const before = await dbUsage();
  if (!q.has("apply")) return Response.json({ before });
  const purged = await purgeHistory();
  const vacuum = q.get("vacuum") ? await vacuumFull(q.get("vacuum")!) : null;
  return Response.json({ before, purged, vacuum, after: await dbUsage() });
}
