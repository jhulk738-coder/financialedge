/**
 * Lightweight image delivery optimization helpers.
 *
 * Optimizes Cloudinary and Pexels URLs directly at their origin CDN so the site
 * delivers right-sized modern formats (WebP/AVIF via f_auto,q_auto) without
 * consuming Vercel Image Optimization quota or altering stored media.
 */

export const FALLBACK_IMAGES = [
  // Business/Corporate
  "https://images.pexels.com/photos/3184296/pexels-photo-3184296.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7681098/pexels-photo-7681098.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7567529/pexels-photo-7567529.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/6693655/pexels-photo-6693655.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Finance/Money
  "https://images.pexels.com/photos/730647/pexels-photo-730647.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/4386433/pexels-photo-4386433.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/210607/pexels-photo-210607.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/259249/pexels-photo-259249.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/164527/pexels-photo-164527.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/53621/calculator-calculation-insurance-finance-53621.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Office/Work
  "https://images.pexels.com/photos/1170412/pexels-photo-1170412.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/37347/pexels-photo-37347.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3760072/pexels-photo-3760072.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Technology
  "https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/1779487/pexels-photo-1779487.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/1181671/pexels-photo-1181671.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/3862632/pexels-photo-3862632.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Energy/Oil
  "https://images.pexels.com/photos/162534/sunset-sky-sunrise-sun-162534.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/325185/pexels-photo-325185.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/221012/pexels-photo-221012.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/159397/solar-panel-array-power-sun-electricity-159397.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Agriculture
  "https://images.pexels.com/photos/2132171/pexels-photo-2132171.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/2286895/pexels-photo-2286895.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/2518861/pexels-photo-2518861.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg?auto=compress&cs=tinysrgb&w=800",
  // Charts/Graphs
  "https://images.pexels.com/photos/6802048/pexels-photo-6802048.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7567413/pexels-photo-7567413.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7876708/pexels-photo-7876708.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7567445/pexels-photo-7567445.jpeg?auto=compress&cs=tinysrgb&w=800",
] as const;

export function getFallbackImage(slug?: string | null, width = 800): string {
  const safeSlug = slug || "";
  const idx =
    Array.from(safeSlug).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
    FALLBACK_IMAGES.length;
  return optimizeImageUrl(FALLBACK_IMAGES[idx], width);
}

/**
 * Adds CDN-level responsive sizing and modern format negotiation where supported.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  width = 800,
  mode: "limit" | "fill" = "limit"
): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  // Cloudinary delivery optimization (zero Vercel Image Optimization quota cost)
  if (trimmed.includes("res.cloudinary.com") && trimmed.includes("/image/upload/")) {
    const marker = "/image/upload/";
    const idx = trimmed.indexOf(marker);
    if (idx !== -1) {
      const after = trimmed.slice(idx + marker.length);
      // Skip if URL already contains explicit transformation directives before version/public_id
      if (!/^(?:[a-z]+_[^/]+,)*[a-z]+_[^/]+\//.test(after) || /^v\d+\//.test(after)) {
        const transform =
          mode === "fill"
            ? `f_auto,q_auto,c_fill,g_auto,w_${width}`
            : `f_auto,q_auto,c_limit,w_${width}`;
        return `${trimmed.slice(0, idx + marker.length)}${transform}/${after}`;
      }
    }
  }

  // Pexels delivery width clamping
  if (trimmed.includes("images.pexels.com") && trimmed.includes("w=")) {
    return trimmed.replace(/([?&])w=\d+/, `$1w=${width}`);
  }

  return trimmed;
}

export function formatCategoryName(slug: string | null | undefined): string {
  if (!slug) return "News";
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => {
      if (word.toLowerCase() === "ngx") return "NGX";
      if (word.toLowerCase() === "cbn") return "CBN";
      if (word.toLowerCase() === "sec") return "SEC";
      if (word.toLowerCase() === "ict") return "ICT";
      if (word.toLowerCase() === "sme") return "SME";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function estimateReadingTime(html: string | null | undefined): number {
  if (!html) return 1;
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  return Math.max(1, Math.ceil(words / 220));
}
