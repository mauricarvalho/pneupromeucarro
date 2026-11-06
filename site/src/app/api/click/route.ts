import { createHash } from "node:crypto";
import { addClick, itemBrief } from "@/lib/db";
export const dynamic = "force-dynamic";

/** Beacon de clique em "Ver na loja". Sem cookie, sem IP em claro (hash com sal diário), cidade pela geolocalização da Vercel.
 *  Aceita só POST same-origin com JSON pequeno; o dono do site (opt-out pmc_noga) não conta. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin") || ""; const host = req.headers.get("host") || "";
  if (origin && !origin.endsWith(host)) return new Response(null, { status: 204 });
  if (/pmc_noga=1/.test(req.headers.get("cookie") || "")) return new Response(null, { status: 204 });
  const raw = await req.text().catch(() => ""); if (raw.length > 1500) return new Response(null, { status: 204 });
  let b: { id?: string; href?: string; page?: string; store?: string } = {}; try { b = JSON.parse(raw); } catch { return new Response(null, { status: 204 }); }
  const clean = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[<>\u0000-\u001f]/g, "").slice(0, n) : null);
  const id = clean(b.id, 60); const href = clean(b.href, 300) || "";
  const page = clean(b.page, 160); const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const salt = new Date().toISOString().slice(0, 10) + (process.env.ADMIN_TOKEN || "");
  const ua = req.headers.get("user-agent") || "";
  const device = /mobile|android|iphone/i.test(ua) ? "celular" : /ipad|tablet/i.test(ua) ? "tablet" : "desktop";
  const item = id ? await itemBrief(id).catch(() => null) : null;
  const store = item?.seller || clean(b.store, 40) || (/mercadolivre|meli\.la/.test(href) ? "Mercado Livre" : /lmdee\.link/.test(href) ? "Lomadee" : null);
  await addClick({
    item_id: id, store, title: item?.title?.slice(0, 120) || null, size: item?.size || null, page,
    city: decodeURIComponent(req.headers.get("x-vercel-ip-city") || "") || null, region: req.headers.get("x-vercel-ip-country-region") || null, country: req.headers.get("x-vercel-ip-country") || null,
    device, ref: clean(req.headers.get("referer")?.replace(/^https?:\/\/[^/]+/, ""), 160), ip: ip ? createHash("sha256").update(salt + ip).digest("hex").slice(0, 24) : null,
  }).catch(() => {});
  return new Response(null, { status: 204 });
}
