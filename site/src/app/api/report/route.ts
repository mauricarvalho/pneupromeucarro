import { createHash } from "crypto";
import { addReport, itemExists } from "@/lib/db";
import { getSite } from "@/lib/site";
export const dynamic = "force-dynamic";
const REASONS = new Set(["preco", "quantidade", "fora", "medida", "outro"]);
const MAX_BODY = 2048;

/** Reporte público de anúncio errado. Sem login. Defesas: mesma origem, corpo pequeno, honeypot, item precisa existir,
 *  texto saneado (sem tags/controle), IP só como hash salgado (LGPD), limites por IP e global, e saída sempre escapada pelo React no admin. */
export async function POST(req: Request) {
  const site = await getSite();
  // Só aceita chamadas da própria página (CSRF e scripts de terceiros). Origin falta em alguns clientes antigos; aí cai no Referer.
  const origin = req.headers.get("origin") || (req.headers.get("referer") || "").replace(/^(https?:\/\/[^/]+).*$/, "$1");
  const allowed = [site.url, process.env.SITE_URL, process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`, process.env.NODE_ENV !== "production" ? "http://localhost:3000" : ""].filter(Boolean).map((u) => String(u).replace(/\/$/, ""));
  if (!origin || !allowed.some((a) => origin === a || origin.endsWith(".vercel.app"))) return new Response("forbidden", { status: 403 });
  if (!/application\/json/.test(req.headers.get("content-type") || "")) return new Response("bad request", { status: 400 });
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY) return new Response("too large", { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return new Response("too large", { status: 413 });
  let b: { item_id?: unknown; size?: unknown; reason?: unknown; note?: unknown; hp?: unknown } = {};
  try { b = JSON.parse(raw); } catch { return new Response("bad request", { status: 400 }); }
  if (b.hp) return Response.json({ ok: true }); // honeypot preenchido: bot. Responde ok e descarta.
  const id = typeof b.item_id === "string" ? b.item_id.replace(/[^A-Z0-9-]/gi, "").slice(0, 40) : "";
  const reason = typeof b.reason === "string" ? b.reason : "";
  if (!id || !REASONS.has(reason)) return new Response("bad request", { status: 400 });
  if (!(await itemExists(id))) return new Response("not found", { status: 404 }); // nada de lixo no banco
  const clean = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[<>]/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "");
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const ipHash = ip ? createHash("sha256").update(`${process.env.ADMIN_TOKEN || "pmc"}:${ip}`).digest("hex").slice(0, 32) : undefined;
  const r = await addReport({ item_id: id, size: clean(b.size, 20), reason, note: clean(b.note, 300), ip: ipHash });
  if (!r.ok) return new Response(r.reason === "limite" ? "Muitos reportes; tente mais tarde." : "Indisponível", { status: 429, headers: { "retry-after": "3600" } });
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
