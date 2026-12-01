import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildScrapeKeyword, extractFMV } from './compsniper.ts';

test('buildScrapeKeyword excludes graded/lot listings', () => {
  const kw = buildScrapeKeyword({ name: 'Lugia', number: '149/147', set: 'Classic Collection' });
  assert.match(kw, /-psa -bgs -cgc -graded -lot/);
  assert.match(kw, /^Lugia 149\/147 Classic Collection/);
});

test('extractFMV reads median/count/currency from a real CompSniper response', () => {
  // Fixture: live /v1/scrape result for "Lugia 149/147 Classic Collection -psa -bgs -cgc -graded -lot"
  const result = extractFMV({
    summary: { median: 126.99, count: 100, currency: 'USD' },
  });
  assert.deepEqual(result, { fmv: 126.99, sampleSize: 100, currency: 'USD' });
});

test('extractFMV throws when the response has no summary', () => {
  assert.throws(() => extractFMV({}));
});
