import type { DocumentCategory, MahderDocument } from '../types/document';
import { getExpiryStatus, getTodayIso, isoToEthiopian, parseIsoDate } from './ethiopianCalendar';
import { compactForNumberMatch, normalizeAmharic } from './amharicNormalize';
import { getTemplate } from './templates';
import { getPaymentDaysRemaining } from './alerts';

export type QuickViewFilter =
  | 'all'
  | 'action'
  | 'unpaid'
  | 'expiring'
  | 'files'
  | 'pinned';

export type SortOption =
  | 'relevance'
  | 'due_soon'
  | 'amount_desc'
  | 'updated_desc'
  | 'title_asc';

export type MatchReason =
  | 'number'
  | 'title'
  | 'tag'
  | 'payment'
  | 'file'
  | 'field'
  | 'note';

export interface QueryResultItem {
  doc: MahderDocument;
  score: number;
  matchReason?: MatchReason;
  nextAlertDays: number | null;
  unpaidEtb: number;
}

export interface ParsedQuery {
  tokens: string[];
  statuses: string[];
  types: string[];
  hasFilters: string[];
  tags: string[];
  years: string[];
}

export function parseStructuredQuery(rawQuery: string): ParsedQuery {
  const parsed: ParsedQuery = {
    tokens: [],
    statuses: [],
    types: [],
    hasFilters: [],
    tags: [],
    years: [],
  };

  const parts = rawQuery.trim().split(/\s+/).filter(Boolean);
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon > 0 && colon < part.length - 1) {
      const key = part.slice(0, colon).toLowerCase();
      const val = normalizeAmharic(part.slice(colon + 1));
      if (key === 'status') {
        parsed.statuses.push(val);
        continue;
      }
      if (key === 'type' || key === 'cat' || key === 'category') {
        parsed.types.push(val);
        continue;
      }
      if (key === 'has') {
        parsed.hasFilters.push(val);
        continue;
      }
      if (key === 'tag') {
        parsed.tags.push(val.replace(/^#/, ''));
        continue;
      }
      if (key === 'year') {
        parsed.years.push(val);
        continue;
      }
    }
    parsed.tokens.push(normalizeAmharic(part));
  }
  return parsed;
}

function getDocUnpaidEtb(doc: MahderDocument): number {
  let total = 0;
  for (const p of doc.payments ?? []) {
    if (p.status === 'unpaid' && p.currency === 'ETB') {
      total += p.amount;
    }
  }
  return total;
}

function getDocNextAlertDays(doc: MahderDocument, todayIso: string): number | null {
  let minDays: number | null = null;
  if (doc.expiryDateIso) {
    const exp = getExpiryStatus(doc.expiryDateIso, todayIso);
    if (exp.daysRemaining !== null) {
      minDays = exp.daysRemaining;
    }
  }
  for (const p of doc.payments ?? []) {
    if (p.status !== 'unpaid') continue;
    const d = getPaymentDaysRemaining(p, todayIso);
    if (d !== null && (minDays === null || d < minDays)) {
      minDays = d;
    }
  }
  return minDays;
}

function docHasActionNeeded(doc: MahderDocument, todayIso: string): boolean {
  if (doc.expiryDateIso) {
    const lead = doc.expiryRemindDays ?? 30;
    const exp = getExpiryStatus(doc.expiryDateIso, todayIso);
    if (exp.daysRemaining !== null && exp.daysRemaining <= lead) {
      return true;
    }
  }
  for (const p of doc.payments ?? []) {
    if (p.status !== 'unpaid') continue;
    const d = getPaymentDaysRemaining(p, todayIso);
    if (d !== null && d <= (p.remindDaysBefore ?? 7)) {
      return true;
    }
  }
  return false;
}

function docMatchesYears(doc: MahderDocument, targetYear: string): boolean {
  const dates: Array<string | undefined> = [
    doc.issueDateIso,
    doc.expiryDateIso,
    ...(doc.payments ?? []).map((p) => p.dueDateIso),
  ];
  for (const iso of dates) {
    if (!iso) continue;
    const g = parseIsoDate(iso);
    if (g && String(g.year) === targetYear) return true;
    const eth = isoToEthiopian(iso);
    if (eth && String(eth.year) === targetYear) return true;
  }
  return false;
}

