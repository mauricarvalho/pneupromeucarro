import { crawlML } from "@/lib/ml";
import { allSizes } from "@/lib/vehicles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Cron diário (vercel.json): varre as medidas da base e atualiza ml_items. Protegido por CRON_SECRET (padrão da Vercel) ou ADMIN_TOKEN. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const ok = (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) || (process.env.ADMIN_TOKEN && auth === `Bearer ${process.env.ADMIN_TOKEN}`) || new URL(req.url).searchParams.get("token") === process.env.ADMIN_TOKEN;
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const sizes = allSizes();
  const results: Record<string, number | string> = {};
  // Lotes pequenos em paralelo para caber no limite de tempo da função.
  for (let i = 0; i < sizes.length; i += 5) {
    await Promise.all(sizes.slice(i, i + 5).map(async (s) => {
      try { results[s.canonical] = await crawlML(s); } catch (e) { results[s.canonical] = String(e); }
    }));
  }
  return Response.json({ sizes: sizes.length, results });
}
