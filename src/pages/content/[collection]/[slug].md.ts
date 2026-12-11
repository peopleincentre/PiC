import type { APIRoute, GetStaticPaths } from "astro";
import { COLLECTIONS, loadEntryRecords, toMarkdown } from "../../../lib/agent-content";

export const prerender = true;

export const getStaticPaths = (async () => {
  const records = await loadEntryRecords();
  return records.map((record) => ({
    params: { collection: record.collection, slug: record.id },
    props: { record },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const record = (props as { record: Parameters<typeof toMarkdown>[0] }).record;

  return new Response(toMarkdown(record), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
};
