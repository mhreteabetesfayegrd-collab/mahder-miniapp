import { describe, expect, it } from 'vitest';
import { normalizeAmharic } from '../amharicNormalize';

describe('amharicNormalize', () => {
  it('maps interchangeable Ethiopic homophones consistently', () => {
    expect(normalizeAmharic('ታህሳስ')).toBe(normalizeAmharic('ታኅሣሥ'));
    expect(normalizeAmharic('አመት')).toBe(normalizeAmharic('ዓመት'));
    expect(normalizeAmharic('ሠነድ')).toBe(normalizeAmharic('ሰነድ'));
    expect(normalizeAmharic('ፀሐይ')).toBe(normalizeAmharic('ጸሀይ'));
  });

  it('lowercases Latin and collapses whitespace', () => {
    expect(normalizeAmharic('  TeleBirr   Bole  ')).toBe('telebirr bole');
  });
});
