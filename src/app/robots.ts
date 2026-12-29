import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "ClaudeBot",
          "anthropic-ai",
          "CCBot",
          "Bytespider",
          "AhrefsBot",
          "SemrushBot",
          "MJ12bot",
          "DotBot",
          "PetalBot",
          "Amazonbot",
        ],
        disallow: ["/"],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/admin/", "/api/adverts/track", "/api/adverts/click", "/api/mobile/auth/"],
      },
    ],
    sitemap: "https://financialedge.com.ng/sitemap.xml",
    host: "https://financialedge.com.ng",
  };
}
