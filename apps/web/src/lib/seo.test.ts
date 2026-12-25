import { afterEach, describe, expect, it } from "vitest";

import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  buildHomeJsonLd,
  buildMietpruefungJsonLd,
  getSiteUrl,
  HOME_FAQS,
  serializeJsonLd,
} from "@/lib/seo";

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const originalVercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  }

  if (originalVercelUrl === undefined) {
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  } else {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = originalVercelUrl;
  }
});

describe("SEO utilities and metadata routes", () => {
  it("resolves site URL from NEXT_PUBLIC_SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, or localhost", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://grundsicherung.example.de///";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "fallback.vercel.app";
    expect(getSiteUrl().origin).toBe("https://grundsicherung.example.de");

    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl().origin).toBe("https://fallback.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(getSiteUrl().origin).toBe("http://localhost:3000");
  });

  it("generates robots.txt rules with sitemap and private path disallows", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://grundsicherung.example.de";
    const result = robots();

    expect(result.sitemap).toBe(
      "https://grundsicherung.example.de/sitemap.xml",
    );
    expect(result.rules).toEqual({
      allow: "/",
      disallow: ["/api/", "/mcp", "/share/"],
      userAgent: "*",
    });
  });

  it("generates sitemap entries for indexable public pages", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://grundsicherung.example.de";
    const entries = sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://grundsicherung.example.de/",
      "https://grundsicherung.example.de/mietpruefung",
    ]);
  });

  it("generates German web app manifest", () => {
    const result = manifest();
    expect(result.lang).toBe("de");
    expect(result.start_url).toBe("/");
    expect(result.name).toContain("Grundsicherungsrechner");
  });

  it("builds homepage JSON-LD with WebSite, WebApplication, and FAQPage matching HOME_FAQS", () => {
    const data = buildHomeJsonLd(new URL("https://grundsicherung.example.de"));
    const graph = data["@graph"];

    expect(graph.map((node) => node["@type"])).toEqual([
      "WebSite",
      "WebApplication",
      "FAQPage",
    ]);

    const faqNode = graph[2];
    expect(faqNode["@type"]).toBe("FAQPage");
    if ("mainEntity" in faqNode && faqNode.mainEntity) {
      expect(faqNode.mainEntity).toHaveLength(HOME_FAQS.length);
      expect(faqNode.mainEntity[0]?.name).toBe(HOME_FAQS[0]?.question);
    }
  });

  it("builds Mietprüfung JSON-LD pointing to /mietpruefung", () => {
    const data = buildMietpruefungJsonLd(
      new URL("https://grundsicherung.example.de"),
    );

    expect(data["@type"]).toBe("WebApplication");
    expect(data.url).toBe("https://grundsicherung.example.de/mietpruefung");
  });

  it("escapes < characters when serializing JSON-LD", () => {
    const serialized = serializeJsonLd({ text: "</script><script>" });
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
  });
});
