import { isAdmin } from "@/lib/admin";
import { getAccessToken } from "@/lib/mlAuth";

export const dynamic = "force-dynamic";

/** Diagnóstico: testa variantes da API do ML e devolve status + corpo (truncado) de cada uma. */
export async function GET(req: Request) {
  if (!isAdmin(req)) return new Response("Unauthorized", { status: 401 });
  const token = await getAccessToken();
  const h: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const tests: Record<string, string> = {
    search_q_auth: "https://api.mercadolibre.com/sites/MLB/search?q=pneu%20185%2F65%20r15&limit=3",
    search_q_anon: "https://api.mercadolibre.com/sites/MLB/search?q=pneu%20185%2F65%20r15&limit=3#anon",
    search_cat_auth: "https://api.mercadolibre.com/sites/MLB/search?category=MLB1747&limit=3",
    products_search: "https://api.mercadolibre.com/products/search?status=active&site_id=MLB&q=pneu%20185%2F65%20r15&limit=3",
    users_me: "https://api.mercadolibre.com/users/me",
    highlights: "https://api.mercadolibre.com/highlights/MLB/category/MLB1747",
  };
  const out: Record<string, unknown> = { hasToken: !!token };
  await Promise.all(Object.entries(tests).map(async ([k, u]) => {
    const anon = u.endsWith("#anon");
    try {
      const r = await fetch(u.replace("#anon", ""), { headers: anon ? {} : h, cache: "no-store" });
      const t = await r.text();
      out[k] = { status: r.status, body: t.slice(0, 300) };
    } catch (e) { out[k] = String(e); }
  }));
  return Response.json(out);
}
