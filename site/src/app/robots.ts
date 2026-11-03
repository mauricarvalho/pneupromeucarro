import type { MetadataRoute } from "next";
import { getSite } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const SITE = await getSite();
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/alerta"] }, sitemap: `${SITE.url}/sitemap.xml` };
}
