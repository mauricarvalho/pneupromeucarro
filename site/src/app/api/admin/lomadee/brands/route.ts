import { getLomadeeConfig, listBrands, approvedTireOrgs, shorten, lastShortenErrorText } from "@/lib/lomadee";
import { getSettings, setSetting } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { parseStores } from "@/lib/stores";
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

/** POST → gera link BrandPage (lmdee.link) para cada loja de pneu aprovada e acrescenta em "Lojas parceiras" (aff_store_links)
 *  as que ainda não estão lá (match por nome ou domínio). Linhas escritas à mão ficam como estão. */
export async function POST() {
  const c = await getLomadeeConfig();
  if (!c.key) return Response.json({ error: "sem API key" }, { status: 400 });
  try {
    const ids = new Set(await approvedTireOrgs(c));
    const brands = (await listBrands(c, "", 10)).filter((b) => ids.has(b.id));
    const current = (await getSettings(["aff_store_links"])).aff_store_links || "";
    const have = parseStores(current);
    const host = (u?: string) => { try { return new URL(/^https?:/.test(u || "") ? u! : `https://${u}`).hostname.replace(/^www\./, ""); } catch { return ""; } };
    const added: string[] = [], skipped: string[] = [], failed: string[] = [];
    for (const b of brands) {
      const name = String(b.name || "").trim(); if (!name) continue;
      if (have.some((s) => s.name.toLowerCase() === name.toLowerCase() || (host(b.site) && s.url.includes(host(b.site))))) { skipped.push(name); continue; }
      const short = await shorten(c, b.id, "", [], ["BrandPage"]);
      if (!short) { failed.push(`${name}: ${lastShortenErrorText()}`); continue; }
      const note = b.commission?.value ? `comissão ${b.commission.value}%` : "";
      added.push(`${name.replace(/\|/g, " ")} | ${short}${note ? ` | ${note}` : ""}`);
    }
    if (added.length) { await setSetting("aff_store_links", [current.trim(), ...added].filter(Boolean).join("\n")); revalidatePath("/", "layout"); }
    return Response.json({ added, skipped, failed, total: parseStores([current, ...added].join("\n")).length });
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
