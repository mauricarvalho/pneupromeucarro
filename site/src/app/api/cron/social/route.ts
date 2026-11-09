import { isAdmin } from "@/lib/admin";
import { addSocial, expireSocialDrafts, minPriceBySize, openSocialCount, recentSocial } from "@/lib/db";
import { pickNext } from "@/lib/social";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
const MAX_OPEN = 6;

/** Cron diário (07:00 BRT, depois do crawl das 06:00): gera 1 rascunho, alternando preço do dia e dica. Não publica nada. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (await isAdmin(req));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const expired = await expireSocialDrafts();
  // Fila cheia = você não está postando; gerar mais só acumularia rascunho velho.
  if ((await openSocialCount()) >= MAX_OPEN) return Response.json({ created: null, expired, note: `fila com ${MAX_OPEN} rascunhos abertos` });
  const [last, prices] = await Promise.all([recentSocial(30), minPriceBySize().catch(() => ({}))]);
  const next = pickNext(last, prices);
  const id = await addSocial(next.kind, next.ref);
  return Response.json({ created: id ? next : null, expired });
}
