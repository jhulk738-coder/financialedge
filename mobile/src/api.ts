import type { FullPost, HomeData, PostItem } from "./types";

const BASE_URLS = [
  "https://financialedge.com.ng",
  "https://financialedge-nine.vercel.app",
];

async function fetchWithFallback(path: string, init?: RequestInit): Promise<Response> {
  let lastError: unknown;
  for (const base of BASE_URLS) {
    try {
      const res = await fetch(`${base}${path}`, init);
      // For auth POST calls, return 4xx responses directly so the UI shows the real validation error
      if (res.ok || (init?.method && init.method !== "GET" && res.status >= 400 && res.status < 500)) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status} from ${base}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Network error");
}

export async function registerUser(
  name: string,
  email: string,
  phone: string,
  password: string
): Promise<import("./types").AuthUser> {
  const res = await fetchWithFallback("/api/mobile/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, phone, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Sign up failed. Please try again.");
  }
  return data.user;
}

export async function loginUser(
  phone: string,
  password: string
): Promise<import("./types").AuthUser> {
  const res = await fetchWithFallback("/api/mobile/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Login failed. Please check your details.");
  }
  return data.user;
}

export async function fetchHomeData(): Promise<HomeData> {
  const res = await fetchWithFallback(`/api/mobile/home?t=${Date.now()}`, {
    cache: "no-store",
  });
  return res.json();
}

export async function fetchCategoryPosts(
  slug: string,
  page = 1
): Promise<{ posts: PostItem[]; total: number; page: number; totalPages: number }> {
  const res = await fetchWithFallback(
    `/api/mobile/category/${encodeURIComponent(slug)}?page=${page}&limit=20`
  );
  return res.json();
}

export async function fetchPostDetail(
  slug: string
): Promise<{ post: FullPost; related: PostItem[] }> {
  const res = await fetchWithFallback(`/api/mobile/post/${encodeURIComponent(slug)}`);
  return res.json();
}

export async function fetchMarketsData(): Promise<{
  updatedAt: string;
  markets: import("./types").MarketExchange[];
}> {
  const res = await fetchWithFallback("/api/mobile/markets");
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
