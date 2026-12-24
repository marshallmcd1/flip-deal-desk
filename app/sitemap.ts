import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const routes = ["", "/markets", "/contractors", "/rehab-costs", "/lenders", "/flips", "/submit", "/sponsor"];
  return routes.map((route) => ({
    url: `${base}${route || "/"}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "weekly",
    priority: route === "" ? 1 : 0.7,
  }));
}
