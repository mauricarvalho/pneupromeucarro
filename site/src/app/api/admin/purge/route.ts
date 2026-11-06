import { revalidatePath } from "next/cache";
import { purgeItemsByPrefix } from "@/lib/db";
export const dynamic = "force-dynamic";
/** POST {prefix} → apaga anúncios com esse prefixo de id ("LM-" feed Lomadee, "LS-pneustore-"…) e regenera as páginas. */
export async function POST(req: Request) {
  const { prefix } = (await req.json().catch(() => ({}))) as { prefix?: string };
  const p = String(prefix || "");
  if (!/^(LM-|LS-[a-z]+-)$/.test(p)) return new Response("prefixo inválido (LM- ou LS-<loja>-)", { status: 400 });
  const n = await purgeItemsByPrefix(p);
  revalidatePath("/", "layout");
  return Response.json({ removed: n });
}
