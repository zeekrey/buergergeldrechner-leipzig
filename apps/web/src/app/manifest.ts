import type { MetadataRoute } from "next";

import { SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#f5f3ee",
    description:
      "Grundsicherung berechnen (SGB II, ehemals Bürgergeld): Kostenloser und anonymer Grundsicherungsrechner für Leipzig.",
    display: "standalone",
    icons: [
      {
        sizes: "any",
        src: "/favicon.ico",
        type: "image/x-icon",
      },
    ],
    lang: "de",
    name: SITE_NAME,
    short_name: "Grundsicherung",
    start_url: "/",
    theme_color: "#c42519",
  };
}
