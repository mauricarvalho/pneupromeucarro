import { isAdmin } from "@/lib/admin";
import { pendingMlItems } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Próximo lote de até 30 anúncios sem link, para o bookmarklet do gerador. CORS aberto (a rota exige Bearer ADMIN_TOKEN; a extensão chama de chrome-extension://). */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };

export async function OPTIONS() { return new Response(null, { headers: CORS }); }

export async function GET(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401, headers: CORS });
  const n = Math.min(30, Number(new URL(req.url).searchParams.get("n") || 30));
  const items = (await pendingMlItems(n)).slice(0, n);
  return Response.json({ remaining: (await pendingMlItems(2000)).length, items: items.map((i) => ({ id: i.item_id, url: i.permalink, size: i.size })) }, { headers: CORS });
}
