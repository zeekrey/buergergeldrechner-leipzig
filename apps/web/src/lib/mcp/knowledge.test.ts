import { describe, expect, it } from "vitest";

import {
  listKnowledgeDocuments,
  readKnowledgeDocument,
  searchKnowledgeDocuments,
} from "./knowledge";

describe("MCP knowledge access", () => {
  it("lists all markdown documents from the knowledge corpus", async () => {
    const docs = await listKnowledgeDocuments();

    expect(docs.length).toBeGreaterThanOrEqual(30);
    expect(docs.some((doc) => doc.path === "index.md")).toBe(true);
    expect(docs.some((doc) => doc.path === "concepts/vermoegen.md")).toBe(true);
  });

  it("filters documents by category or folder prefix", async () => {
    const concepts = await listKnowledgeDocuments({ category: "concepts" });

    expect(concepts.length).toBeGreaterThanOrEqual(10);
    expect(concepts.every((doc) => doc.path.startsWith("concepts/"))).toBe(true);
  });

  it("searches knowledge excerpts with German umlaut normalization", async () => {
    const matches = await searchKnowledgeDocuments("Vermögen Freibetrag § 12", {
      limit: 5,
    });

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((match) => match.path === "concepts/vermoegen.md")).toBe(
      true
    );
  });

  it("reads a full knowledge document by relative path", async () => {
    const doc = await readKnowledgeDocument("concepts/vermoegen.md");

    expect(doc.path).toBe("concepts/vermoegen.md");
    expect(doc.title).toContain("Vermögen");
    expect(doc.content).toContain("§ 12");
  });

  it("rejects path traversal and non-markdown paths", async () => {
    await expect(readKnowledgeDocument("../package.json")).rejects.toThrow();
    await expect(readKnowledgeDocument("../../README.md")).rejects.toThrow();
    await expect(readKnowledgeDocument("/etc/passwd")).rejects.toThrow();
    await expect(readKnowledgeDocument("nonexistent.md")).rejects.toThrow();
  });
});
