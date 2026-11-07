import { revalidatePath } from "next/cache";
import { rebrandItems } from "@/lib/db";
import { resolveBrand, BY_BRAND, isNotNewTire } from "@/lib/brandDict";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** POST → reclassifica a marca de todos os anúncios (ML e lojas) pelo título e regenera as páginas. */
export async function POST() {
  try { const r = await rebrandItems((t) => resolveBrand(t), (b) => !!BY_BRAND[b.toUpperCase()], isNotNewTire); if (r.changed || r.removed) revalidatePath("/", "layout"); return Response.json(r); }
  catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 500 }); }
}
