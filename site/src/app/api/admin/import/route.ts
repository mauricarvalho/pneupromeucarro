import { revalidatePath } from "next/cache";
import { isAdmin, parseBatch } from "@/lib/admin";
import { upsertAffiliateLinks } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Recebe o texto colado do gerador em lote e grava os links. Body: texto puro ou JSON {text}. */
export async function POST(req: Request) {
  if (!isAdmin(req)) return new Response("Unauthorized", { status: 401 });
  const ct = req.headers.get("content-type") || "";
  const text = ct.includes("application/json") ? (await req.json()).text : await req.text();
  const pairs = parseBatch(String(text || ""));
  const n = await upsertAffiliateLinks("mercadolivre", pairs);
  revalidatePath("/pneu/[medida]", "page");
  revalidatePath("/carro/[marca]/[modelo]/[ano]", "page");
  return Response.json({ imported: n, parsed: pairs.length });
}
