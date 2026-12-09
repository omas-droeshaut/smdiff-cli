import type { SitemapDocument, SitemapEntry } from './sitemap.ts';

export type UpdatedEntry = {
  loc: string;
  before: string;
  after: string;
};

export type DiffResult = {
  added: SitemapEntry[];
  removed: SitemapEntry[];
  updated: UpdatedEntry[];
  unchanged: number;
};

function indexByLoc(entries: SitemapEntry[]): Map<string, SitemapEntry> {
  const index = new Map<string, SitemapEntry>();
  for (const entry of entries) index.set(entry.loc, entry);
  return index;
}

export function diffSitemaps(before: SitemapDocument, after: SitemapDocument): DiffResult {
  const oldIndex = indexByLoc(before.entries);
  const newIndex = indexByLoc(after.entries);
  const added: SitemapEntry[] = [];
  const removed: SitemapEntry[] = [];
  const updated: UpdatedEntry[] = [];
  let unchanged = 0;
  for (const entry of after.entries) {
    const previous = oldIndex.get(entry.loc);
    if (previous === undefined) {
      added.push(entry);
      continue;
    }
    if (previous.lastmod !== entry.lastmod && previous.lastmod !== null && entry.lastmod !== null) {
      updated.push({ loc: entry.loc, before: previous.lastmod, after: entry.lastmod });
      continue;
    }
    unchanged += 1;
  }
  for (const entry of before.entries) {
    if (!newIndex.has(entry.loc)) removed.push(entry);
  }
  return { added, removed, updated, unchanged };
}

export function isChanged(result: DiffResult): boolean {
  return result.added.length > 0 || result.removed.length > 0 || result.updated.length > 0;
}

export function summarize(result: DiffResult): string {
  return `${result.added.length} added, ${result.removed.length} removed, ${result.updated.length} updated, ${result.unchanged} unchanged`;
}

export function formatText(result: DiffResult): string {
  const lines: string[] = [];
  for (const entry of result.added) lines.push(`+ ${entry.loc}`);
  for (const entry of result.removed) lines.push(`- ${entry.loc}`);
  for (const entry of result.updated) lines.push(`~ ${entry.loc} (${entry.before} -> ${entry.after})`);
  lines.push(summarize(result));
  return lines.join('\n');
}

export function formatJson(result: DiffResult): string {
  return JSON.stringify(
    {
      added: result.added,
      removed: result.removed,
      updated: result.updated,
      unchanged: result.unchanged,
    },
    null,
    2,
  );
}
