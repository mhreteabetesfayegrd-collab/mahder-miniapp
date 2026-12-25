// Maps interchangeable Amharic homophone glyphs across all 7 vowel orders:
// ሐ/ኀ/ኸ -> ሀ, ሠ -> ሰ, ዐ -> አ, ፀ -> ጸ
const HOMOPHONE_MAP: Record<string, string> = {
  // ሐ series -> ሀ series
  ሐ: 'ሀ', ሑ: 'ሁ', ሒ: 'ሂ', ሓ: 'ሃ', ሔ: 'ሄ', ሕ: 'ህ', ሖ: 'ሆ',
  // ኀ series -> ሀ series
  ኀ: 'ሀ', ኁ: 'ሁ', ኂ: 'ሂ', ኃ: 'ሃ', ኄ: 'ሄ', ኅ: 'ህ', ኆ: 'ሆ',
  // ኸ series -> ሀ series
  ኸ: 'ሀ', ኹ: 'ሁ', ኺ: 'ሂ', ኻ: 'ሃ', ኼ: 'ሄ', ኽ: 'ህ', ኾ: 'ሆ',
  // ሠ series -> ሰ series
  ሠ: 'ሰ', ሡ: 'ሱ', ሢ: 'ሲ', ሣ: 'ሳ', ሤ: 'ሴ', ሥ: 'ስ', ሦ: 'ሶ',
  // ዐ series -> አ series
  ዐ: 'አ', ዑ: 'ኡ', ዒ: 'ኢ', ዓ: 'አ', ኣ: 'አ', ዔ: 'ኤ', ዕ: 'እ', ዖ: 'ኦ',
  // ፀ series -> ጸ series
  ፀ: 'ጸ', ፁ: 'ጹ', ፂ: 'ጺ', ፃ: 'ጻ', ፄ: 'ጼ', ፅ: 'ጽ', ፆ: 'ጾ',
  // Common ሃ/ሀ normalization for vowel consistency
  ሃ: 'ሀ',
};

export function normalizeAmharic(input: string): string {
  if (!input) return '';
  let out = '';
  for (const ch of input.toLowerCase()) {
    out += HOMOPHONE_MAP[ch] ?? ch;
  }
  return out.trim().replace(/\s+/g, ' ');
}

export function compactForNumberMatch(input: string): string {
  return normalizeAmharic(input).replace(/[\s\-_·.,/]/g, '');
}
