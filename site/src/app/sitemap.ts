import type { MetadataRoute } from "next";
import { allSizes, allVehiclePages } from "@/lib/vehicles";
import { SITE } from "./layout";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE.url, lastModified: now, priority: 1 },
    { url: `${SITE.url}/pneu`, lastModified: now, priority: 0.8 },
    { url: `${SITE.url}/sobre`, lastModified: now, priority: 0.3 },
    { url: `${SITE.url}/como-ganhamos-dinheiro`, lastModified: now, priority: 0.3 },
    { url: `${SITE.url}/privacidade`, lastModified: now, priority: 0.2 },
    ...allSizes().map((s) => ({ url: `${SITE.url}/pneu/${s.slug}`, lastModified: now, priority: 0.7 })),
    ...allVehiclePages().map((p) => ({ url: `${SITE.url}/carro/${p.marca}/${p.modelo}/${p.ano}`, lastModified: now, priority: 0.6 })),
  ];
}
