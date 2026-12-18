import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/alerts";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/search", "/admin", "/api/admin"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
