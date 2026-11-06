import { sendEmail, dealHtml, confirmHtml } from "@/lib/email";
import { getSite } from "@/lib/site";
import { cheapestBySize, sizeAvg30 } from "@/lib/db";
import { canonicalModel } from "@/lib/models";
import { sellerName } from "@/lib/brandTier";
export const dynamic = "force-dynamic";
/** POST {to, kind?: "teste"|"alerta"|"confirmacao"} → envia o e-mail escolhido com dados reais da 185/65 R15 (exemplo). */
export async function POST(req: Request) {
  const { to, kind } = (await req.json().catch(() => ({}))) as { to?: string; kind?: string };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to || ""))) return Response.json({ error: "E-mail inválido." }, { status: 400 });
  const site = await getSite();
  const size = "185/65 R15", slug = "185-65-r15";
  if (kind === "alerta") {
    const c = (await cheapestBySize().catch(() => ({} as Record<string, { price: number; brand: string | null; title: string; seller: string | null; n: number }>)))[size];
    const avg = await sizeAvg30(size).catch(() => null);
    const min = c?.price || 249.9;
    const m = c ? canonicalModel(c.brand, c.title) : null;
    const html = dealHtml(site.url, size, min, slug, "exemplo", { brand: c?.brand ? c.brand.charAt(0) + c.brand.slice(1).toLowerCase() : null, model: m?.model || null, seller: c ? sellerName(c.seller) : null, avg: avg?.avg || null, n: c?.n || null });
    return Response.json({ sent: await sendEmail(to!, `Pneu ${size} baixou: ${min.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por pneu`, html) });
  }
  if (kind === "confirmacao") return Response.json({ sent: await sendEmail(to!, `Confirme o alerta de ${size}`, confirmHtml(site.url, size, 250, "exemplo")) });
  return Response.json({ sent: await sendEmail(to!, "Teste: Pneu pro Meu Carro", "<p>Se você recebeu isto, o envio está funcionando.</p>") });
}
