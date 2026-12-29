import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    root: __dirname,
  },
  // Enable ETags so browsers and CDNs can revalidate unchanged responses with 304
  generateEtags: true,
  async headers() {
    return [
      // Never cache private admin pages or APIs
      {
        source: "/admin/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, no-cache, must-revalidate",
          },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, no-cache, must-revalidate",
          },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      // Tracking and click redirects must never be cached
      {
        source: "/api/adverts/track",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      {
        source: "/api/adverts/click",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      // Immutable Next.js build assets
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Public static media assets
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/media/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/logo.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/globe.svg",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      // Free ephemeral Vercel CDN edge cache for public dynamic pages:
      // Avoids ISR Writes (200K cap), Runtime Cache Writes (200K cap), AND Fluid Active CPU (4h cap).
      {
        source: "/",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=3600",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/about",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=604800",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/category",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=900, stale-while-revalidate=3600",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=900, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/category/:path*",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=900, stale-while-revalidate=3600",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=900, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/post/:path*",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=604800",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        ],
      },
      // Top-level article slugs (exclude private/system/static prefixes)
      {
        source: "/:slug((?!admin|api|_next|category|about|post|images|media|favicon\\.ico|logo\\.png|globe\\.svg|robots\\.txt|sitemap\\.xml).*)",
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
      // Never cache mobile auth endpoints
      {
        source: "/api/mobile/auth/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Vercel-CDN-Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
  images: {
    // Keep Vercel Image Optimization disabled; Cloudinary/Pexels URLs are optimized at origin CDN
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "financialedge.com.ng",
      },
      {
        protocol: "http",
        hostname: "financialedge.com.ng",
      },
      {
        protocol: "https",
        hostname: "www.financialedge.com.ng",
      },
      {
        protocol: "https",
        hostname: "secure.gravatar.com",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
    ],
  },
};

export default nextConfig;
