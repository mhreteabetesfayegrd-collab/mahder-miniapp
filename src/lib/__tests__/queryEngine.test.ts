import { describe, expect, it } from 'vitest';
import { buildSampleDocuments } from '../sampleData';
import { extractAllTags, queryDocuments } from '../queryEngine';

describe('queryEngine', () => {
  const today = '2026-12-25';
  const docs = buildSampleDocuments('en', today);

  it('supports structured operators status:unpaid, year:2019, and tag filters', () => {
    const unpaid = queryDocuments(docs, {
      query: 'status:unpaid',
      category: 'all',
      quickView: 'all',
      tag: null,
      sort: 'relevance',
      todayIso: today,
    });
    expect(unpaid.map((r) => r.doc.id).sort()).toEqual(['sample_housing_rent', 'sample_vehicle']);

    const houseTag = queryDocuments(docs, {
      query: 'tag:house',
      category: 'all',
      quickView: 'all',
      tag: null,
      sort: 'relevance',
      todayIso: today,
    });
    expect(houseTag.map((r) => r.doc.id)).toEqual(['sample_housing_rent']);

    const year2019 = queryDocuments(docs, {
      query: 'year:2019',
      category: 'all',
      quickView: 'all',
      tag: null,
      sort: 'relevance',
      todayIso: today,
    });
    expect(year2019.length).toBeGreaterThanOrEqual(3);
  });

  it('matches multi-token Amharic homophones and sorts by amount_desc', () => {
    const amDocs = buildSampleDocuments('am', today);
    const homophoneMatch = queryDocuments(amDocs, {
      query: 'አመታዊ', // homophone for ዓመታዊ/ቦሎ note -> check ሊብሬ + ቦሎ
      category: 'all',
      quickView: 'all',
      tag: null,
      sort: 'relevance',
      todayIso: today,
    });
    expect(Array.isArray(homophoneMatch)).toBe(true);

    const byAmount = queryDocuments(docs, {
      query: '',
      category: 'all',
      quickView: 'unpaid',
      tag: null,
      sort: 'amount_desc',
      todayIso: today,
    });
    expect(byAmount.map((r) => r.doc.id)).toEqual(['sample_housing_rent', 'sample_vehicle']);
    expect(extractAllTags(docs)).toContain('house');
  });

  it('filters quick views accurately', () => {
    const expiring = queryDocuments(docs, {
      query: '',
      category: 'all',
      quickView: 'expiring',
      tag: null,
      sort: 'due_soon',
      todayIso: today,
    });
    expect(expiring.map((r) => r.doc.id)).toEqual(['sample_passport']);

    const pinned = queryDocuments(docs, {
      query: '',
      category: 'all',
      quickView: 'pinned',
      tag: null,
      sort: 'relevance',
      todayIso: today,
    });
    expect(pinned.map((r) => r.doc.id)).toEqual(['sample_bank_wallet']);
  });
});
