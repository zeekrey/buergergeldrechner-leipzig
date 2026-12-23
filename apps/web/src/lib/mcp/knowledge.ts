import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHUNK_CHARACTERS = 2_400;
const CHUNK_OVERLAP_CHARACTERS = 240;

const STOP_WORDS = new Set([
  "aber",
  "auch",
  "dass",
  "eine",
  "einem",
  "einen",
  "einer",
  "eines",
  "fuer",
  "haben",
  "ihre",
  "mein",
  "meine",
  "mich",
  "oder",
  "sich",
  "sind",
  "und",
  "viel",
  "wird",
  "werden",
  "welche",
  "welcher",
  "welches",
  "wenn",
  "wieviel",
  "wieso",
]);

export type KnowledgeDocumentSummary = {
  category: string;
  path: string;
  sourceSections?: string;
  title: string;
};

export type KnowledgeDocument = KnowledgeDocumentSummary & {
  content: string;
};

export type KnowledgeSearchMatch = {
  category: string;
  heading: string;
  path: string;
  score: number;
  text: string;
  title: string;
};

type IndexedChunk = {
  category: string;
  heading: string;
  path: string;
  text: string;
  title: string;
};

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const defaultKnowledgeRoot = path.resolve(moduleDir, "../../../../../knowledge");

let documentsPromise: Promise<KnowledgeDocument[]> | undefined;
let chunksPromise: Promise<IndexedChunk[]> | undefined;

export function resolveKnowledgeRoot(customRoot?: string): string {
  return customRoot ? path.resolve(customRoot) : defaultKnowledgeRoot;
}

function normalize(value: string): string {
  return value
    .toLocaleLowerCase("de-DE")
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9§]+/g, " ")
    .trim();
}

function extractTerms(value: string): string[] {
  return [...new Set(normalize(value).split(/\s+/))].filter(
    (term) => term.length > 1 && !STOP_WORDS.has(term)
  );
}

function termMatches(candidate: string, target: string): boolean {
  return (
    candidate === target ||
    (candidate.length >= 4 && target.startsWith(candidate)) ||
    (target.length >= 4 && candidate.startsWith(target))
  );
}

function parseFrontmatter(markdown: string, fallbackPath: string): {
  category: string;
  sourceSections?: string;
  title: string;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(markdown);
  const metadata: Record<string, string> = {};

  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const colonIndex = line.indexOf(":");
      if (colonIndex === -1) continue;
      const key = line.slice(0, colonIndex).trim();
      const rawValue = line.slice(colonIndex + 1).trim();
      const value = rawValue.replace(/^["']|["']$/g, "");
      if (key && value) {
        metadata[key] = value;
      }
    }
  }

  const headingMatch = /^#\s+(.+)$/m.exec(markdown);
  const defaultCategory = fallbackPath.includes("/")
    ? fallbackPath.split("/")[0]
    : "general";

  return {
    category: metadata.category ?? defaultCategory,
    sourceSections: metadata.source_sections,
    title: metadata.title ?? headingMatch?.[1]?.trim() ?? fallbackPath,
  };
}

function splitLongSection(section: string): string[] {
  if (section.length <= MAX_CHUNK_CHARACTERS) {
    return [section];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < section.length) {
    let end = Math.min(start + MAX_CHUNK_CHARACTERS, section.length);
    if (end < section.length) {
      const paragraphBreak = section.lastIndexOf("\n\n", end);
      if (paragraphBreak > start + MAX_CHUNK_CHARACTERS / 2) {
        end = paragraphBreak;
      }
    }
    chunks.push(section.slice(start, end).trim());
    if (end === section.length) break;
    start = Math.max(end - CHUNK_OVERLAP_CHARACTERS, start + 1);
  }

  return chunks;
}

