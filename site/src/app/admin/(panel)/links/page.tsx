import { pendingMlItems, getAffiliateLinks, getSetting, inventoryStats } from "@/lib/db";
import { authorizeUrl } from "@/lib/mlAuth";
import AdminPanel from "./AdminPanel";
import { getAffiliateConfig } from "@/lib/affiliate";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function Admin() {
  const t = process.env.ADMIN_TOKEN || "";
  const pending = await pendingMlItems();
  const mlUser = await getSetting("ml_user_id");
  const mlExpires = Number((await getSetting("ml_expires_at")) || 0);
  const mlHasRefresh = !!(await getSetting("ml_refresh_token"));
  const mlValid = mlUser && Date.now() < mlExpires;
  const mlAuthUrl = process.env.MELI_APP_ID ? authorizeUrl(`${process.env.SITE_URL || "https://pneupromeucarro.vercel.app"}/api/ml/callback`) : null;
  const linked = Object.keys(await getAffiliateLinks("mercadolivre")).length;
  const inv = await inventoryStats();
  const cfg = await getAffiliateConfig();
  const bySize = new Map<string, number>();
  for (const p of pending) bySize.set(p.size, (bySize.get(p.size) || 0) + 1);
  return (
    <div>
      <h1>Links de afiliado (Mercado Livre)</h1>
      <p className="muted"><b>{inv.priced} anúncios no site</b> (com link; {inv.items - inv.priced} na fila, invisíveis até ganhar link) de {inv.products} pneus distintos e {inv.sellers} vendedores, em {inv.sizes} medidas. {linked} com link curto meli.la, {pending.length} na fila do gerador{cfg.mlTool ? " (link direto ativo nos demais; o link curto tem prioridade quando existe)" : ""}.{process.env.DATABASE_URL ? "" : " DATABASE_URL não configurada."}</p>
      <section className="verdict" style={{ marginBottom: 24 }}>
        {mlValid || (mlUser && mlHasRefresh) ? <p>Mercado Livre autorizado (usuário {mlUser}). {mlHasRefresh ? "O token renova sozinho." : <>Token válido por 6 h e sem renovação automática: habilite o escopo <b>offline_access</b> na aplicação do ML e <a href={mlAuthUrl || "#"}>autorize de novo</a>.</>}</p> : mlAuthUrl ? <p>Mercado Livre ainda não autorizado. <a href={mlAuthUrl}>Autorizar com sua conta do Mercado Livre</a> (abre o ML, você aceita, volta aqui).</p> : <p>Defina MELI_APP_ID e MELI_SECRET na Vercel para habilitar a busca de anúncios.</p>}
      </section>
      <AdminPanel token={t} site={process.env.SITE_URL || "https://pneupromeucarro.com.br"} pending={pending.map((p) => ({ id: p.item_id, size: p.size, title: p.title, permalink: p.permalink, price: Number(p.price), quantity: p.quantity }))} />
    </div>
  );
}
