import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/alerts";
import { ACTIVE_DEPARTMENTS } from "@/lib/categories";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const staticPaths = ["", "/drops", "/deals", "/shops", "/about", "/privacy", "/terms", "/contact"];
  const deptPaths = ACTIVE_DEPARTMENTS.map((d) => `/c/${d.slug}`);
  return [...staticPaths, ...deptPaths].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" || path === "/drops" || path === "/deals" ? "daily" : "weekly",
    priority: path === "" ? 1.0 : path.startsWith("/c/") ? 0.8 : 0.6,
  }));
}
