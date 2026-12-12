import test from 'node:test';
import assert from 'node:assert/strict';

import { diffSitemaps, formatJson, formatText, isChanged, summarize } from '../src/diff.ts';
import { parseArgs } from '../src/cli.ts';
import type { SitemapDocument } from '../src/sitemap.ts';

function doc(...pairs: [string, string | null][]): SitemapDocument {
  return {
    entries: pairs.map(([loc, lastmod]) => ({ loc, lastmod })),
    duplicates: [],
  };
}

test('reports added urls', () => {
  const result = diffSitemaps(doc(['https://rpc-node.test/a', null]), doc(['https://rpc-node.test/a', null], ['https://rpc-node.test/b', null]));
  assert.deepEqual(result.added.map((entry) => entry.loc), ['https://rpc-node.test/b']);
  assert.equal(result.unchanged, 1);
});

test('reports removed urls', () => {
  const result = diffSitemaps(doc(['https://rpc-node.test/a', null], ['https://rpc-node.test/b', null]), doc(['https://rpc-node.test/b', null]));
  assert.deepEqual(result.removed.map((entry) => entry.loc), ['https://rpc-node.test/a']);
});

test('reports lastmod changes', () => {
  const result = diffSitemaps(doc(['https://rpc-node.test/a', '2024-01-01']), doc(['https://rpc-node.test/a', '2024-06-01']));
  assert.deepEqual(result.updated, [{ loc: 'https://rpc-node.test/a', before: '2024-01-01', after: '2024-06-01' }]);
  assert.equal(result.unchanged, 0);
});

test('formatText marks each kind of change', () => {
  const result = diffSitemaps(doc(['https://rpc-node.test/a', null]), doc(['https://rpc-node.test/b', null]));
  const text = formatText(result);
  assert.match(text, /^\+ https:\/\/rpc-node\.test\/b$/m);
  assert.match(text, /^- https:\/\/rpc-node\.test\/a$/m);
  assert.equal(text.endsWith(summarize(result)), true);
});

test('formatJson keeps the full result', () => {
  const result = diffSitemaps(doc(), doc(['https://rpc-node.test/a', null]));
  const parsed = JSON.parse(formatJson(result)) as { added: { loc: string }[]; unchanged: number };
  assert.equal(parsed.added.length, 1);
  assert.equal(parsed.unchanged, 0);
});

test('identical documents are not a change', () => {
  const before = doc(['https://rpc-node.test/a', '2024-01-01']);
  assert.equal(isChanged(diffSitemaps(before, before)), false);
});

test('parseArgs collects flags and paths', () => {
  const options = parseArgs(['--json', 'old.xml', 'new.xml', '--fail-on-change']);
  assert.notEqual(options, null);
  assert.equal(options?.oldPath, 'old.xml');
  assert.equal(options?.newPath, 'new.xml');
  assert.equal(options?.json, true);
  assert.equal(options?.failOnChange, true);
});

test('parseArgs returns null for help and rejects bad input', () => {
  assert.equal(parseArgs(['--help']), null);
  assert.throws(() => parseArgs(['only-one.xml']), /two sitemap paths/);
  assert.throws(() => parseArgs(['--nope', 'a.xml', 'b.xml']), /unknown option/);
});
