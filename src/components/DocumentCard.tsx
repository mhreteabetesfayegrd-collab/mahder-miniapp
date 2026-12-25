import { Check, Copy, Eye, EyeOff, Paperclip, Pin, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import type { CalendarPreference, Language, MahderDocument } from '../types/document';
import type { Translations } from '../lib/i18n';
import { formatMoney, getPaymentDaysRemaining } from '../lib/alerts';
import { formatDualDate, getExpiryStatus } from '../lib/ethiopianCalendar';
import { maskValue } from '../lib/mask';
import type { MatchReason } from '../lib/queryEngine';
import { getTemplate } from '../lib/templates';
import { CategoryIcon } from './CategoryIcon';

interface DocumentCardProps {
  doc: MahderDocument;
  matchReason?: MatchReason;
  t: Translations;
  language: Language;
  primaryCalendar: CalendarPreference;
  maskByDefault: boolean;
  isDark: boolean;
  onOpen: (doc: MahderDocument) => void;
  onCopy: (text: string) => void;
}

export function DocumentCard({
  doc,
  matchReason,
  t,
  language,
  primaryCalendar,
  maskByDefault,
  isDark,
  onOpen,
  onCopy,
}: DocumentCardProps) {
  const [revealed, setRevealed] = useState(!maskByDefault);
  const [justCopied, setJustCopied] = useState(false);

  const tpl = getTemplate(doc.category);
  const expiry = getExpiryStatus(doc.expiryDateIso);
  const dualExpiry = formatDualDate(doc.expiryDateIso, language, primaryCalendar);

  const unpaidPayments = (doc.payments ?? []).filter((p) => p.status === 'unpaid');
  const nextPayment = [...unpaidPayments].sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso))[0];
  const nextPaymentDays = nextPayment ? getPaymentDaysRemaining(nextPayment) : null;

  const fileCount = (doc.attachments?.length ?? 0) + (doc.photos?.length ?? 0);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!doc.primaryNumber) return;
    onCopy(doc.primaryNumber);
    setJustCopied(true);
    setTimeout(() => setJustCopied(false), 1600);
  };

  const handleToggleReveal = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealed((prev) => !prev);
  };

  const expiryBadgeText =
    expiry.daysRemaining === null
      ? null
      : expiry.daysRemaining < 0
        ? t.expiredAgo(Math.abs(expiry.daysRemaining))
        : expiry.daysRemaining === 0
          ? t.expiresToday
          : expiry.level === 'valid'
            ? t.validStatus
            : t.expiresInDays(expiry.daysRemaining);

  return (
    <article className="doc-card" id={`doc-card-${doc.id}`}>
      <button
        type="button"
        className="doc-card-top"
        onClick={() => onOpen(doc)}
        aria-label={`Open ${doc.title}`}
      >
        <div
          className="doc-icon-badge"
          style={{
            background: isDark ? tpl.accentBgDark : tpl.accentBgLight,
            color: isDark ? '#F5EFE7' : tpl.accentHex,
          }}
        >
          <CategoryIcon category={doc.category} size={21} />
        </div>

        <div className="doc-card-info">
          <div className="doc-card-title-row">
            <h3 className="doc-card-title">{doc.title}</h3>
            {doc.pinned && (
              <Pin
                size={14}
                style={{ color: 'var(--accent-ochre)', flexShrink: 0 }}
                aria-label={t.pinnedSection}
              />
            )}
          </div>
          {doc.issuer && <p className="doc-card-issuer">{doc.issuer}</p>}

          <div className="badge-row">
            {matchReason && <span className="meta-badge match">{t.matchLabel[matchReason]}</span>}
            {doc.isSample && <span className="meta-badge sample">{t.sampleBadge}</span>}
            {nextPayment && (
              <span
                className={`meta-badge ${
                  nextPaymentDays !== null && nextPaymentDays < 0
                    ? 'expired'
                    : nextPaymentDays !== null && nextPaymentDays <= (nextPayment.remindDaysBefore ?? 7)
                      ? 'urgent'
                      : 'soon'
                }`}
              >
                <ReceiptText size={11} />
                {formatMoney(nextPayment.amount, nextPayment.currency, language)}
              </span>
            )}
            {expiryBadgeText && (
              <span className={`meta-badge ${expiry.level}`}>{expiryBadgeText}</span>
            )}
            {fileCount > 0 && (
              <span className="meta-badge">
                <Paperclip size={11} />
                {fileCount === 1 ? t.fileCountSingle : t.fileCountPlural(fileCount)}
              </span>
            )}
          </div>

          {doc.tags.length > 0 && (
            <div className="tag-row">
              {doc.tags.slice(0, 4).map((tag) => (
                <span key={tag} className="tag-chip-mini">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </button>

      {doc.primaryNumber && (
        <div className="number-bar">
          <div className="number-bar-text">
            <span className="number-label">{doc.primaryNumberLabel}</span>
            <span className="number-value" id={`doc-num-${doc.id}`}>
              {revealed ? doc.primaryNumber : maskValue(doc.primaryNumber)}
            </span>
          </div>
          <div className="number-bar-actions">
            <button
              id={`btn-reveal-${doc.id}`}
              type="button"
              className="mini-action-btn"
              onClick={handleToggleReveal}
              aria-label={revealed ? t.hide : t.reveal}
              title={revealed ? t.hide : t.reveal}
            >
              {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              id={`btn-copy-${doc.id}`}
              type="button"
              className="mini-action-btn primary"
              onClick={handleCopy}
              aria-label={`${t.copy} ${doc.primaryNumberLabel}`}
            >
              {justCopied ? <Check size={14} /> : <Copy size={14} />}
              <span>{justCopied ? t.copied : t.copy}</span>
            </button>
          </div>
        </div>
      )}

      {dualExpiry && (
        <div className="doc-card-footer">
          <div className="doc-card-date">
            <span>{dualExpiry.primary}</span>
            <span className="doc-card-date-secondary">{dualExpiry.secondary}</span>
          </div>
        </div>
      )}
    </article>
  );
}
