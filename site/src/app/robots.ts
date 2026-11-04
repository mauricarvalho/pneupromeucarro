import type { MetadataRoute } from "next";
import { getSite } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const SITE = await getSite();
  // seo_robots_extra: linhas "Disallow: /x" ou "Allow: /y" (admin → SEO)
  const extraDis = SITE.robotsExtra.filter((l) => /^disallow:/i.test(l)).map((l) => l.replace(/^disallow:\s*/i, ""));
  const extraAllow = SITE.robotsExtra.filter((l) => /^allow:/i.test(l)).map((l) => l.replace(/^allow:\s*/i, ""));
  return { rules: { userAgent: "*", allow: ["/", ...extraAllow], disallow: ["/admin", "/api/", "/alerta", ...extraDis] }, sitemap: `${SITE.url}/sitemap.xml` };
}
