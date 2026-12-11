import type { APIRoute } from "astro";
import { COLLECTIONS, loadEntryRecords } from "../../lib/agent-content";

export const prerender = true;

export const GET: APIRoute = async ({ url }) => {
  const records = await loadEntryRecords();

  const collection = url.searchParams.get("collection");
  const theme = url.searchParams.get("theme");

  let filtered = records;
  if (collection && (COLLECTIONS as readonly string[]).includes(collection)) {
    filtered = filtered.filter((r) => r.collection === collection);
  }
  if (theme) {
    filtered = filtered.filter((r) => {
      const themes = r.data.themes;
      return Array.isArray(themes) && themes.map(String).includes(theme);
    });
  }

  const body = JSON.stringify(
    {
      site: "People in Centre",
      description:
        "Knowledge-driven development consultancy committed to people-centred planning, recovery and development.",
      count: filtered.length,
      entries: filtered,
    },
    null,
    2
  );

  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
};
