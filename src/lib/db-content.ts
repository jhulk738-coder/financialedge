// Database-based content fetching for frontend
// Uses Next.js Data Cache (unstable_cache) with timed revalidation and cache tags
// so public pages don't hit Neon on every single visitor or crawler request.

import { neon } from "@neondatabase/serverless";
// Disabled to stay under Vercel Hobby Runtime Cache Writes limit (200K/mo);
// caching is handled at the free ephemeral Vercel CDN layer via Vercel-CDN-Cache-Control headers.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const unstable_cache = <T extends (...args: any[]) => Promise<any>>(fn: T, _keys?: string[], _opts?: any): T => fn;
import { formatCategoryName } from "./image-utils";

const getDb = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined");
  }
  return neon(connectionString);
};

export type ContentItem = {
  slug: string;
  url: string;
  title: string | null;
  description: string | null;
  featuredImage: string | null;
  publishedAt: string | null;
  html: string;
  section?: string | null;
  sectionSlug?: string | null;
  type?: "post" | "page";
  author?: string | null;
};

export type ContentIndexItem = {
  slug: string;
  type: "post" | "page";
  title: string | null;
  description: string | null;
  publishedAt: string | null;
  featuredImage: string | null;
  sourceUrl: string;
  section?: string | null;
  sectionSlug?: string | null;
  author?: string | null;
};

export type SectionInfo = {
  section: string;
  slug: string;
  count: number;
};

export type CategoryBlock = {
  section: string;
  slug: string;
  count: number;
  posts: ContentIndexItem[];
};

