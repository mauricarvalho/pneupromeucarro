import { isAdmin } from "@/lib/admin";
import { scanCommunities, communityConfig, suggestReply } from "@/lib/community";
import { setSettings } from "@/lib/db";
import { sendEmail } from "@/lib/email";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

/** Cron diário: varre Reddit e fóruns, grava tópicos novos sobre pneu e manda um resumo por e-mail com resposta sugerida. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (await isAdmin(req));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const r = await scanCommunities();
  await setSettings({ community_last: JSON.stringify({ at: new Date().toISOString(), sources: r.sources, added: r.new.length }) }).catch(() => {});
  let emailed = false;
  if (r.new.length && !new URL(req.url).searchParams.has("noemail")) {
    const cfg = await communityConfig();
    const rows = await Promise.all(r.new.slice(0, 20).map(async (p) => `<li style="margin:0 0 16px"><a href="${esc(p.url)}" style="font-weight:700">${esc(p.title)}</a><br><span style="color:#666;font-size:12px">${esc(p.source)}${p.size ? ` · ${esc(p.size)}` : ""}</span><br><span style="font-size:13px;color:#333">Sugestão: ${esc(await suggestReply(p, SITE))}</span></li>`));
    const html = `<p>${r.new.length} tópico(s) novo(s) sobre pneu. Responda só quando ajudar de verdade; link no máximo em 1 de cada 4 respostas.</p><ol style="padding-left:18px">${rows.join("")}</ol><p><a href="${SITE}/admin/comunidade">Ver todos e marcar como respondido</a></p>`;
    emailed = await sendEmail(cfg.email, `${r.new.length} tópico(s) sobre pneu nas comunidades`, html);
  }
  return Response.json({ added: r.new.length, emailed, sources: r.sources });
}
