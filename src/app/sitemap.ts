import type { MetadataRoute } from "next";
import { getAllDistricts, getWardSummaries } from "@/lib/db";
import { CONSTITUENCIES } from "@/lib/hierarchy";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://apverdictportal.vercel.app").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${base}/telangana`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${base}/districts`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/ai`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const districtRoutes: MetadataRoute.Sitemap = getAllDistricts().map((d) => ({
    url: `${base}/districts/${d.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const constituencyRoutes: MetadataRoute.Sitemap = CONSTITUENCIES.map((c) => ({
    url: `${base}/constituency/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const summaries = await getWardSummaries().catch(() => []);
  const mandalIds = new Set<string>();
  for (const s of summaries) {
    if (s.level === "zptc" || s.level === "mptc") {
      mandalIds.add(s.slug.replace(/-(zptc|mptc)-2026$/, ""));
    }
  }
  const mandalRoutes: MetadataRoute.Sitemap = [...mandalIds].map((id) => ({
    url: `${base}/mandal/${id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...districtRoutes, ...constituencyRoutes, ...mandalRoutes];
}
