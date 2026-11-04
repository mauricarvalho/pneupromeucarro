export const dynamic = "force-dynamic";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, OPTIONS" };
export async function OPTIONS() { return new Response(null, { headers: CORS }); }
/** Rota pública para diagnóstico de conectividade (extensão, monitoramento). */
export async function GET() { return Response.json({ ok: true, at: new Date().toISOString() }, { headers: CORS }); }
