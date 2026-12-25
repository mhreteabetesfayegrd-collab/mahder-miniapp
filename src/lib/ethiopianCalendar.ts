import type { CalendarPreference, Language } from '../types/document';

export interface CalendarDate {
  year: number;
  month: number; // 1..13 for Ethiopian, 1..12 for Gregorian
  day: number;
}

export type ExpiryLevel = 'none' | 'expired' | 'urgent' | 'soon' | 'valid';

export interface ExpiryStatus {
  level: ExpiryLevel;
  daysRemaining: number | null;
}

export const ETH_MONTHS_AM: readonly string[] = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜ',
];

export const ETH_MONTHS_EN: readonly string[] = [
  'Meskerem',
  'Tikimt',
  'Hidar',
  'Tahsas',
  'Tir',
  'Yekatit',
  'Megabit',
  'Miyazya',
  'Ginbot',
  'Sene',
  'Hamle',
  'Nehase',
  'Pagume',
];

export const GREG_MONTHS_SHORT: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Meskerem 1, Year 0 in the Ethiopic cycle epoch so Pagume 6 falls at index 1460 of every 1461-day cycle.
const ETHIOPIC_CYCLE_EPOCH = 1723856;
const ETHIOPIC_JDN_OFFSET = 1724220;

export function isEthiopianLeapYear(year: number): boolean {
  return ((year % 4) + 4) % 4 === 3;
}

export function daysInEthiopianMonth(year: number, month: number): number {
  if (month < 1 || month > 13) return 30;
  return month === 13 ? (isEthiopianLeapYear(year) ? 6 : 5) : 30;
}

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const yy = year + 4800 - a;
  const mm = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): CalendarDate {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

export function ethiopianToJdn(year: number, month: number, day: number): number {
  return (
    ETHIOPIC_JDN_OFFSET +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    day
  );
}

export function jdnToEthiopian(jdn: number): CalendarDate {
  const d = jdn - ETHIOPIC_CYCLE_EPOCH;
  const q = Math.floor(d / 1461);
  const r = d - q * 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * q + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

export function parseIsoDate(iso?: string): CalendarDate | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() + 1 !== m ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return { year: y, month: m, day: d };
}

export function formatIsoDate(date: CalendarDate): string {
  const y = String(date.year).padStart(4, '0');
  const m = String(date.month).padStart(2, '0');
  const d = String(date.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToEthiopian(iso?: string): CalendarDate | null {
  const g = parseIsoDate(iso);
  if (!g) return null;
  return jdnToEthiopian(gregorianToJdn(g.year, g.month, g.day));
}

export function ethiopianToIso(year: number, month: number, day: number): string {
  const maxDay = daysInEthiopianMonth(year, month);
  const safeDay = Math.min(Math.max(1, day), maxDay);
  const safeMonth = Math.min(Math.max(1, month), 13);
  const jdn = ethiopianToJdn(year, safeMonth, safeDay);
  return formatIsoDate(jdnToGregorian(jdn));
}

export function getTodayIso(): string {
  const now = new Date();
  return formatIsoDate({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

export function addDaysToIso(iso: string, deltaDays: number): string {
  const g = parseIsoDate(iso);
  if (!g) return iso;
  const jdn = gregorianToJdn(g.year, g.month, g.day) + deltaDays;
  return formatIsoDate(jdnToGregorian(jdn));
}

export function diffDaysBetweenIso(fromIso: string, toIso: string): number | null {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  if (!a || !b) return null;
  return gregorianToJdn(b.year, b.month, b.day) - gregorianToJdn(a.year, a.month, a.day);
}

export function formatEthiopianDate(date: CalendarDate, language: Language): string {
  const monthName =
    language === 'am'
      ? ETH_MONTHS_AM[date.month - 1]
      : ETH_MONTHS_EN[date.month - 1];
  return language === 'am'
    ? `${monthName} ${date.day}፣ ${date.year} ዓ.ም.`
    : `${monthName} ${date.day}, ${date.year} E.C.`;
}

export function formatGregorianDate(date: CalendarDate): string {
  const monthName = GREG_MONTHS_SHORT[date.month - 1];
  return `${monthName} ${date.day}, ${date.year}`;
}

export function formatDualDate(
  iso: string | undefined,
  language: Language,
  primaryCalendar: CalendarPreference = 'ethiopian',
): { primary: string; secondary: string; combined: string } | null {
  const g = parseIsoDate(iso);
  if (!g) return null;
  const eth = jdnToEthiopian(gregorianToJdn(g.year, g.month, g.day));
  const ethStr = formatEthiopianDate(eth, language);
  const gregStr = formatGregorianDate(g);
  if (primaryCalendar === 'ethiopian') {
    return { primary: ethStr, secondary: gregStr, combined: `${ethStr} (${gregStr})` };
  }
  return { primary: gregStr, secondary: ethStr, combined: `${gregStr} (${ethStr})` };
}

export function getExpiryStatus(expiryDateIso?: string, todayIso: string = getTodayIso()): ExpiryStatus {
  if (!expiryDateIso) return { level: 'none', daysRemaining: null };
  const days = diffDaysBetweenIso(todayIso, expiryDateIso);
  if (days === null) return { level: 'none', daysRemaining: null };
  if (days < 0) return { level: 'expired', daysRemaining: days };
  if (days <= 30) return { level: 'urgent', daysRemaining: days };
  if (days <= 90) return { level: 'soon', daysRemaining: days };
  return { level: 'valid', daysRemaining: days };
}
