import test from 'node:test';
import assert from 'node:assert/strict';

import { decodeEntities, extractTag, isSitemapIndex, normalizeLoc, parseSitemap } from '../src/sitemap.ts';

const SAMPLE = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  '  <url>',
  '    <loc>https://rpc-node.test/eth/head</loc>',
  '    <lastmod>2024-03-01</lastmod>',
  '  </url>',
  '  <url>',
  '    <loc> https://rpc-node.test/eth/call?a=1&amp;b=2 </loc>',
  '  </url>',
  '  <url>',
  '    <lastmod>2024-04-02</lastmod>',
  '  </url>',
  '</urlset>',
].join('\n');

test('parses locations and lastmod values', () => {
  const doc = parseSitemap(SAMPLE);
  assert.equal(doc.entries.length, 2);
  assert.deepEqual(doc.entries[0], { loc: 'https://rpc-node.test/eth/call?a=1&b=2', lastmod: null });
  assert.deepEqual(doc.entries[1], { loc: 'https://rpc-node.test/eth/head', lastmod: '2024-03-01' });
});

test('sorts entries by location', () => {
  const doc = parseSitemap(SAMPLE);
  const locations = doc.entries.map((entry) => entry.loc);
  assert.deepEqual(locations, [...locations].sort());
});

test('skips url blocks without a location', () => {
  const doc = parseSitemap(SAMPLE);
  assert.equal(doc.entries.length, 2);
  assert.equal(doc.duplicates.length, 0);
});

test('decodes named and numeric entities', () => {
  assert.equal(decodeEntities('a&amp;b'), 'a&b');
  assert.equal(decodeEntities('&#65;&#x42;'), 'AB');
  assert.equal(decodeEntities('&unknown;'), '&unknown;');
});

test('normalizes whitespace around locations', () => {
  assert.equal(normalizeLoc('  https://rpc-node.test/a  '), 'https://rpc-node.test/a');
  assert.equal(normalizeLoc('   '), '');
});

test('extractTag returns null for a missing tag', () => {
  assert.equal(extractTag('<url></url>', 'loc'), null);
});

test('detects sitemap index documents', () => {
  assert.equal(isSitemapIndex('<sitemapindex></sitemapindex>'), true);
  assert.equal(isSitemapIndex(SAMPLE), false);
});
