import { describe, expect, it } from 'vitest';
import type { PaymentObligation } from '../../types/document';
import {
  advanceRecurrenceDate,
  buildAlerts,
  computeAlertSummary,
  formatMoney,
  markObligationPaid,
} from '../alerts';
import { buildSampleDocuments } from '../sampleData';

describe('alerts & payments', () => {
  const today = '2026-12-25';

  it('builds combined payment + expiration alerts and aggregates 30-day ETB total', () => {
    const docs = buildSampleDocuments('en', today);
    const alerts = buildAlerts(docs, today);
    const summary = computeAlertSummary(alerts);

    expect(alerts.some((a) => a.kind === 'payment' && a.amount === 18000)).toBe(true);
    expect(alerts.some((a) => a.kind === 'expiry' && a.docId === 'sample_passport')).toBe(true);
    expect(summary.unpaidEtb30Days).toBe(24500);
    expect(summary.totalActionCount).toBe(3); // Rent (5d), Passport (18d), Bolo (22d)
  });

  it('rolls recurring payments forward cleanly and marks one-time bills paid', () => {
    const monthly: PaymentObligation = {
      id: 'p1',
      title: 'Rent',
      amount: 15000,
      currency: 'ETB',
      dueDateIso: '2027-01-31',
      recurrence: 'monthly',
      status: 'unpaid',
      remindDaysBefore: 7,
      history: [],
    };

    expect(advanceRecurrenceDate('2027-01-31', 'monthly')).toBe('2027-02-28');
    const rolled = markObligationPaid(monthly, '2027-01-30', 'TXN-01');
    expect(rolled.status).toBe('unpaid');
    expect(rolled.dueDateIso).toBe('2027-02-28');
    expect(rolled.history).toHaveLength(1);
    expect(rolled.history?.[0].receiptRef).toBe('TXN-01');

    const oneTime: PaymentObligation = { ...monthly, id: 'p2', recurrence: 'one_time' };
    const settled = markObligationPaid(oneTime, '2027-01-30');
    expect(settled.status).toBe('paid');
  });

  it('formats ETB cleanly in English and Amharic', () => {
    expect(formatMoney(18000, 'ETB', 'en')).toBe('ETB 18,000');
    expect(formatMoney(18000, 'ETB', 'am')).toBe('18,000 ብር');
  });
});
