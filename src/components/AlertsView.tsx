import { BellRing, CalendarClock, CheckCircle2, ChevronRight, Copy, ReceiptText } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CalendarPreference, Language, MahderDocument } from '../types/document';
import type { Translations } from '../lib/i18n';
import { buildAlerts, computeAlertSummary, formatMoney, type AlertItem } from '../lib/alerts';
import { formatDualDate, getTodayIso } from '../lib/ethiopianCalendar';

interface AlertsViewProps {
  documents: MahderDocument[];
  t: Translations;
  language: Language;
  primaryCalendar: CalendarPreference;
  onOpenDoc: (docId: string) => void;
  onMarkPaid: (docId: string, obligationId: string) => void;
  onCopySummary: (text: string) => void;
}

export function AlertsView({
  documents,
  t,
  language,
  primaryCalendar,
  onOpenDoc,
  onMarkPaid,
  onCopySummary,
}: AlertsViewProps) {
  const [filterKind, setFilterKind] = useState<'all' | 'payment' | 'expiry'>('all');
  const todayIso = getTodayIso();
  const todayDual = formatDualDate(todayIso, language, primaryCalendar);

  const allAlerts = useMemo(() => buildAlerts(documents, todayIso), [documents, todayIso]);
  const summary = useMemo(() => computeAlertSummary(allAlerts), [allAlerts]);

  const filtered = useMemo(
    () =>
      filterKind === 'all' ? allAlerts : allAlerts.filter((item) => item.kind === filterKind),
    [allAlerts, filterKind],
  );

  const overdue = filtered.filter((i) => i.urgency === 'overdue');
  const urgent = filtered.filter((i) => i.urgency === 'urgent');
  const soon = filtered.filter((i) => i.urgency === 'soon');
  const later = filtered.filter((i) => i.urgency === 'later');

  const formatBadge = (item: AlertItem) => {
    if (item.kind === 'payment') {
      if (item.daysRemaining < 0) return t.overdueAgo(Math.abs(item.daysRemaining));
      if (item.daysRemaining === 0) return t.dueToday;
      return t.dueInDays(item.daysRemaining);
    }
    if (item.daysRemaining < 0) return t.expiredAgo(Math.abs(item.daysRemaining));
    if (item.daysRemaining === 0) return t.expiresToday;
    return t.expiresInDays(item.daysRemaining);
  };

  const handleCopySummary = () => {
    const lines = [
      `${t.appName} — ${t.alertsTitle}`,
      `${t.todayLabel}: ${todayDual?.combined ?? todayIso}`,
      summary.unpaidEtb30Days > 0
        ? `${t.upcoming30EtbLabel}: ${formatMoney(summary.unpaidEtb30Days, 'ETB', language)}`
        : '',
      '',
      ...filtered.map((item) => {
        const dual = formatDualDate(item.dueDateIso, language, primaryCalendar);
        const amt =
          item.kind === 'payment' && item.amount !== undefined && item.currency
            ? ` · ${formatMoney(item.amount, item.currency, language)}`
            : '';
        return `• [${item.kind === 'payment' ? t.paymentBadgeShort : t.expiryBadgeShort}] ${item.title}${amt} — ${dual?.combined ?? item.dueDateIso} (${formatBadge(item)})`;
      }),
    ].filter((l) => l !== '');
    onCopySummary(lines.join('\n'));
  };

  const renderGroup = (title: string, items: AlertItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="reminder-group" key={title}>
        <h3 className="section-heading">{title}</h3>
        {items.map((item) => {
          const dual = formatDualDate(item.dueDateIso, language, primaryCalendar);
          const badgeClass =
            item.urgency === 'overdue'
              ? 'expired'
              : item.urgency === 'urgent'
                ? 'urgent'
                : item.urgency === 'soon'
                  ? 'soon'
                  : 'valid';

          return (
            <div key={item.id} className="alert-row-card">
              <button
                type="button"
                className="alert-row-main"
                onClick={() => onOpenDoc(item.docId)}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="meta-badge" style={{ fontSize: '0.68rem' }}>
                      {item.kind === 'payment' ? (
                        <>
                          <ReceiptText size={10} /> {t.paymentBadgeShort}
                        </>
                      ) : (
                        <>
                          <CalendarClock size={10} /> {t.expiryBadgeShort}
                        </>
                      )}
                    </span>
                    <span className={`meta-badge ${badgeClass}`}>{formatBadge(item)}</span>
                  </div>

                  <div style={{ fontWeight: 600, fontSize: '0.96rem', marginTop: 6 }}>
                    {item.title}
                  </div>
                  {item.kind === 'payment' && item.docTitle !== item.title && (
                    <div className="field-hint">{item.docTitle}</div>
                  )}
                  {dual && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                      {dual.primary} · {dual.secondary}
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  {item.kind === 'payment' && item.amount !== undefined && item.currency && (
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
                      {formatMoney(item.amount, item.currency, language)}
                    </div>
                  )}
                  <ChevronRight
                    size={16}
                    style={{ color: 'var(--ink-muted)', marginLeft: 'auto', marginTop: 6 }}
                  />
                </div>
              </button>

              {item.kind === 'payment' && item.obligation && (
                <div className="alert-row-actions">
                  <button
                    id={`btn-alert-mark-paid-${item.obligation.id}`}
                    type="button"
                    className="mini-action-btn primary"
                    onClick={() => onMarkPaid(item.docId, item.obligation!.id)}
                  >
                    <CheckCircle2 size={14} />
                    <span>{t.markPaidBtn}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="form-stack" id="alerts-view">
      <h2 className="view-title">{t.alertsTitle}</h2>

      <div className="today-banner" id="today-dual-banner">
        <div>
          <div className="field-hint">{t.todayLabel}</div>
          <div className="today-date-primary">{todayDual?.primary}</div>
          <div className="today-date-secondary">{todayDual?.secondary}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="field-hint">{t.upcoming30EtbLabel}</div>
          <div
            id="alerts-etb-30d"
            style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--accent-primary)' }}
          >
            {formatMoney(summary.unpaidEtb30Days, 'ETB', language)}
          </div>
        </div>
      </div>

      <div className="segmented-control" style={{ width: '100%' }}>
        <button
          id="alerts-filter-all"
          type="button"
          className={`segmented-btn ${filterKind === 'all' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setFilterKind('all')}
        >
          {t.filterAllAlerts} ({allAlerts.length})
        </button>
        <button
          id="alerts-filter-payments"
          type="button"
          className={`segmented-btn ${filterKind === 'payment' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setFilterKind('payment')}
        >
          {t.filterPaymentAlerts}
        </button>
        <button
          id="alerts-filter-expiries"
          type="button"
          className={`segmented-btn ${filterKind === 'expiry' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setFilterKind('expiry')}
        >
          {t.filterExpiryAlerts}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <BellRing size={26} />
          </div>
          <h3>{t.noAlertsTitle}</h3>
          <p>{t.noAlertsBody}</p>
        </div>
      ) : (
        <>
          <button
            id="btn-copy-alert-digest"
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleCopySummary}
          >
            <Copy size={16} />
            <span>{t.copySummaryForTelegram}</span>
          </button>

          {renderGroup(t.groupOverdue, overdue)}
          {renderGroup(t.groupUrgent, urgent)}
          {renderGroup(t.groupSoon, soon)}
          {renderGroup(t.groupLater, later)}
        </>
      )}
    </section>
  );
}
