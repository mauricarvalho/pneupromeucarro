import { revalidatePath } from "next/cache";
import { isAdmin, parseBatch, parsePositional } from "@/lib/admin";
import { upsertAffiliateLinks, rejectItems } from "@/lib/db";

export const dynamic = "force-dynamic";
const CORS = { "Access-Control-Allow-Origin": "https://www.mercadolivre.com.br", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
export async function OPTIONS() { return new Response(null, { headers: CORS }); }

/** Recebe o texto colado do gerador em lote e grava os links. Body: texto puro ou JSON {text}. */
export async function POST(req: Request) {
  if (!isAdmin(req)) return new Response("Unauthorized", { status: 401, headers: CORS });
  const ct = req.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await req.json() : { text: await req.text() };
  const text = String(body.text || "");
  const batchIds: string[] = Array.isArray(body.batchIds) ? body.batchIds : [];
  // 1) tenta pares explícitos (ID + link na linha); 2) senão, casa por posição com o lote enviado
  let pairs = parseBatch(text);
  let rejected: string[] = [];
  if (!pairs.length && batchIds.length) ({ links: pairs, rejected } = parsePositional(text, batchIds));
  const n = await upsertAffiliateLinks("mercadolivre", pairs);
  const r = await rejectItems("mercadolivre", rejected);
  revalidatePath("/pneu/[medida]", "page");
  revalidatePath("/carro/[marca]/[modelo]/[ano]", "page");
  return Response.json({ imported: n, rejected: r, parsed: pairs.length + rejected.length }, { headers: CORS });
}
