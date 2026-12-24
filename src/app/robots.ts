import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/admin/", "/api/adverts/track", "/api/adverts/click"],
      },
    ],
    sitemap: "https://financialedge.com.ng/sitemap.xml",
    host: "https://financialedge.com.ng",
  };
}
