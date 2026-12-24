/**
 * Lightweight bot detection and in-memory throttling for non-essential
 * analytics/tracking endpoints. Never blocks legitimate readers or search
 * engine crawlers from viewing site content.
 */

const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|bingpreview|embedly|quora|pinterest|headlesschrome|phantomjs|python-requests|curl\/|wget\/|go-http-client|java\/|okhttp|axios|scrapy|ahrefs|semrush|mj12bot|dotbot|bytespider|petalbot|gptbot|claudebot|anthropic-ai|ccbot|dataforseo|uptime/i;

export function isLikelyBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return BOT_UA_PATTERN.test(userAgent);
}

type RateBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 5000;

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k);
    }
    if (buckets.size > MAX_BUCKETS) buckets.clear();
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    return false;
  }

  existing.count += 1;
  return true;
}
