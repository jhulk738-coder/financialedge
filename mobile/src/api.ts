import type { FullPost, HomeData, PostItem } from "./types";

const BASE_URL = "https://financialedge.com.ng";

export async function fetchHomeData(): Promise<HomeData> {
  const res = await fetch(`${BASE_URL}/api/mobile/home`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchCategoryPosts(
  slug: string,
  page = 1
): Promise<{ posts: PostItem[]; total: number; page: number; totalPages: number }> {
  const res = await fetch(`${BASE_URL}/api/mobile/category/${encodeURIComponent(slug)}?page=${page}&limit=20`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchPostDetail(
  slug: string
): Promise<{ post: FullPost; related: PostItem[] }> {
  const res = await fetch(`${BASE_URL}/api/mobile/post/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
