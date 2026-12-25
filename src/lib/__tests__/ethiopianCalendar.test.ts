import { describe, expect, it } from 'vitest';
import {
  addDaysToIso,
  daysInEthiopianMonth,
  ethiopianToIso,
  formatDualDate,
  getExpiryStatus,
  isEthiopianLeapYear,
  isoToEthiopian,
} from '../ethiopianCalendar';

describe('ethiopianCalendar', () => {
  it('detects Ethiopian leap years accurately', () => {
    expect(isEthiopianLeapYear(2015)).toBe(true);
    expect(isEthiopianLeapYear(2016)).toBe(false);
    expect(isEthiopianLeapYear(2019)).toBe(true);
    expect(isEthiopianLeapYear(2020)).toBe(false);
    expect(daysInEthiopianMonth(2015, 13)).toBe(6);
    expect(daysInEthiopianMonth(2016, 13)).toBe(5);
    expect(daysInEthiopianMonth(2019, 13)).toBe(6);
  });

  it('matches known Ethiopian-Gregorian milestone dates', () => {
    const cases: Array<[string, number, number, number]> = [
      ['2023-09-11', 2015, 13, 6], // Pagume 6, 2015
      ['2023-09-12', 2016, 1, 1],  // Meskerem 1, 2016
      ['2024-02-29', 2016, 6, 21], // Yekatit 21, 2016
      ['2026-09-11', 2019, 1, 1],  // Meskerem 1, 2019
      ['2026-12-25', 2019, 4, 16], // Tahsas 16, 2019
      ['2027-09-11', 2019, 13, 6], // Pagume 6, 2019
      ['2027-09-12', 2020, 1, 1],  // Meskerem 1, 2020
    ];

    for (const [iso, ey, em, ed] of cases) {
      expect(isoToEthiopian(iso)).toEqual({ year: ey, month: em, day: ed });
      expect(ethiopianToIso(ey, em, ed)).toBe(iso);
    }
  });

  it('round-trips every consecutive day from 2024-01-01 through 2028-12-31', () => {
    let cur = '2024-01-01';
    let count = 0;
    while (cur <= '2028-12-31') {
      const eth = isoToEthiopian(cur);
      expect(eth).not.toBeNull();
      expect(eth!.month).toBeGreaterThanOrEqual(1);
      expect(eth!.month).toBeLessThanOrEqual(13);
      expect(eth!.day).toBeGreaterThanOrEqual(1);
      expect(eth!.day).toBeLessThanOrEqual(daysInEthiopianMonth(eth!.year, eth!.month));
      expect(ethiopianToIso(eth!.year, eth!.month, eth!.day)).toBe(cur);
      cur = addDaysToIso(cur, 1);
      count++;
    }
    expect(count).toBe(1827);
  });

  it('formats dual dates cleanly in both languages', () => {
    const am = formatDualDate('2026-12-25', 'am', 'ethiopian');
    expect(am?.primary).toBe('ታኅሣሥ 16፣ 2019 ዓ.ም.');
    expect(am?.secondary).toBe('Dec 25, 2026');

    const en = formatDualDate('2026-12-25', 'en', 'gregorian');
    expect(en?.primary).toBe('Dec 25, 2026');
    expect(en?.secondary).toBe('Tahsas 16, 2019 E.C.');
  });

  it('computes expiry status tiers correctly', () => {
    const today = '2026-12-25';
    expect(getExpiryStatus(undefined, today)).toEqual({ level: 'none', daysRemaining: null });
    expect(getExpiryStatus('2026-12-20', today)).toEqual({ level: 'expired', daysRemaining: -5 });
    expect(getExpiryStatus('2027-01-12', today)).toEqual({ level: 'urgent', daysRemaining: 18 });
    expect(getExpiryStatus('2027-02-25', today)).toEqual({ level: 'soon', daysRemaining: 62 });
    expect(getExpiryStatus('2027-08-01', today)).toEqual({ level: 'valid', daysRemaining: 219 });
  });
});
