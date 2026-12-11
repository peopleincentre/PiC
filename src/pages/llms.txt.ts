import type { APIRoute } from "astro";
import { COLLECTIONS, loadEntryRecords } from "../lib/agent-content";

export const prerender = true;

const SECTION_LABELS: Record<string, string> = {
  projects: "Projects",
  papers: "Papers",
  videos: "Videos",
  team: "Team",
  governance: "Directors and Shareholders",
  "annual-reports": "Annual Reports",
  updates: "Updates",
  pages: "Pages",
  scrollingStories: "Scrolling Stories",
};

export const GET: APIRoute = async ({ site }) => {
  const origin = (site ?? new URL("http://localhost:4321")).origin;
  const records = await loadEntryRecords();

  const lines: string[] = [
    "# People in Centre",
    "",
    "> People in Centre Consulting Services Pvt. Ltd. is a knowledge-driven development consultancy committed to people-centred planning, recovery and development.",
    "",
    "This file follows the llms.txt convention and helps AI agents discover machine-readable versions of this site.",
    "",
    "## Machine-readable endpoints",
    "",
    `- Full text: ${origin}/llms-full.txt`,
    `- Structured JSON (all entries): ${origin}/api/content.json`,
    `- Per-entry Markdown mirrors: ${origin}/content/{collection}/{id}.md`,
    "- Human pages link to their Markdown mirrors with `<link rel=\"alternate\" type=\"text/markdown\">`.",
    "",
    "## Collections",
    "",
  ];

  for (const name of COLLECTIONS) {
    const items = records.filter((r) => r.collection === name);
    lines.push(`### ${SECTION_LABELS[name]} (${items.length})`, "");
    if (name === "projects" || name === "updates") {
      for (const item of items) {
        const title = String(item.data.title ?? item.data.name ?? item.id);
        lines.push(`- [${title}](${origin}/content/${name}/${item.id}.md)${item.url ? ` — human page: ${origin}${item.url}` : ""}`);
      }
    } else {
      lines.push(`- ${SECTION_LABELS[name]} entries: ${items.length}`);
      lines.push(`- JSON: ${origin}/api/content.json?collection=${encodeURIComponent(name)}`);
      const first = items[0];
      if (first) lines.push(`- Example Markdown: ${origin}/content/${name}/${first.id}.md`);
    }
    lines.push("");
  }

  lines.push(
    "## Notes",
    "",
    "- Text endpoints are not intended for search-engine indexing; the human HTML pages are canonical.",
    "- Images are omitted; text and metadata are preserved.",
    "- Draft updates are excluded.",
    ""
  );

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
