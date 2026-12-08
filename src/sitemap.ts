import { readFile } from 'node:fs/promises';

export type SitemapEntry = {
  loc: string;
  lastmod: string | null;
};

export type SitemapDocument = {
  entries: SitemapEntry[];
  duplicates: string[];
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match: string, body: string) => {
    if (body.startsWith('#x')) {
      const code = Number.parseInt(body.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    const named = NAMED_ENTITIES[body];
    return named === undefined ? match : named;
  });
}

export function normalizeLoc(raw: string): string {
  const decoded = decodeEntities(raw).trim();
  if (decoded === '') return '';
  return decoded.replace(/\s+/g, ' ');
}

export function extractTag(body: string, tag: string): string | null {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = pattern.exec(body);
  if (match === null) return null;
  return match[1].trim();
}

function collectBlocks(xml: string, tag: string): string[] {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi');
  const blocks: string[] = [];
  let match: RegExpExecArray | null = pattern.exec(xml);
  while (match !== null) {
    blocks.push(match[1]);
    match = pattern.exec(xml);
  }
  return blocks;
}

export function parseSitemap(xml: string): SitemapDocument {
  const blocks = collectBlocks(xml, 'url');
  const entries: SitemapEntry[] = [];
  const duplicates: string[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    const rawLoc = extractTag(block, 'loc');
    if (rawLoc === null) continue;
    const loc = normalizeLoc(rawLoc);
    if (loc === '') continue;
    if (seen.has(loc)) {
      duplicates.push(loc);
      continue;
    }
    seen.add(loc);
    const rawLastmod = extractTag(block, 'lastmod');
    entries.push({ loc, lastmod: rawLastmod === null || rawLastmod === '' ? null : rawLastmod });
  }
  entries.sort((a, b) => (a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : 0));
  return { entries, duplicates };
}

export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex\b/i.test(xml);
}

export async function readSitemap(path: string): Promise<SitemapDocument> {
  const xml = await readFile(path, 'utf8');
  if (isSitemapIndex(xml)) {
    throw new Error(`${path} is a sitemap index; point smdiff at a urlset file`);
  }
  return parseSitemap(xml);
}
