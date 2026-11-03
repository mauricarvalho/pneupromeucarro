import { timingSafeEqual } from "node:crypto";
import { COOKIE, signSession } from "@/lib/adminAuth";
import { sql, ensureSchema } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Login por senha (ADMIN_PASSWORD). Limite: 5 tentativas erradas por IP a cada 15 min, contadas no banco. */
export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}));
  const expected = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_TOKEN;
  if (!expected || !secret) return Response.json({ error: "Defina ADMIN_PASSWORD e ADMIN_TOKEN na Vercel." }, { status: 503 });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  const db = sql();
  if (db) {
    await ensureSchema();
    const n = (await db`SELECT COUNT(*)::int AS n FROM login_attempts WHERE ip = ${ip} AND at > now() - interval '15 minutes'`) as { n: number }[];
    if ((n[0]?.n || 0) >= 5) return Response.json({ error: "Muitas tentativas. Espere 15 minutos." }, { status: 429 });
  }
  const a = Buffer.from(String(password || "")), b = Buffer.from(expected);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (!ok) {
    if (db) await db`INSERT INTO login_attempts (ip) VALUES (${ip})`;
    return Response.json({ error: "Senha incorreta." }, { status: 401 });
  }
  const { value, expires } = await signSession(secret);
  return Response.json({ ok: true }, { headers: { "set-cookie": `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${expires.toUTCString()}` } });
}
