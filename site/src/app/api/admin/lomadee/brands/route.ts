import { getLomadeeConfig, listBrands } from "@/lib/lomadee";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** GET ?q= → marcas/lojas do Lomadee com estado de afiliação (aprovada = canal sem mensagem de bloqueio). */
export async function GET(req: Request) {
  const c = await getLomadeeConfig();
  if (!c.key) return Response.json({ error: "sem API key" }, { status: 400 });
  const q = new URL(req.url).searchParams.get("q") || "";
  try {
    const brands = await listBrands(c, q, 15);
    const rows = brands.map((b) => { const ch = b.channels || []; const msg = ch.map((x) => x.message).filter(Boolean)[0] || ""; return { id: b.id, name: b.name, site: b.site, segment: b.segment, commission: b.commission?.value ?? null, approved: ch.length > 0 && !msg, message: msg, logo: b.logo }; });
    return Response.json({ brands: rows });
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