export function queryDocuments(
  docs: MahderDocument[],
  options: {
    query: string;
    category: DocumentCategory | 'all';
    quickView: QuickViewFilter;
    tag: string | null;
    sort: SortOption;
    todayIso?: string;
  },
): QueryResultItem[] {
  const todayIso = options.todayIso ?? getTodayIso();
  const parsed = parseStructuredQuery(options.query);
  const results: QueryResultItem[] = [];

  for (const doc of docs) {
    if (options.category !== 'all' && doc.category !== options.category) continue;

    if (options.tag) {
      const targetTag = normalizeAmharic(options.tag);
      if (!doc.tags.some((t) => normalizeAmharic(t) === targetTag)) continue;
    }

    const unpaidEtb = getDocUnpaidEtb(doc);
    const hasUnpaid = (doc.payments ?? []).some((p) => p.status === 'unpaid');
    const hasOverduePayment = (doc.payments ?? []).some((p) => {
      if (p.status !== 'unpaid') return false;
      const d = getPaymentDaysRemaining(p, todayIso);
      return d !== null && d < 0;
    });
    const expiryStatus = getExpiryStatus(doc.expiryDateIso, todayIso);
    const isExpiring =
      expiryStatus.daysRemaining !== null &&
      expiryStatus.daysRemaining <= (doc.expiryRemindDays ?? 30);
    const hasFiles = (doc.attachments?.length ?? 0) > 0 || (doc.photos?.length ?? 0) > 0;

    if (options.quickView === 'action' && !docHasActionNeeded(doc, todayIso)) continue;
    if (options.quickView === 'unpaid' && !hasUnpaid) continue;
    if (options.quickView === 'expiring' && !isExpiring) continue;
    if (options.quickView === 'files' && !hasFiles) continue;
    if (options.quickView === 'pinned' && !doc.pinned) continue;

    // Structured operators
    let operatorFailed = false;
    for (const s of parsed.statuses) {
      if (s === 'unpaid' && !hasUnpaid) operatorFailed = true;
      else if (s === 'overdue' && !hasOverduePayment && expiryStatus.level !== 'expired') {
        operatorFailed = true;
      } else if (s === 'paid' && !(doc.payments ?? []).some((p) => p.status === 'paid' || (p.history?.length ?? 0) > 0)) {
        operatorFailed = true;
      } else if (s === 'expiring' && !isExpiring) operatorFailed = true;
      else if (s === 'expired' && expiryStatus.level !== 'expired') operatorFailed = true;
    }
    for (const t of parsed.types) {
      if (doc.category !== t && !normalizeAmharic(getTemplate(doc.category).nameEn).includes(t)) {
        operatorFailed = true;
      }
    }
    for (const h of parsed.hasFilters) {
      if ((h === 'file' || h === 'files' || h === 'pdf' || h === 'photo') && !hasFiles) {
        operatorFailed = true;
      } else if ((h === 'payment' || h === 'bill' || h === 'payments') && (doc.payments?.length ?? 0) === 0) {
        operatorFailed = true;
      } else if (h === 'expiry' && !doc.expiryDateIso) {
        operatorFailed = true;
      }
    }
    for (const tagOp of parsed.tags) {
      if (!doc.tags.some((tg) => normalizeAmharic(tg).includes(tagOp))) {
        operatorFailed = true;
      }
    }
    for (const y of parsed.years) {
      if (!docMatchesYears(doc, y)) {
        operatorFailed = true;
      }
    }
    if (operatorFailed) continue;

    // Multi-token AND full-text scoring
    const tpl = getTemplate(doc.category);
    const titleNorm = normalizeAmharic(doc.title);
    const numberNorm = normalizeAmharic(doc.primaryNumber);
    const numberCompact = compactForNumberMatch(doc.primaryNumber);
    const numberLabelNorm = normalizeAmharic(doc.primaryNumberLabel);
    const holderNorm = normalizeAmharic(doc.holderName);
    const issuerNorm = normalizeAmharic(doc.issuer);
    const notesNorm = normalizeAmharic(doc.notes);
    const tagsNorm = doc.tags.map(normalizeAmharic);
    const aliasNorm = normalizeAmharic([tpl.nameEn, tpl.nameAm, ...tpl.aliases].join(' '));
    const fieldsNorm = normalizeAmharic(
      doc.customFields.flatMap((f) => [f.label, f.value]).join(' '),
    );
    const paymentsNorm = normalizeAmharic(
      (doc.payments ?? [])
        .flatMap((p) => [p.title, String(p.amount), p.currency, p.receiptRef ?? '', p.note ?? ''])
        .join(' '),
    );
    const filesNorm = normalizeAmharic((doc.attachments ?? []).map((a) => a.name).join(' '));

    let score = doc.pinned ? 2 : 0;
    let matchReason: MatchReason | undefined;
    let allTokensMatched = true;

    for (const token of parsed.tokens) {
      const compactTok = compactForNumberMatch(token);
      let matched = false;
      let tokenScore = 0;

      if (numberNorm.includes(token) || (compactTok.length >= 2 && numberCompact.includes(compactTok))) {
        matched = true;
        tokenScore = Math.max(tokenScore, 20);
        if (!matchReason) matchReason = 'number';
      }
      if (titleNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 15);
        if (!matchReason) matchReason = 'title';
      }
      if (tagsNorm.some((tg) => tg.includes(token))) {
        matched = true;
        tokenScore = Math.max(tokenScore, 12);
        if (!matchReason) matchReason = 'tag';
      }
      if (paymentsNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 11);
        if (!matchReason) matchReason = 'payment';
      }
      if (filesNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 10);
        if (!matchReason) matchReason = 'file';
      }
      if (holderNorm.includes(token) || issuerNorm.includes(token) || fieldsNorm.includes(token) || numberLabelNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 8);
        if (!matchReason) matchReason = 'field';
      }
      if (aliasNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 6);
        if (!matchReason) matchReason = 'title';
      }
      if (notesNorm.includes(token)) {
        matched = true;
        tokenScore = Math.max(tokenScore, 4);
        if (!matchReason) matchReason = 'note';
      }

      if (!matched) {
        allTokensMatched = false;
        break;
      }
      score += tokenScore;
    }

    if (!allTokensMatched) continue;

    results.push({
      doc,
      score,
      matchReason: parsed.tokens.length > 0 ? matchReason : undefined,
      nextAlertDays: getDocNextAlertDays(doc, todayIso),
      unpaidEtb,
    });
  }

  results.sort((a, b) => {
    switch (options.sort) {
      case 'due_soon': {
        const ad = a.nextAlertDays ?? Number.POSITIVE_INFINITY;
        const bd = b.nextAlertDays ?? Number.POSITIVE_INFINITY;
        if (ad !== bd) return ad - bd;
        return b.doc.updatedAt.localeCompare(a.doc.updatedAt);
      }
      case 'amount_desc': {
        if (b.unpaidEtb !== a.unpaidEtb) return b.unpaidEtb - a.unpaidEtb;
        return b.doc.updatedAt.localeCompare(a.doc.updatedAt);
      }
      case 'title_asc':
        return a.doc.title.localeCompare(b.doc.title);
      case 'updated_desc':
        return b.doc.updatedAt.localeCompare(a.doc.updatedAt);
      case 'relevance':
      default:
        if (parsed.tokens.length > 0 && b.score !== a.score) return b.score - a.score;
        if (Boolean(b.doc.pinned) !== Boolean(a.doc.pinned)) {
          return b.doc.pinned ? 1 : -1;
        }
        return b.doc.updatedAt.localeCompare(a.doc.updatedAt);
    }
  });

  return results;
}

export function extractAllTags(docs: MahderDocument[]): string[] {
  const seen = new Map<string, string>();
  for (const doc of docs) {
    for (const tag of doc.tags ?? []) {
      const clean = tag.trim();
      if (!clean) continue;
      const key = normalizeAmharic(clean);
      if (!seen.has(key)) {
        seen.set(key, clean);
      }
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}
