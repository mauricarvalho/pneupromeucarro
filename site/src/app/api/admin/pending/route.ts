import { isAdmin } from "@/lib/admin";
import { pendingMlItems } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Lista anúncios do ML ainda sem link de afiliado. ?format=urls devolve só as URLs (para colar no gerador em lote). */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const items = await pendingMlItems();
  const format = new URL(req.url).searchParams.get("format");
  if (format === "urls") return new Response(items.map((i) => i.permalink).join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
  return Response.json({ count: items.length, items });
}
