import { isAdmin } from "@/lib/admin";
import { communityConfig } from "@/lib/community";
import { sendEmail } from "@/lib/email";
import { checkWatch, enrichPending, runDiscovery } from "@/lib/prospectRun";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Cron semanal (segunda, 07:30 BRT): 1) busca páginas novas, 2) lê as que ainda não foram lidas, 3) confere os links no ar.
 *  ?only=search|enrich|watch roda uma etapa só (botões do admin). Não envia e-mail para ninguém; só avisa você quando um link cai. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (await isAdmin(req));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const only = new URL(req.url).searchParams.get("only");
  const start = Date.now(), deadline = start + 48_000;
  const out: Record<string, unknown> = {};
  if (!only || only === "search") out.search = await runDiscovery(4).catch((e) => ({ error: (e as Error).message }));
  if (!only || only === "enrich") out.enrich = await enrichPending(only === "enrich" ? 24 : 16, deadline).catch((e) => ({ error: (e as Error).message }));
  if (!only || only === "watch") {
    const w = await checkWatch(30, deadline).catch((e) => ({ error: (e as Error).message }));
    out.watch = w;
    if ("newlyLost" in w && w.newlyLost.length) {
      const to = (await communityConfig().catch(() => null))?.email;
      if (to) out.emailed = await sendEmail(to, `${w.newlyLost.length} backlink(s) saiu do ar`, `<p>Estas páginas não têm mais link para o site (2 checagens seguidas):</p><ul>${w.newlyLost.map((u) => `<li>${u.replace(/[<>&"]/g, "")}</li>`).join("")}</ul><p><a href="${process.env.SITE_URL || "https://pneupromeucarro.com.br"}/admin/prospeccao">Abrir o monitor</a></p>`).catch(() => false);
    }
  }
  out.seconds = Math.round((Date.now() - start) / 1000);
  return Response.json(out);
}
