import { getAdsConfig, exchangeCode } from "@/lib/ads";
import { getSite } from "@/lib/site";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get("code"), err = u.searchParams.get("error");
  const [c, site] = await Promise.all([getAdsConfig(), getSite()]);
  const back = new URL("/admin/google", site.url);
  if (err || !code) { back.searchParams.set("ads", `erro: ${err || "sem código"}`); return Response.redirect(back.toString(), 302); }
  try { await exchangeCode(c, site.url, code); back.searchParams.set("ads", "conectado"); }
  catch (e) { back.searchParams.set("ads", String((e as Error).message)); }
  return Response.redirect(back.toString(), 302);
}
