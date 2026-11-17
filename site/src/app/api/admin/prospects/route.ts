import { isAdmin } from "@/lib/admin";
import { addProspects, addWatch, removeWatch, setProspectNote, setProspectStatus } from "@/lib/db";
import { blockedDomain, host, isPublicUrl, kindOf } from "@/lib/prospects";
import { enrichPending } from "@/lib/prospectRun";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const SITE_HOST = host(process.env.SITE_URL || "https://pneupromeucarro.com.br");
const STATUS = ["new", "sent", "replied", "won", "skipped"];

/** POST {action: add|status|note|watch-add|watch-del, ...}. Tudo manual: nada aqui envia e-mail. */
export async function POST(req: Request) {
  if (!(await isAdmin(req))) return new Response("Unauthorized", { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; urls?: string[]; id?: number; status?: string; note?: string; url?: string; label?: string };
  if (b.action === "add") {
    const urls = [...new Set((b.urls || []).map((u) => u.trim()).filter(Boolean))].slice(0, 40);
    const bad = urls.filter((u) => !isPublicUrl(u));
    const rows = urls.filter((u) => isPublicUrl(u) && !blockedDomain(host(u), SITE_HOST)).map((u) => ({ url: u.split("#")[0], domain: host(u), score: 5, kind: kindOf(u), title: undefined }));
    const added = await addProspects(rows);
    const e = await enrichPending(10, Date.now() + 30_000);
    return Response.json({ added, ignored: urls.length - rows.length, invalid: bad.length, enriched: e.done });
  }
  if (b.action === "status" && b.id && STATUS.includes(b.status || "")) {
    const p = await setProspectStatus(Number(b.id), b.status!);
    if (p && b.status === "won") await addWatch(p.url, p.title, Number(b.id)); // link no ar: passa a ser vigiado
    return Response.json({ ok: !!p });
  }
  if (b.action === "note" && b.id) { await setProspectNote(Number(b.id), String(b.note || "")); return Response.json({ ok: true }); }
  if (b.action === "watch-add" && b.url) {
    if (!isPublicUrl(b.url)) return Response.json({ error: "URL inválida" }, { status: 400 });
    await addWatch(b.url.trim().split("#")[0], b.label || null, null); return Response.json({ ok: true });
  }
  if (b.action === "watch-del" && b.url) { await removeWatch(b.url); return Response.json({ ok: true }); }
  return new Response("inválido", { status: 400 });
}
