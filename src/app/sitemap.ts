import type { MetadataRoute } from "next";
import { getSitemapPosts, listSections } from "@/lib/db-content";

// Cached at Vercel's free CDN edge via Vercel-CDN-Cache-Control in next.config.ts
export const dynamic = "force-dynamic";

const BASE_URL = "https://financialedge.com.ng";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/category`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const [sections, posts] = await Promise.all([
      listSections(50),
      getSitemapPosts(2000),
    ]);

    const categoryEntries: MetadataRoute.Sitemap = sections
      .filter((s) => s.count > 0)
      .map((s) => ({
        url: `${BASE_URL}/category/${s.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));

    const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
      url: `${BASE_URL}/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    return [...staticEntries, ...categoryEntries, ...postEntries];
  } catch (err) {
    console.error("[sitemap] Failed to load dynamic entries:", err);
    return staticEntries;
  }
}
