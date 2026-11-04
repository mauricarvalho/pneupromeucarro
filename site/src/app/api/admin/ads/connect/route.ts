import { getAdsConfig, authUrl } from "@/lib/ads";
import { getSite } from "@/lib/site";
export const dynamic = "force-dynamic";
/** Inicia o OAuth do Google Ads (precisa de client id/secret salvos). */
export async function GET() {
  const [c, site] = await Promise.all([getAdsConfig(), getSite()]);
  if (!c.clientId || !c.clientSecret) return new Response("Salve o ID e a chave do cliente OAuth antes de conectar.", { status: 400 });
  return Response.redirect(authUrl(c, site.url), 302);
}
