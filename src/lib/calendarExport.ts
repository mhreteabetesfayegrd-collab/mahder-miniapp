import type { Language, MahderDocument } from '../types/document';
import { formatDualDate, parseIsoDate } from './ethiopianCalendar';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcsDate(iso: string): string {
  return iso.replace(/-/g, '');
}

function toIcsTimestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function buildDocumentIcs(doc: MahderDocument, language: Language): string | null {
  if (!doc.expiryDateIso || !parseIsoDate(doc.expiryDateIso)) return null;
  const dual = formatDualDate(doc.expiryDateIso, language, 'ethiopian');
  const startDate = toIcsDate(doc.expiryDateIso);
  const dtStamp = toIcsTimestamp(new Date());
  const summary =
    language === 'am' ? `ማደሻ፡ ${doc.title}` : `Renew: ${doc.title}`;
  const descriptionLines = [
    language === 'am'
      ? `የማደሻ ቀን፡ ${dual?.combined ?? doc.expiryDateIso}`
      : `Renewal date: ${dual?.combined ?? doc.expiryDateIso}`,
    doc.issuer
      ? language === 'am'
        ? `ያወጣው / ማስታወሻ፡ ${doc.issuer}`
        : `Issuer / note: ${doc.issuer}`
      : '',
    language === 'am'
      ? 'ከማህደር የግል ሰነድ ማስታወሻ (ከመንግሥት ጋር ግንኙነት የለውም)'
      : 'Saved from Mahder personal organizer (independent, no government affiliation).',
  ].filter(Boolean);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mahder Personal Folder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:mahder-${doc.id}@local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${startDate}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-P14D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)} (14 days)`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-P3D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)} (3 days)`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDocumentReminder(doc: MahderDocument, language: Language): boolean {
  const ics = buildDocumentIcs(doc, language);
  if (!ics) return false;
  const safeSlug = doc.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'mahder-reminder';
  downloadTextFile(`${safeSlug}-reminder.ics`, ics, 'text/calendar;charset=utf-8');
  return true;
}
