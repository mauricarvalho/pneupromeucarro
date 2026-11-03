import { cookies } from "next/headers";
import { pendingMlItems, getAffiliateLinks, getSetting, inventoryStats } from "@/lib/db";
import { authorizeUrl } from "@/lib/mlAuth";
import AdminPanel from "./AdminPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function Admin({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const cookieToken = (await cookies()).get("admin")?.value;
  const t = token || cookieToken || "";
  const ok = !!process.env.ADMIN_TOKEN && t === process.env.ADMIN_TOKEN;
  if (!ok) {
    return (
      <main><div className="inner">
        <h1 style={{ color: "var(--fg)" }}>Admin</h1>
        <p className="muted">{process.env.ADMIN_TOKEN ? "Abra esta página com ?token=SEU_TOKEN." : "Defina a variável ADMIN_TOKEN na Vercel para habilitar o admin."}</p>
      </div></main>
    );
  }
  const pending = await pendingMlItems();
  const mlUser = await getSetting("ml_user_id");
  const mlExpires = Number((await getSetting("ml_expires_at")) || 0);
  const mlHasRefresh = !!(await getSetting("ml_refresh_token"));
  const mlValid = mlUser && Date.now() < mlExpires;
  const mlAuthUrl = process.env.MELI_APP_ID ? authorizeUrl(`${process.env.SITE_URL || "https://pneupromeucarro.vercel.app"}/api/ml/callback`) : null;
  const linked = Object.keys(await getAffiliateLinks("mercadolivre")).length;
  const inv = await inventoryStats();
  const bySize = new Map<string, number>();
  for (const p of pending) bySize.set(p.size, (bySize.get(p.size) || 0) + 1);
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Links do Mercado Livre</h1>
      <p className="muted"><b>{inv.items} anúncios</b> ({inv.priced} com preço) de {inv.products} pneus distintos e {inv.sellers} vendedores, em {inv.sizes} medidas. {linked} com link curto meli.la, {pending.length} na fila do gerador{process.env.ML_MATT_TOOL ? " (link direto ativo, fila opcional)" : ""}.{process.env.DATABASE_URL ? "" : " DATABASE_URL não configurada."}</p>
      <section className="verdict" style={{ marginBottom: 24 }}>
        {mlValid || (mlUser && mlHasRefresh) ? <p>Mercado Livre autorizado (usuário {mlUser}). {mlHasRefresh ? "O token renova sozinho." : <>Token válido por 6 h e sem renovação automática: habilite o escopo <b>offline_access</b> na aplicação do ML e <a href={mlAuthUrl || "#"}>autorize de novo</a>.</>}</p> : mlAuthUrl ? <p>Mercado Livre ainda não autorizado. <a href={mlAuthUrl}>Autorizar com sua conta do Mercado Livre</a> (abre o ML, você aceita, volta aqui).</p> : <p>Defina MELI_APP_ID e MELI_SECRET na Vercel para habilitar a busca de anúncios.</p>}
      </section>
      <AdminPanel token={t} pending={pending.map((p) => ({ id: p.item_id, size: p.size, title: p.title, permalink: p.permalink, price: Number(p.price), quantity: p.quantity }))} />
    </div></main>
  );
}
