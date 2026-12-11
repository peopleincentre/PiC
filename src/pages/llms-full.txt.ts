import type { APIRoute } from "astro";
import { COLLECTIONS, loadEntryRecords, toPlainText } from "../lib/agent-content";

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

export const GET: APIRoute = async () => {
  const records = await loadEntryRecords();
  const lines: string[] = [
    "# People in Centre — full text",
    "",
    "Machine-readable plain-text export of all public site content. Images omitted; draft updates excluded.",
    "",
  ];

  for (const name of COLLECTIONS) {
    const items = records.filter((r) => r.collection === name);
    lines.push(`# ${SECTION_LABELS[name]}`, "");
    for (const item of items) {
      lines.push(toPlainText(item), "");
    }
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
};