export type PaginatedPosts = {
  posts: ContentIndexItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function toIsoString(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  const s = String(val);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toISOString();
}

function mapPostRow(
  row: any,
  sectionNames?: Map<string, string>,
  forcedSlug?: string
): ContentIndexItem {
  const rawSlug = forcedSlug || row.categories?.[0] || null;
  const displayName = rawSlug
    ? sectionNames?.get(rawSlug) || formatCategoryName(rawSlug)
    : null;

  return {
    slug: String(row.slug),
    type: "post" as const,
    title: row.title ?? null,
    description: row.description ?? null,
    publishedAt: toIsoString(row.publishedat ?? row.publishedAt),
    featuredImage: row.featuredimage || row.featuredImage || null,
    sourceUrl: `/${row.slug}`,
    section: displayName,
    sectionSlug: rawSlug,
    author: row.author || null,
  };
}

// Always returns true since we have database
export function hasImportedContent() {
  return true;
}

// Cached category lookup map so post cards show proper names ("Learning Centre", "Agro Business", etc.)
const fetchSectionsCached = unstable_cache(
  async (limit: number): Promise<SectionInfo[]> => {
    const db = getDb();
    const result = await db`
      SELECT
        c.name as section,
        c.slug,
        COUNT(p.id)::int as count
      FROM categories c
      LEFT JOIN posts p ON c.slug = ANY(p.categories) AND LOWER(TRIM(p.status)) = 'publish'
      GROUP BY c.id, c.name, c.slug
      ORDER BY count DESC
      LIMIT ${limit}
    `;

    return result.map((row: any) => ({
      section: String(row.section),
      slug: String(row.slug),
      count: Number(row.count || 0),
    }));
  },
  ["db-sections"],
  { revalidate: 3600, tags: ["categories", "posts"] }
);

async function getSectionNameMap(): Promise<Map<string, string>> {
  const sections = await fetchSectionsCached(50);
  const map = new Map<string, string>();
  for (const s of sections) {
    map.set(s.slug, s.section);
  }
  return map;
}

// List latest posts from database (cached)
const fetchLatestPostsCached = unstable_cache(
  async (limit: number): Promise<ContentIndexItem[]> => {
    const db = getDb();
    const nameMap = await getSectionNameMap();
    const posts = await db`
      SELECT
        slug,
        title,
        excerpt as description,
        featured_image as featuredImage,
        published_at as publishedAt,
        categories,
        status,
        author
      FROM posts
      WHERE LOWER(TRIM(status)) = 'publish'
      ORDER BY published_at DESC NULLS LAST, created_at DESC
      LIMIT ${limit}
    `;

    return posts.map((post: any) => mapPostRow(post, nameMap));
  },
  ["db-latest-posts"],
  { revalidate: 3600, tags: ["posts"] }
);

export async function listLatestPosts(limit = 12): Promise<ContentIndexItem[]> {
  return fetchLatestPostsCached(limit);
}

// List all sections/categories from database (cached)
export async function listSections(limit = 12): Promise<SectionInfo[]> {
  return fetchSectionsCached(limit);
}

// Get single post by slug (cached)
const fetchPostBySlugCached = unstable_cache(
  async (slug: string): Promise<ContentItem | null> => {
    const db = getDb();
    const nameMap = await getSectionNameMap();
    const result = await db`
      SELECT
        slug,
        title,
        excerpt as description,
        content as html,
        featured_image as featuredImage,
        published_at as publishedAt,
        categories,
        author,
        status
      FROM posts
      WHERE slug = ${slug}
        AND LOWER(TRIM(status)) = 'publish'
      LIMIT 1
    `;

    if (result.length === 0) return null;

    const post = result[0];
    const sectionSlug = post.categories?.[0] || null;
    const sectionName = sectionSlug
      ? nameMap.get(sectionSlug) || formatCategoryName(sectionSlug)
      : null;

    return {
      slug: String(post.slug),
      url: `/${post.slug}`,
      title: post.title ?? null,
      description: post.description ?? null,
      featuredImage: post.featuredimage || null,
      publishedAt: toIsoString(post.publishedat),
      html: post.html || "",
      section: sectionName,
      sectionSlug,
      type: "post",
      author: post.author || null,
    };
  },
  ["db-post-by-slug"],
  { revalidate: 86400, tags: ["posts"] }
);

export async function getPostBySlug(slug: string): Promise<ContentItem | null> {
  return fetchPostBySlugCached(slug);
}

// Get posts by category/section (cached)
const fetchPostsBySectionCached = unstable_cache(
  async (sectionSlug: string, limit: number): Promise<ContentIndexItem[]> => {
    const db = getDb();
    const nameMap = await getSectionNameMap();
    const posts = await db`
      SELECT
        slug,
        title,
        excerpt as description,
        featured_image as featuredImage,
        published_at as publishedAt,
        categories,
        status,
        author
      FROM posts
      WHERE LOWER(TRIM(status)) = 'publish'
        AND ${sectionSlug} = ANY(categories)
      ORDER BY published_at DESC NULLS LAST, created_at DESC
      LIMIT ${limit}
    `;

    return posts.map((post: any) => mapPostRow(post, nameMap, sectionSlug));
  },
  ["db-posts-by-section"],
  { revalidate: 3600, tags: ["posts", "categories"] }
);

export async function getPostsBySection(
  sectionSlug: string,
  limit = 12
): Promise<ContentIndexItem[]> {
  return fetchPostsBySectionCached(sectionSlug, limit);
}

// Paginated posts by category/section for category pages (cached per section/page)
const fetchPostsBySectionPaginatedCached = unstable_cache(
  async (
    sectionSlug: string,
    page: number,
    pageSize: number
  ): Promise<PaginatedPosts> => {
    const db = getDb();
    const nameMap = await getSectionNameMap();
    const safePage = Math.max(1, page);
    const offset = (safePage - 1) * pageSize;

    const [posts, countRows] = await Promise.all([
      db`
        SELECT
          slug,
          title,
          excerpt as description,
          featured_image as featuredImage,
          published_at as publishedAt,
          categories,
          status,
          author
        FROM posts
        WHERE LOWER(TRIM(status)) = 'publish'
          AND ${sectionSlug} = ANY(categories)
        ORDER BY published_at DESC NULLS LAST, created_at DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      db`
        SELECT COUNT(*)::int as total
        FROM posts
        WHERE LOWER(TRIM(status)) = 'publish'
          AND ${sectionSlug} = ANY(categories)
      `,
    ]);

    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
      posts: posts.map((post: any) => mapPostRow(post, nameMap, sectionSlug)),
      total,
      page: Math.min(safePage, totalPages),
      pageSize,
      totalPages,
    };
  },
  ["db-posts-by-section-paginated"],
  { revalidate: 3600, tags: ["posts", "categories"] }
);

export async function getPostsBySectionPaginated(
  sectionSlug: string,
  page = 1,
  pageSize = 15
): Promise<PaginatedPosts> {
  return fetchPostsBySectionPaginatedCached(sectionSlug, page, pageSize);
}

// Related articles for individual article pages (cached)
const fetchRelatedPostsCached = unstable_cache(
  async (
    sectionSlug: string | null,
    excludeSlug: string,
    limit: number
  ): Promise<ContentIndexItem[]> => {
    const db = getDb();
    const nameMap = await getSectionNameMap();

    let rows: any[] = [];
    if (sectionSlug) {
      rows = await db`
        SELECT
          slug,
          title,
          excerpt as description,
          featured_image as featuredImage,
          published_at as publishedAt,
          categories,
          author
        FROM posts
        WHERE LOWER(TRIM(status)) = 'publish'
          AND ${sectionSlug} = ANY(categories)
          AND slug <> ${excludeSlug}
        ORDER BY published_at DESC NULLS LAST, created_at DESC
        LIMIT ${limit}
      `;
    }

    if (rows.length < limit) {
      const remaining = limit - rows.length;
      const existingSlugs = new Set([excludeSlug, ...rows.map((r) => String(r.slug))]);
      const fallbackRows = await db`
        SELECT
          slug,
          title,
          excerpt as description,
          featured_image as featuredImage,
          published_at as publishedAt,
          categories,
          author
        FROM posts
        WHERE LOWER(TRIM(status)) = 'publish'
          AND slug <> ${excludeSlug}
        ORDER BY published_at DESC NULLS LAST, created_at DESC
        LIMIT ${limit + 4}
      `;
      for (const r of fallbackRows) {
        if (!existingSlugs.has(String(r.slug)) && rows.length < limit) {
          rows.push(r);
          existingSlugs.add(String(r.slug));
        }
        if (rows.length >= limit || remaining <= 0) break;
      }
    }

    return rows.map((row) => mapPostRow(row, nameMap));
  },
  ["db-related-posts"],
  { revalidate: 86400, tags: ["posts"] }
);

export async function getRelatedPosts(
  sectionSlug: string | null,
  excludeSlug: string,
  limit = 4
): Promise<ContentIndexItem[]> {
  return fetchRelatedPostsCached(sectionSlug, excludeSlug, limit);
}

// Homepage magazine bundle: real latest stories, real category blocks, real sidebar lists
const fetchHomepageMagazineDataCached = unstable_cache(
  async (): Promise<{
    latestPosts: ContentIndexItem[];
    sections: SectionInfo[];
    categoryBlocks: CategoryBlock[];
    popularPosts: ContentIndexItem[];
    editorsPicks: ContentIndexItem[];
    streamPosts: ContentIndexItem[];
  }> => {
    const [latestPosts, sections] = await Promise.all([
      fetchLatestPostsCached(24),
      fetchSectionsCached(25),
    ]);

    const preferredOrder = [
      "capital-market",
      "money-market",
      "news",
      "energy",
      "industry",
      "info-tech",
      "opinion",
      "agriculture",
    ];
    const sectionMap = new Map(sections.map((s) => [s.slug, s]));
    const pickedSlugs: string[] = [];

    for (const slug of preferredOrder) {
      const s = sectionMap.get(slug);
      if (s && s.count > 0 && pickedSlugs.length < 6) {
        pickedSlugs.push(slug);
      }
    }
    for (const s of sections) {
      if (
        pickedSlugs.length < 6 &&
        s.count > 0 &&
        s.slug !== "gallery" &&
        !pickedSlugs.includes(s.slug)
      ) {
        pickedSlugs.push(s.slug);
      }
    }

    const blockResults = await Promise.all(
      pickedSlugs.map(async (slug) => {
        const info = sectionMap.get(slug)!;
        const posts = await fetchPostsBySectionCached(slug, 5);
        return {
          section: info.section,
          slug: info.slug,
          count: info.count,
          posts,
        };
      })
    );

    const categoryBlocks = blockResults.filter((b) => b.posts.length > 0);

    // Derive Popular / Featured and Editor's Picks from real articles with minimal overlap
    const usedForPicks = new Set<string>(latestPosts.slice(0, 5).map((p) => p.slug));
    const popularPosts: ContentIndexItem[] = [];
    for (const block of categoryBlocks) {
      const candidate = block.posts.find((p) => !usedForPicks.has(p.slug));
      if (candidate) {
        popularPosts.push(candidate);
        usedForPicks.add(candidate.slug);
      }
    }
    for (const p of latestPosts) {
      if (popularPosts.length >= 5) break;
      if (!usedForPicks.has(p.slug)) {
        popularPosts.push(p);
        usedForPicks.add(p.slug);
      }
    }

    const editorsPicks: ContentIndexItem[] = [];
    for (const block of categoryBlocks.slice().reverse()) {
      const candidate = block.posts.find((p) => !usedForPicks.has(p.slug));
      if (candidate && editorsPicks.length < 5) {
        editorsPicks.push(candidate);
        usedForPicks.add(candidate.slug);
      }
    }
    for (const p of latestPosts.slice().reverse()) {
      if (editorsPicks.length >= 5) break;
      if (!editorsPicks.some((e) => e.slug === p.slug)) {
        editorsPicks.push(p);
      }
    }

    // Latest Articles stream below category blocks (skip the very first story shown in Market Pulse)
    const streamPosts = latestPosts.slice(1, 13);

    return {
      latestPosts,
      sections,
      categoryBlocks,
      popularPosts: popularPosts.slice(0, 5),
      editorsPicks: editorsPicks.slice(0, 5),
      streamPosts,
    };
  },
  ["db-homepage-magazine"],
  { revalidate: 3600, tags: ["posts", "categories"] }
);

export async function getHomepageMagazineData() {
  return fetchHomepageMagazineDataCached();
}

// Get all posts (for sitemap / static generation)
export async function getAllPostSlugs(limit?: number): Promise<string[]> {
  const db = getDb();

  const result = limit
    ? await db`
        SELECT slug FROM posts
        WHERE LOWER(TRIM(status)) = 'publish'
        ORDER BY published_at DESC NULLS LAST, created_at DESC
        LIMIT ${limit}
      `
    : await db`SELECT slug FROM posts WHERE LOWER(TRIM(status)) = 'publish'`;

  if (!result || !Array.isArray(result)) {
    return [];
  }

  return result
    .filter((row: any) => row && row.slug)
    .map((row: any) => String(row.slug));
}

// Lightweight recent posts list for sitemap with timestamps
export async function getSitemapPosts(
  limit = 2000
): Promise<{ slug: string; updatedAt: string | null }[]> {
  const db = getDb();
  const result = await db`
    SELECT slug, COALESCE(updated_at, published_at, created_at) as updated_at
    FROM posts
    WHERE LOWER(TRIM(status)) = 'publish'
    ORDER BY published_at DESC NULLS LAST, created_at DESC
    LIMIT ${limit}
  `;

  return result
    .filter((row: any) => row && row.slug)
    .map((row: any) => ({
      slug: String(row.slug),
      updatedAt: toIsoString(row.updated_at),
    }));
}
