import { brandAudit } from "@/lib/db";
export const dynamic = "force-dynamic";
/** GET → marcas no banco com contagem e 4 títulos de exemplo (para revisar o dicionário). */
export async function GET() { try { return Response.json(await brandAudit()); } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 500 }); } }
