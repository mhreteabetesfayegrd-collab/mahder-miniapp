import { describe, expect, it } from 'vitest';
import type { MahderDocument, PaymentObligation } from '../../types/document';
import { buildAlerts, markObligationPaid } from '../alerts';
import { planRestore } from '../backupMerge';
import { getTranslations } from '../i18n';
import { allowBriefHide, BRIEF_HIDE_MS, consumeBriefHide } from '../lockGuard';
import { buildSampleDocuments } from '../sampleData';
import { parseLaunchUser } from '../telegram';

const base = buildSampleDocuments('en', '2026-12-25')[0];
const att = (id: string) => ({
  id,
  name: `${id}.jpg`,
  label: 'front' as const,
  mimeType: 'image/jpeg',
  sizeBytes: 1,
  addedAt: '2026-01-01',
});
const doc = (title: string, updatedAt: string, files: string[] = []): MahderDocument => ({
  ...base,
  id: 'd1',
  title,
  updatedAt,
  attachments: files.map(att),
});

describe('planRestore', () => {
  it('keeps the newer local copy when merging an older backup', () => {
    const plan = planRestore([doc('new', '2026-02')], [doc('old', '2026-01', ['f'])], { f: new Uint8Array(1) }, false);
    expect(plan.documents[0].title).toBe('new');
    expect(plan.change.putDocs).toEqual([]);
    expect(plan.change.putFiles).toEqual({});
  });

  it('takes a newer backup copy and removes files it no longer has', () => {
    const plan = planRestore([doc('old', '2026-01', ['a'])], [doc('new', '2026-02', ['b'])], { b: new Uint8Array(1) }, false);
    expect(plan.documents.map((d) => d.title)).toEqual(['new']);
    expect(Object.keys(plan.change.putFiles ?? {})).toEqual(['b']);
    expect(plan.change.deleteFileIds).toEqual(['a']);
  });

  it('replaces everything when asked, even with an older copy', () => {
    const plan = planRestore([doc('new', '2026-02')], [doc('old', '2026-01')], {}, true);
    expect(plan.documents.map((d) => d.title)).toEqual(['old']);
    expect(plan.change.clearFirst).toBe(true);
  });

  it('fills missing v1 fields and converts embedded photos', () => {
    const v1 = {
      id: 'v1',
      category: 'id',
      title: 'Old',
      createdAt: '2025',
      updatedAt: '2025',
      photos: [{ id: 'p', label: 'front', dataUrl: 'data:image/jpeg;base64,AQI=', mimeType: 'image/jpeg', sizeBytes: 2, width: 1, height: 1 }],
    } as unknown as MahderDocument;
    const plan = planRestore([], [v1], {}, false);
    expect(plan.documents[0].tags).toEqual([]);
    expect(plan.documents[0].attachments[0].id).toBe('p');
    expect(plan.change.putFiles?.p).toEqual(new Uint8Array([1, 2]));
  });
});

describe('bills', () => {
  const bill: PaymentObligation = {
    id: 'p',
    title: 'Rent',
    amount: 100,
    currency: 'ETB',
    dueDateIso: '2027-01-31',
    recurrence: 'monthly',
    status: 'unpaid',
    remindDaysBefore: 3,
  };

  it('returns to the 31st after a short month', () => {
    const feb = markObligationPaid(bill);
    expect(feb.dueDateIso).toBe('2027-02-28');
    expect(markObligationPaid(feb).dueDateIso).toBe('2027-03-31');
  });

  it('respects a reminder shorter than a week', () => {
    const only = { ...doc('x', '2026'), expiryDateIso: undefined, payments: [bill] };
    expect(buildAlerts([only], '2027-01-26')[0].urgency).toBe('soon');
    expect(buildAlerts([only], '2027-01-28')[0].urgency).toBe('urgent');
  });
});

describe('platform helpers', () => {
  it('allows one brief hide only, and only for a limited time', () => {
    allowBriefHide(1000);
    expect(consumeBriefHide(2000)).toBe(1000 + BRIEF_HIDE_MS);
    expect(consumeBriefHide(2000)).toBe(0);
    allowBriefHide(1000);
    expect(consumeBriefHide(1000 + BRIEF_HIDE_MS)).toBe(0);
  });

  it('reads the Telegram user from the launch URL', () => {
    const initData = `user=${encodeURIComponent(JSON.stringify({ id: 77 }))}&hash=x`;
    expect(parseLaunchUser(`#tgWebAppData=${encodeURIComponent(initData)}`)?.id).toBe(77);
    expect(parseLaunchUser('#other=1')).toBeNull();
    expect(parseLaunchUser('#tgWebAppData=user%3Dbroken')).toBeNull();
  });

  it('has every string in both languages', () => {
    expect(Object.keys(getTranslations('am')).sort()).toEqual(Object.keys(getTranslations('en')).sort());
  });
});
