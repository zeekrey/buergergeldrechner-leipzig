import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      allow: "/",
      disallow: ["/api/", "/mcp", "/share/"],
      userAgent: "*",
    },
    sitemap: `${siteUrl.origin}/sitemap.xml`,
  };
}
