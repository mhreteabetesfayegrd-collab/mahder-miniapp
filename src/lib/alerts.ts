import type {
  Language,
  MahderDocument,
  PaymentCurrency,
  PaymentObligation,
  PaymentReceiptEntry,
  PaymentRecurrence,
} from '../types/document';
import {
  diffDaysBetweenIso,
  formatIsoDate,
  getExpiryStatus,
  getTodayIso,
  parseIsoDate,
} from './ethiopianCalendar';

export type AlertKind = 'payment' | 'expiry';
export type AlertUrgency = 'overdue' | 'urgent' | 'soon' | 'later';

export interface AlertItem {
  id: string;
  kind: AlertKind;
  docId: string;
  docTitle: string;
  title: string;
  dueDateIso: string;
  daysRemaining: number;
  urgency: AlertUrgency;
  remindDaysBefore: number;
  amount?: number;
  currency?: PaymentCurrency;
  obligation?: PaymentObligation;
}

export interface AlertSummary {
  overdueCount: number;
  urgentCount: number;
  totalActionCount: number;
  unpaidEtb30Days: number;
  totalUnpaidEtb: number;
}

export function getPaymentDaysRemaining(
  obligation: PaymentObligation,
  todayIso: string = getTodayIso(),
): number | null {
  return diffDaysBetweenIso(todayIso, obligation.dueDateIso);
}

function classifyUrgency(days: number, leadDays: number): AlertUrgency {
  if (days < 0) return 'overdue';
  if (days <= leadDays) return 'urgent';
  if (days <= 90) return 'soon';
  return 'later';
}

export function buildAlerts(
  docs: MahderDocument[],
  todayIso: string = getTodayIso(),
): AlertItem[] {
  const items: AlertItem[] = [];

  for (const doc of docs) {
    if (doc.expiryDateIso) {
      const exp = getExpiryStatus(doc.expiryDateIso, todayIso);
      if (exp.daysRemaining !== null) {
        const lead = doc.expiryRemindDays ?? 30;
        items.push({
          id: `exp:${doc.id}`,
          kind: 'expiry',
          docId: doc.id,
          docTitle: doc.title,
          title: doc.title,
          dueDateIso: doc.expiryDateIso,
          daysRemaining: exp.daysRemaining,
          urgency: classifyUrgency(exp.daysRemaining, lead),
          remindDaysBefore: lead,
        });
      }
    }

    for (const obligation of doc.payments ?? []) {
      if (obligation.status !== 'unpaid') continue;
      const days = getPaymentDaysRemaining(obligation, todayIso);
      if (days === null) continue;
      const lead = obligation.remindDaysBefore ?? 7;
      items.push({
        id: `pay:${doc.id}:${obligation.id}`,
        kind: 'payment',
        docId: doc.id,
        docTitle: doc.title,
        title: obligation.title,
        dueDateIso: obligation.dueDateIso,
        daysRemaining: days,
        urgency: classifyUrgency(days, lead),
        remindDaysBefore: lead,
        amount: obligation.amount,
        currency: obligation.currency,
        obligation,
      });
    }
  }

  return items.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function computeAlertSummary(alerts: AlertItem[]): AlertSummary {
  let overdueCount = 0;
  let urgentCount = 0;
  let unpaidEtb30Days = 0;
  let totalUnpaidEtb = 0;

  for (const item of alerts) {
    if (item.urgency === 'overdue') overdueCount++;
    else if (item.urgency === 'urgent') urgentCount++;

    if (item.kind === 'payment' && item.currency === 'ETB' && typeof item.amount === 'number') {
      totalUnpaidEtb += item.amount;
      if (item.daysRemaining <= 30) {
        unpaidEtb30Days += item.amount;
      }
    }
  }

  return {
    overdueCount,
    urgentCount,
    totalActionCount: overdueCount + urgentCount,
    unpaidEtb30Days,
    totalUnpaidEtb,
  };
}

function addMonthsClamped(iso: string, monthsToAdd: number, anchorDay?: number): string {
  const g = parseIsoDate(iso);
  if (!g) return iso;
  const totalMonths = g.year * 12 + (g.month - 1) + monthsToAdd;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  const daysInNextMonth = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  const nextDay = Math.min(anchorDay ?? g.day, daysInNextMonth);
  return formatIsoDate({ year: nextYear, month: nextMonth, day: nextDay });
}

export function advanceRecurrenceDate(
  iso: string,
  recurrence: PaymentRecurrence,
  anchorDay?: number,
): string {
  switch (recurrence) {
    case 'monthly':
      return addMonthsClamped(iso, 1, anchorDay);
    case 'quarterly':
      return addMonthsClamped(iso, 3, anchorDay);
    case 'semiannual':
      return addMonthsClamped(iso, 6, anchorDay);
    case 'yearly':
      return addMonthsClamped(iso, 12, anchorDay);
    case 'one_time':
    default:
      return iso;
  }
}

export function markObligationPaid(
  obligation: PaymentObligation,
  paidAtIso: string = getTodayIso(),
  receiptRef?: string,
  providerId?: string,
): PaymentObligation {
  const entry: PaymentReceiptEntry = {
    id: `rcpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    paidAtIso,
    amount: obligation.amount,
    currency: obligation.currency,
    receiptRef: receiptRef?.trim() || undefined,
    providerId,
  };
  const nextHistory = [entry, ...(obligation.history ?? [])];

  if (obligation.recurrence === 'one_time') {
    return {
      ...obligation,
      status: 'paid',
      paidAtIso,
      receiptRef: entry.receiptRef,
      history: nextHistory,
    };
  }

  const dueDayAnchor = obligation.dueDayAnchor ?? parseIsoDate(obligation.dueDateIso)?.day;
  return {
    ...obligation,
    status: 'unpaid',
    dueDayAnchor,
    dueDateIso: advanceRecurrenceDate(obligation.dueDateIso, obligation.recurrence, dueDayAnchor),
    paidAtIso,
    receiptRef: entry.receiptRef,
    history: nextHistory,
  };
}

export function formatMoney(
  amount: number,
  currency: PaymentCurrency,
  language: Language,
): string {
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
  if (currency === 'ETB') {
    return language === 'am' ? `${formatted} ብር` : `ETB ${formatted}`;
  }
  return `${currency} ${formatted}`;
}
