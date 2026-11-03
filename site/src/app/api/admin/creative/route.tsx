import { ImageResponse } from "next/og";
import { minPriceBySize } from "@/lib/db";
import { brandSummaries } from "@/lib/brands";
import { sizeFromSlug } from "@/lib/tireSize";
import { versionsFor, distinctSizes } from "@/lib/vehicles";

export const dynamic = "force-dynamic";

/** Criativo para Meta/Google Display: fundo de asfalto, medida/carro/marca, preço real de hoje, marca do site. square 1080×1080 ou story 1080×1920. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const kind = u.searchParams.get("kind") || "size";
  const slug = u.searchParams.get("slug") || "";
  const story = u.searchParams.get("format") === "story";
  const prices = await minPriceBySize().catch(() => ({} as Record<string, { price: number; n: number }>));
  let big = "", sub = "", price = 0, offers = 0;
  if (kind === "size") { const s = sizeFromSlug(slug); if (!s) return new Response("?", { status: 404 }); big = s.canonical; sub = "Pneu"; price = prices[s.canonical]?.price || 0; offers = prices[s.canonical]?.n || 0; }
  else if (kind === "car") { const [marca, modelo, ano] = slug.split("/"); const rows = versionsFor(marca, modelo, Number(ano)); if (!rows.length) return new Response("?", { status: 404 }); const sz = distinctSizes(rows)[0]; big = `${rows[0].modelo} ${ano}`; sub = `Pneu do ${rows[0].marca}`; price = prices[sz.canonical]?.price || 0; offers = prices[sz.canonical]?.n || 0; }
  else { const b = (await brandSummaries()).find((x) => x.slug === slug); if (!b) return new Response("?", { status: 404 }); big = b.label; sub = "Pneus"; price = b.min; offers = b.items; }
  const brl = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");
  const W = 1080, H = story ? 1920 : 1080;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#1c1f22", color: "#f7f6f2", padding: 80, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, border: "8px solid #f7f6f2" }} />
          Pneu pro Meu Carro
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 44, color: "#a9ada8" }}>{sub}</div>
          <div style={{ fontSize: big.length > 14 ? 96 : 140, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>{big}</div>
          {price > 0 ? (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 18, marginTop: 30 }}>
              <div style={{ fontSize: 40, color: "#a9ada8", paddingBottom: 14 }}>a partir de</div>
              <div style={{ fontSize: 120, fontWeight: 800, color: "#1c1f22", background: "#f2c400", padding: "0 24px", borderRadius: 14, lineHeight: 1.15 }}>{brl(price)}</div>
              <div style={{ fontSize: 40, color: "#a9ada8", paddingBottom: 14 }}>por pneu</div>
            </div>
          ) : <div style={{ fontSize: 56, marginTop: 30 }}>Compare preços por pneu</div>}
          {offers ? <div style={{ fontSize: 36, color: "#a9ada8", marginTop: 10 }}>{offers} ofertas comparadas, atualizado hoje</div> : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, color: "#a9ada8", borderTop: "6px solid #f2c400", paddingTop: 30 }}>
          <div style={{ color: "#f7f6f2" }}>pneupromeucarro.com.br</div>
          <div>compare antes de comprar</div>
        </div>
      </div>
    ),
    { width: W, height: H },
  );
}
