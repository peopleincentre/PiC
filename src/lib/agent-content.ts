import { getCollection } from "astro:content";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

/** All collections that participate in the agent-readable text layer. */
export const COLLECTIONS = [
  "projects",
  "papers",
  "videos",
  "team",
  "governance",
  "annual-reports",
  "updates",
  "pages",
  "scrollingStories",
] as const;

export type CollectionName = (typeof COLLECTIONS)[number];

const CONTENT_DIRS: Record<CollectionName, string> = {
  projects: "src/content/projects",
  papers: "src/content/papers",
  videos: "src/content/videos",
  team: "src/content/team",
  governance: "src/content/governance",
  "annual-reports": "src/content/annual-reports",
  updates: "src/content/updates",
  pages: "src/content/pages",
  scrollingStories: "src/content/scrolling-stories",
};

const HUMAN_PATHS: Record<CollectionName, (entry: AnyEntry) => string | null> = {
  projects: (e) => `/work/projects/${e.id}/`,
  papers: () => `/resources/`,
  videos: () => `/resources/`,
  team: () => `/about/team/`,
  governance: () => `/about/directors-shareholders/`,
  "annual-reports": () => `/about/annual-reports/`,
  updates: (e) => `/updates/${e.id}/`,
  pages: (e) =>
    e.id === "contact" ? "/contact/" : `/${e.id.split("/")[0]}/`,
  scrollingStories: (e) => (e.data as { link?: string }).link ?? null,
};

export interface AnyEntry {
  id: string;
  collection: string;
  data: Record<string, unknown>;
}

/** Serialisable representation of an entry, with image objects replaced by strings. */
export interface EntryRecord {
  collection: CollectionName;
  id: string;
  url: string | null;
  data: Record<string, unknown>;
  body: string;
}

const stripImages = (value: unknown): unknown => {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(stripImages);
  if (typeof value !== "object") return value;
  const obj = value as Record<string, unknown>;
  if (typeof obj.src === "string") {
    if (typeof obj.caption === "string" && obj.caption) {
      return { url: obj.src, caption: obj.caption };
    }
    return obj.src;
  }
  return Object.fromEntries(
    Object.entries(obj).map(([key, v]) => [key, stripImages(v)])
  );
};

/** Date-safe, image-free copy of frontmatter. */
const cleanData = (data: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "body") continue;
    if (value instanceof Date) {
      out[key] = value.toISOString();
      continue;
    }
    const cleaned = stripImages(value);
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return out;
};

/** Read the Markdown body (everything after the second `---`) from disk. */
function readBody(name: CollectionName, id: string): string {
  const path = resolve(process.cwd(), CONTENT_DIRS[name], `${id}.md`);
  if (!existsSync(path)) return "";
  const text = readFileSync(path, "utf-8");
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") return "";
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      end = i;
      break;
    }
  }
  if (end === -1) return "";
  return lines.slice(end + 1).join("\n").trim();
}

export async function loadEntryRecords(): Promise<EntryRecord[]> {
  const records: EntryRecord[] = [];

  for (const name of COLLECTIONS) {
    const entries = (await getCollection(name as never)) as unknown as AnyEntry[];
    for (const entry of entries) {
      if (name === "updates" && entry.data.draft === true) continue;
      if (name === "updates" && entry.id.toLowerCase() === "readme") continue;

      records.push({
        collection: name,
        id: entry.id,
        url: HUMAN_PATHS[name](entry),
        data: cleanData(entry.data),
        body: readBody(name, entry.id),
      });
    }
  }

  return records;
}

/** Markdown mirror for an entry. */
export function toMarkdown(record: EntryRecord): string {
  const lines: string[] = [`# ${String(record.data.title ?? record.data.name ?? record.id)}`, ""];
  if (record.url) {
    lines.push(`Human page: ${record.url}`, "");
  }

  const meta: string[] = [];
  const keys = [
    "summary",
    "description",
    "country",
    "location",
    "startYear",
    "endYear",
    "year",
    "client",
    "partners",
    "themes",
    "authors",
    "journal",
    "date",
    "author",
    "category",
    "designation",
    "email",
    "kind",
    "isShareholder",
    "pdf",
    "youtube",
    "link",
  ];
  for (const key of keys) {
    const value = record.data[key];
    if (value === undefined || value === null || value === "") continue;
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    const display = displayValue(value);
    meta.push(`- **${label}:** ${display}`);
  }
  if (meta.length) {
    lines.push(...meta, "");
  }

  if (record.body) {
    lines.push("---", "", record.body, "");
  }

  return lines.join("\n");
}

/** Human-readable plain-text form for nested metadata (arrays/objects). */
function displayValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(displayValue).join(", ");
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([key, v]) => `${key}: ${displayValue(v)}`)
      .join("; ");
  }
  return String(value);
}

/** Plain-text representation used by llms-full.txt. */
export function toPlainText(record: EntryRecord): string {
  const title = String(record.data.title ?? record.data.name ?? record.id);
  const lines: string[] = [`## ${title}`];
  if (record.url) lines.push(`URL: ${record.url}`);

  const summary = record.data.summary;
  if (typeof summary === "string" && summary) lines.push(`Summary: ${summary}`);
  const description = record.data.description;
  if (typeof description === "string" && description && description !== summary) {
    lines.push(`Description: ${description}`);
  }

  const meta: string[] = [];
  for (const [key, value] of Object.entries(record.data)) {
    if (
      ["title", "name", "summary", "description", "body", "coverImage", "cover", "photo", "gallery"].includes(key) ||
      value === undefined ||
      value === null ||
      value === ""
    ) {
      continue;
    }
    const display = displayValue(value);
    meta.push(`${key}: ${display}`);
  }
  if (meta.length) lines.push(meta.join(" | "));

  if (record.body) lines.push("", record.body);
  return lines.join("\n");
}

