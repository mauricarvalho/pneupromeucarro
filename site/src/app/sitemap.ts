import type { MetadataRoute } from "next";
import { allSizes, allVehiclePages } from "@/lib/vehicles";
import { getSite } from "@/lib/site";
import { brandSummaries } from "@/lib/brands";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const brands = await brandSummaries().catch(() => []);
  const SITE = await getSite();
  return [
    { url: SITE.url, lastModified: now, priority: 1 },
    { url: `${SITE.url}/pneu`, lastModified: now, priority: 0.8 },
    { url: `${SITE.url}/marcas`, lastModified: now, priority: 0.8 },
    { url: `${SITE.url}/calculadora`, lastModified: now, priority: 0.7 },
    { url: `${SITE.url}/ferramentas`, lastModified: now, priority: 0.6 },
    { url: `${SITE.url}/dados`, lastModified: now, priority: 0.7 },
    { url: `${SITE.url}/precos`, lastModified: now, priority: 0.7 },
    { url: `${SITE.url}/incorporar`, lastModified: now, priority: 0.5 },
    { url: `${SITE.url}/idade-do-pneu`, lastModified: now, priority: 0.6 },
    { url: `${SITE.url}/indice-carga-velocidade`, lastModified: now, priority: 0.6 },
    { url: `${SITE.url}/conversor-polegadas`, lastModified: now, priority: 0.6 },
    { url: `${SITE.url}/pressao-dos-pneus`, lastModified: now, priority: 0.6 },
    { url: `${SITE.url}/rodizio-alinhamento-balanceamento`, lastModified: now, priority: 0.6 },
    ...allSizes().map((s) => ({ url: `${SITE.url}/trocar-aro/${s.slug}`, lastModified: now, priority: 0.4 })),
    ...brands.map((b) => ({ url: `${SITE.url}/marca/${b.slug}`, lastModified: now, priority: 0.7 })),
    { url: `${SITE.url}/sobre`, lastModified: now, priority: 0.3 },
    { url: `${SITE.url}/como-ganhamos-dinheiro`, lastModified: now, priority: 0.3 },
    { url: `${SITE.url}/privacidade`, lastModified: now, priority: 0.2 },
    ...allSizes().map((s) => ({ url: `${SITE.url}/pneu/${s.slug}`, lastModified: now, priority: 0.7 })),
    ...allVehiclePages().map((p) => ({ url: `${SITE.url}/carro/${p.marca}/${p.modelo}/${p.ano}`, lastModified: now, priority: 0.6 })),
  ];
}
