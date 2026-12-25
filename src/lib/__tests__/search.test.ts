import { describe, expect, it } from 'vitest';
import { buildSampleDocuments } from '../sampleData';
import { filterDocuments } from '../search';

describe('bilingual search', () => {
  const docs = buildSampleDocuments('en', '2026-12-25');

  it('matches English, Amharic, and Latin-transliterated aliases', () => {
    expect(filterDocuments(docs, 'telebirr', 'all').map((d) => d.id)).toContain('sample_bank_wallet');
    expect(filterDocuments(docs, 'ቴሌብር', 'all').map((d) => d.id)).toContain('sample_bank_wallet');
    expect(filterDocuments(docs, 'libre', 'all').map((d) => d.id)).toContain('sample_vehicle');
    expect(filterDocuments(docs, 'ሊብሬ', 'all').map((d) => d.id)).toContain('sample_vehicle');
    expect(filterDocuments(docs, 'bolo', 'all').map((d) => d.id)).toContain('sample_vehicle');
  });

  it('matches partial numbers ignoring dashes and spaces', () => {
    expect(filterDocuments(docs, '00001234', 'all').map((d) => d.id)).toEqual(['sample_bank_wallet']);
    expect(filterDocuments(docs, 'EP000', 'all').map((d) => d.id)).toEqual(['sample_passport']);
  });

  it('combines category filter with query', () => {
    expect(filterDocuments(docs, '', 'health').map((d) => d.id)).toEqual(['sample_health']);
    expect(filterDocuments(docs, 'passport', 'health')).toEqual([]);
  });
});
