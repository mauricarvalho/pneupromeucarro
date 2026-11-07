import { allSizes, loadVehicles, slugify } from "@/lib/vehicles";
import { minPriceBySize } from "@/lib/db";
import { brandSummaries } from "@/lib/brands";
import { getAiConfig } from "@/lib/ai";
import { getAdsConfig, adsReady } from "@/lib/ads";
import Generator from "./Generator";

export const dynamic = "force-dynamic";

export default async function Campanhas() {
  const [prices, brands, ai, adsCfg] = await Promise.all([minPriceBySize().catch(() => ({} as Record<string, { price: number; n: number }>)), brandSummaries().catch(() => []), getAiConfig(), getAdsConfig()]);
  const sizes = allSizes().map((s) => ({ size: s.canonical, slug: s.slug, min: prices[s.canonical]?.price || 0, offers: prices[s.canonical]?.n || 0 }))
    .sort((a, b) => b.offers - a.offers);
  const seen = new Set<string>();
  const cars = loadVehicles().map((v) => ({ marca: v.marca, modelo: v.modelo, ano: v.anoFim, slug: `${slugify(v.marca)}/${v.modeloSlug}/${v.anoFim}`, size: v.medida_original }))
    .filter((c) => { const k = `${c.marca}|${c.modelo}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((c) => ({ ...c, min: prices[c.size]?.price || 0, offers: prices[c.size]?.n || 0 }));
  return (
    <>
      <h1>Campanhas (Ads)</h1>
      <p className="muted">Gera, a partir dos dados de hoje, uma campanha de pesquisa no Google (palavras-chave, anúncio responsivo, CSV para o Google Ads Editor) e anúncios para Instagram/Facebook (textos, públicos, criativos em imagem). {ai.key ? `IA ligada (${ai.provider}/${ai.model}).` : "IA desligada: configure em IA para o botão Refinar."}</p>
      <Generator sizes={sizes} cars={cars} brands={brands.map((b) => ({ brand: b.brand, slug: b.slug, label: b.label, min: b.min, sizes: b.sizes, models: b.models, index: b.index }))} aiOn={!!ai.key} adsOn={adsReady(adsCfg)} />
    </>
  );
}