function chunkDocument(doc: KnowledgeDocument): IndexedChunk[] {
  const withoutFrontmatter = doc.content.replace(
    /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/,
    ""
  );
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let current = { heading: doc.title, lines: [] as string[] };

  for (const line of withoutFrontmatter.split(/\r?\n/)) {
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      if (current.lines.some((item) => item.trim())) {
        sections.push(current);
      }
      current = { heading: headingMatch[2].trim(), lines: [line] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.some((item) => item.trim())) {
    sections.push(current);
  }

  return sections.flatMap(({ heading, lines }) =>
    splitLongSection(lines.join("\n").trim()).map((text) => ({
      category: doc.category,
      heading,
      path: doc.path,
      text,
      title: doc.title,
    }))
  );
}

async function listMarkdownFiles(
  rootRealPath: string,
  directory = rootRealPath
): Promise<string[]> {
  const directoryRealPath = await realpath(directory);
  const relativeDirectory = path.relative(rootRealPath, directoryRealPath);

  if (relativeDirectory.startsWith("..") || path.isAbsolute(relativeDirectory)) {
    throw new Error("Knowledge path escapes the configured corpus root.");
  }

  const entries = await readdir(directoryRealPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const entryPath = path.join(directoryRealPath, entry.name);
    const stats = await lstat(entryPath);
    if (stats.isSymbolicLink()) {
      throw new Error("Symbolic links are not allowed in the knowledge corpus.");
    }
    if (stats.isDirectory()) {
      files.push(...(await listMarkdownFiles(rootRealPath, entryPath)));
    } else if (
      stats.isFile() &&
      path.extname(entry.name).toLowerCase() === ".md"
    ) {
      files.push(entryPath);
    }
  }

  return files;
}

async function loadAllDocuments(root?: string): Promise<KnowledgeDocument[]> {
  const rootRealPath = await realpath(resolveKnowledgeRoot(root));
  const files = await listMarkdownFiles(rootRealPath);

  return Promise.all(
    files.map(async (file) => {
      const relativePath = path
        .relative(rootRealPath, file)
        .split(path.sep)
        .join("/");
      const content = await readFile(file, "utf8");
      const meta = parseFrontmatter(content, relativePath);
      return {
        category: meta.category,
        content,
        path: relativePath,
        sourceSections: meta.sourceSections,
        title: meta.title,
      };
    })
  );
}

async function getDocuments(root?: string): Promise<KnowledgeDocument[]> {
  if (root) {
    return loadAllDocuments(root);
  }
  documentsPromise ??= loadAllDocuments();
  return documentsPromise;
}

async function getChunks(root?: string): Promise<IndexedChunk[]> {
  if (root) {
    const docs = await loadAllDocuments(root);
    return docs.flatMap(chunkDocument);
  }
  chunksPromise ??= getDocuments().then((docs) => docs.flatMap(chunkDocument));
  return chunksPromise;
}

export async function listKnowledgeDocuments(options?: {
  category?: string;
  root?: string;
}): Promise<KnowledgeDocumentSummary[]> {
  const docs = await getDocuments(options?.root);
  const categoryFilter = options?.category?.trim().toLowerCase();

  return docs
    .filter((doc) => {
      if (!categoryFilter) return true;
      return (
        doc.category.toLowerCase() === categoryFilter ||
        doc.path.toLowerCase().startsWith(`${categoryFilter}/`)
      );
    })
    .map(({ category, path: docPath, sourceSections, title }) => ({
      category,
      path: docPath,
      ...(sourceSections ? { sourceSections } : {}),
      title,
    }));
}

export async function readKnowledgeDocument(
  requestedPath: string,
  root?: string
): Promise<KnowledgeDocument> {
  const cleaned = requestedPath
    .trim()
    .replace(/^knowledge:\/\//, "")
    .replace(/^knowledge\//, "")
    .replace(/^\/+/, "");

  if (
    !cleaned ||
    cleaned.includes("\0") ||
    !cleaned.toLowerCase().endsWith(".md")
  ) {
    throw new Error(
      `Ungültiger Wissenspfad "${requestedPath}". Erwartet wird ein relativer Markdown-Pfad wie "concepts/vermoegen.md".`
    );
  }

  const rootRealPath = await realpath(resolveKnowledgeRoot(root));
  const candidatePath = path.resolve(rootRealPath, cleaned);
  const relativeToRoot = path.relative(rootRealPath, candidatePath);

  if (
    relativeToRoot.startsWith("..") ||
    path.isAbsolute(relativeToRoot)
  ) {
    throw new Error("Zugriff außerhalb des Wissensverzeichnisses ist nicht erlaubt.");
  }

  let stats;
  try {
    stats = await lstat(candidatePath);
  } catch {
    throw new Error(
      `Wissensdokument "${cleaned}" wurde nicht gefunden. Nutze list_knowledge für verfügbare Pfade.`
    );
  }

  if (stats.isSymbolicLink() || !stats.isFile()) {
    throw new Error(`Wissensdokument "${cleaned}" kann nicht gelesen werden.`);
  }

  const resolvedFile = await realpath(candidatePath);
  const resolvedRelative = path.relative(rootRealPath, resolvedFile);
  if (
    resolvedRelative.startsWith("..") ||
    path.isAbsolute(resolvedRelative)
  ) {
    throw new Error("Zugriff außerhalb des Wissensverzeichnisses ist nicht erlaubt.");
  }

  const content = await readFile(resolvedFile, "utf8");
  const normalizedPath = resolvedRelative.split(path.sep).join("/");
  const meta = parseFrontmatter(content, normalizedPath);

  return {
    category: meta.category,
    content,
    path: normalizedPath,
    ...(meta.sourceSections ? { sourceSections: meta.sourceSections } : {}),
    title: meta.title,
  };
}

export async function searchKnowledgeDocuments(
  query: string,
  options?: { limit?: number; root?: string }
): Promise<KnowledgeSearchMatch[]> {
  const queryTerms = extractTerms(query);
  if (queryTerms.length === 0) {
    return [];
  }

  const limit = Math.min(Math.max(options?.limit ?? 5, 1), 10);
  const chunks = await getChunks(options?.root);

  const ranked = chunks
    .map((chunk) => {
      const headingTerms = extractTerms(
        `${chunk.path} ${chunk.title} ${chunk.heading}`
      );
      const bodyTerms = extractTerms(chunk.text);

      const score = queryTerms.reduce((total, queryTerm) => {
        if (headingTerms.some((term) => termMatches(queryTerm, term))) {
          return total + 3;
        }
        if (bodyTerms.some((term) => termMatches(queryTerm, term))) {
          return total + 1;
        }
        return total;
      }, 0);

      return { chunk, score };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (left, right) =>
        right.score - left.score || left.chunk.path.localeCompare(right.chunk.path)
    )
    .slice(0, limit);

  return ranked.map(({ chunk, score }) => ({
    category: chunk.category,
    heading: chunk.heading,
    path: chunk.path,
    score,
    text: chunk.text,
    title: chunk.title,
  }));
}
