import { revalidatePath } from "next/cache";
export const dynamic = "force-dynamic";
/** Regenera todas as páginas (home, medidas, carros, marcas) sem redeploy. */
export async function POST() {
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
