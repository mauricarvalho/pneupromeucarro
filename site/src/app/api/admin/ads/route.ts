import { getAdsConfig, adsReady, listCampaigns, setCampaignStatus, setCampaignBudget, createCampaign } from "@/lib/ads";
import { buildCampaign, type Target, type Theme } from "@/lib/campaign";
import { getSite } from "@/lib/site";
export const dynamic = "force-dynamic";

type Body = { action: "list" | "status" | "budget" | "create"; id?: string; status?: "ENABLED" | "PAUSED"; budget?: number; cpc?: number; target?: Target; theme?: Theme };

/** Ações na conta do Google Ads. Tudo que cria nasce pausado. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Body;
  const c = await getAdsConfig();
  if (!adsReady(c)) return Response.json({ error: "Google Ads não conectado: preencha cliente OAuth e ID da conta em Google, salve e clique em Conectar." }, { status: 400 });
  try {
    if (b.action === "list") return Response.json({ campaigns: await listCampaigns(c) });
    if (b.action === "status" && b.id && b.status) { await setCampaignStatus(c, b.id, b.status); return Response.json({ ok: true }); }
    if (b.action === "budget" && b.id && b.budget) { await setCampaignBudget(c, b.id, b.budget, b.cpc); return Response.json({ ok: true }); }
    if (b.action === "create" && b.target) {
      const site = await getSite();
      const camp = buildCampaign(b.target, site.url, b.theme || "preco");
      const budget = Math.min(Math.max(b.budget || 10, 3), 500), cpc = Math.min(Math.max(b.cpc || 1.5, 0.2), 20);
      const r = await createCampaign(c, camp, { budgetBRL: budget, cpcBRL: cpc });
      return Response.json({ ok: true, ...r, name: camp.campaign, budget, cpc });
    }
    return new Response("ação inválida", { status: 400 });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 502 });
  }
}
