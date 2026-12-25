import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl().origin;

  return [
    {
      changeFrequency: "monthly",
      priority: 1,
      url: `${origin}/`,
    },
    {
      changeFrequency: "monthly",
      priority: 0.8,
      url: `${origin}/mietpruefung`,
    },
  ];
}
