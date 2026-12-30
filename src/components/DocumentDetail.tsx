import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Pin,
  QrCode,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AttachmentMeta,
  CalendarPreference,
  Language,
  MahderDocument,
  PaymentObligation,
} from '../types/document';
import type { Translations } from '../lib/i18n';
import { formatMoney, getPaymentDaysRemaining } from '../lib/alerts';
import { downloadDocumentReminder } from '../lib/calendarExport';
import { formatDualDate, getExpiryStatus } from '../lib/ethiopianCalendar';
import { allowBriefHide } from '../lib/lockGuard';
import { bytesToObjectUrl, formatBytes } from '../lib/imageUtils';
import { maskValue } from '../lib/mask';
import { getTemplate } from '../lib/templates';
import { loadDecryptedFile } from '../lib/vaultStorage';
import { paymentRegistry } from '../modules/payments/registry';
import { CategoryIcon } from './CategoryIcon';

interface DocumentDetailProps {
  doc: MahderDocument;
  ownerScope: string;
  dek: CryptoKey;
  t: Translations;
  language: Language;
  primaryCalendar: CalendarPreference;
  maskByDefault: boolean;
  isDark: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onMarkPaid: (obligationId: string, receiptRef?: string) => void;
  onCopy: (text: string) => void;
  onShare: (text: string, title: string) => void;
  onOpenQr: () => void;
  onNotify: (msg: string) => void;
}

export function DocumentDetail({
  doc,
  ownerScope,
  dek,
  t,
  language,
  primaryCalendar,
  maskByDefault,
  isDark,
  onBack,
  onEdit,
  onDelete,
  onTogglePin,
  onMarkPaid,
  onCopy,
  onShare,
  onOpenQr,
  onNotify,
}: DocumentDetailProps) {
  const [revealed, setRevealed] = useState(!maskByDefault);
  const [revealedFields, setRevealedFields] = useState<Record<string, boolean>>({});
  const [decryptedUrls, setDecryptedUrls] = useState<Record<string, string>>({});
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [lightboxAtt, setLightboxAtt] = useState<{ meta: AttachmentMeta; url: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [payModal, setPayModal] = useState<PaymentObligation | null>(null);
  const [receiptRef, setReceiptRef] = useState('');

  // Lazy-decrypt attached encrypted files into temporary object URLs and revoke cleanly on unmount
  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    const loadAll = async () => {
      const next: Record<string, string> = {};
      const failed: string[] = [];
      for (const att of doc.attachments ?? []) {
        try {
          const bytes = await loadDecryptedFile(ownerScope, dek, att.id);
          if (!active) break;
          if (!bytes) {
            failed.push(att.id);
            continue;
          }
          const url = bytesToObjectUrl(bytes, att.mimeType);
          createdUrls.push(url);
          next[att.id] = url;
        } catch {
          failed.push(att.id);
        }
      }
      if (active) {
        setDecryptedUrls(next);
        setFailedIds(failed);
      } else {
        createdUrls.forEach((u) => URL.revokeObjectURL(u));
      }
    };

    void loadAll();
    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [doc.attachments, ownerScope, dek]);

  const tpl = getTemplate(doc.category);
  const issueDual = formatDualDate(doc.issueDateIso, language, primaryCalendar);
  const expiryDual = formatDualDate(doc.expiryDateIso, language, primaryCalendar);
  const expiry = getExpiryStatus(doc.expiryDateIso);

  const expiryText =
    expiry.daysRemaining === null
      ? null
      : expiry.daysRemaining < 0
        ? t.expiredAgo(Math.abs(expiry.daysRemaining))
        : expiry.daysRemaining === 0
          ? t.expiresToday
          : expiry.level === 'valid'
            ? t.validStatus
            : t.expiresInDays(expiry.daysRemaining);

  const recurrenceLabel = (rec: PaymentObligation['recurrence']) => {
    switch (rec) {
      case 'monthly':
        return t.recurrenceMonthly;
      case 'quarterly':
        return t.recurrenceQuarterly;
      case 'semiannual':
        return t.recurrenceSemiannual;
      case 'yearly':
        return t.recurrenceYearly;
      default:
        return t.recurrenceOneTime;
    }
  };

  const buildShareText = () => {
    const lines = [doc.title];
    if (doc.primaryNumber) lines.push(`${doc.primaryNumberLabel}: ${doc.primaryNumber}`);
    if (doc.holderName) lines.push(`${t.holderLabel}: ${doc.holderName}`);
    if (doc.issuer) lines.push(`${t.issuerLabel}: ${doc.issuer}`);
    if (expiryDual) lines.push(`${t.expiryDateLabel}: ${expiryDual.combined}`);
    return lines.join('\n');
  };

  const hasActivePaymentProvider = paymentRegistry.hasActiveProvider();

  return (
    <section className="form-stack" id="document-detail-view">
      <div className="page-header-inline">
        <button
          id="btn-detail-back"
          type="button"
          className="mini-action-btn"
          style={{ minHeight: 38, padding: '0 12px' }}
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          <span>{t.back}</span>
        </button>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            id="btn-detail-pin"
            type="button"
            className="icon-btn"
            onClick={onTogglePin}
            aria-label={doc.pinned ? t.unpin : t.pin}
          >
            <Pin
              size={18}
              style={{ color: doc.pinned ? 'var(--accent-ochre)' : undefined }}
              fill={doc.pinned ? 'currentColor' : 'none'}
            />
          </button>
          <button
            id="btn-detail-edit"
            type="button"
            className="icon-btn"
            onClick={onEdit}
            aria-label={t.edit}
          >
            <Pencil size={17} />
          </button>
        </div>
      </div>

      <div className="detail-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            className="doc-icon-badge"
            style={{
              width: 48,
              height: 48,
              background: isDark ? tpl.accentBgDark : tpl.accentBgLight,
              color: isDark ? '#F5EFE7' : tpl.accentHex,
            }}
          >
            <CategoryIcon category={doc.category} size={23} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: '1.16rem', lineHeight: 1.35 }}>{doc.title}</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              {language === 'am' ? tpl.nameAm : tpl.nameEn}
            </p>
          </div>
        </div>

        <div className="badge-row" style={{ marginTop: 0 }}>
          {doc.isSample && <span className="meta-badge sample">{t.sampleBadge}</span>}
          {expiryText && <span className={`meta-badge ${expiry.level}`}>{expiryText}</span>}
          {doc.tags.map((tag) => (
            <span key={tag} className="tag-chip-mini">
              #{tag}
            </span>
          ))}
        </div>

        <div className="number-bar">
          <div className="number-bar-text">
            <span className="number-label">{doc.primaryNumberLabel}</span>
            <span className="number-value" style={{ fontSize: '1rem' }} id="detail-primary-number">
              {doc.primaryNumber
                ? revealed
                  ? doc.primaryNumber
                  : maskValue(doc.primaryNumber)
                : t.noNumberSaved}
            </span>
          </div>
          {doc.primaryNumber && (
            <div className="number-bar-actions">
              <button
                id="btn-detail-reveal"
                type="button"
                className="mini-action-btn"
                onClick={() => setRevealed((p) => !p)}
                aria-label={revealed ? t.hide : t.reveal}
              >
                {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button
                id="btn-detail-copy"
                type="button"
                className="mini-action-btn primary"
                onClick={() => onCopy(doc.primaryNumber)}
              >
                <Copy size={14} />
                <span>{t.copy}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="detail-action-row">
        <button id="btn-detail-qr" type="button" className="detail-action-tile" onClick={onOpenQr}>
          <QrCode size={20} style={{ color: 'var(--accent-primary)' }} />
          <span>{t.qrCode}</span>
        </button>
        <button
          id="btn-detail-share"
          type="button"
          className="detail-action-tile"
          onClick={() => onShare(buildShareText(), doc.title)}
        >
          <Share2 size={19} style={{ color: 'var(--accent-primary)' }} />
          <span>{t.share}</span>
        </button>
        <button id="btn-detail-edit-tile" type="button" className="detail-action-tile" onClick={onEdit}>
          <Pencil size={19} style={{ color: 'var(--accent-primary)' }} />
          <span>{t.edit}</span>
        </button>
      </div>

      {/* Payments & Bills Section */}
      {(doc.payments?.length ?? 0) > 0 && (
        <div className="detail-section" id="detail-payments-section">
          <h3 className="section-heading">{t.paymentsHeading}</h3>
          {doc.payments.map((pay) => {
            const dueDual = formatDualDate(pay.dueDateIso, language, primaryCalendar);
            const days = getPaymentDaysRemaining(pay);
            const statusText =
              pay.status === 'paid'
                ? t.paidStatus
                : days === null
                  ? t.unpaidLabel
                  : days < 0
                    ? t.overdueAgo(Math.abs(days))
                    : days === 0
                      ? t.dueToday
                      : t.dueInDays(days);

            return (
              <div key={pay.id} className="payment-detail-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{pay.title}</div>
                    <div className="field-hint">{recurrenceLabel(pay.recurrence)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                      {formatMoney(pay.amount, pay.currency, language)}
                    </div>
                    <span
                      className={`meta-badge ${
                        pay.status === 'paid'
                          ? 'valid'
                          : days !== null && days < 0
                            ? 'expired'
                            : 'urgent'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>

                {dueDual && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    {dueDual.primary} · {dueDual.secondary}
                  </div>
                )}

                {pay.status === 'unpaid' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      id={`btn-detail-mark-paid-${pay.id}`}
                      type="button"
                      className="mini-action-btn primary"
                      onClick={() => {
                        setReceiptRef('');
                        setPayModal(pay);
                      }}
                    >
                      <CheckCircle2 size={14} />
                      <span>{t.markPaidBtn}</span>
                    </button>
                    {hasActivePaymentProvider && (
                      <span className="field-hint">
                        {/* Payment module checkout mounts here only when PAYMENT_MODULES_ENABLED is true */}
                      </span>
                    )}
                  </div>
                )}

                {(pay.history?.length ?? 0) > 0 && (
                  <div className="payment-history-list">
                    <span className="field-hint" style={{ fontWeight: 600 }}>
                      {t.paymentHistoryHeading} ({pay.history!.length})
                    </span>
                    {pay.history!.slice(0, 3).map((h) => {
                      const hd = formatDualDate(h.paidAtIso, language, primaryCalendar);
                      return (
                        <div key={h.id} className="field-hint">
                          ✓ {formatMoney(h.amount, h.currency, language)} · {hd?.primary ?? h.paidAtIso}
                          {h.receiptRef ? ` (${h.receiptRef})` : ''}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="detail-section">
        <h3 className="section-heading">{t.detailsHeading}</h3>
        {doc.holderName && (
          <div className="detail-row">
            <span className="detail-row-label">{t.holderLabel}</span>
            <span className="detail-row-value">{doc.holderName}</span>
          </div>
        )}
        {doc.issuer && (
          <div className="detail-row">
            <span className="detail-row-label">{t.issuerLabel}</span>
            <span className="detail-row-value">{doc.issuer}</span>
          </div>
        )}
        {issueDual && (
          <div className="detail-row">
            <span className="detail-row-label">{t.issueDateLabel}</span>
            <span className="detail-row-value">
              <div>{issueDual.primary}</div>
              <div style={{ fontSize: '0.77rem', color: 'var(--ink-muted)' }}>
                {issueDual.secondary}
              </div>
            </span>
          </div>
        )}
        {expiryDual && (
          <div className="detail-row">
            <span className="detail-row-label">{t.expiryDateLabel}</span>
            <span className="detail-row-value">
              <div>{expiryDual.primary}</div>
              <div style={{ fontSize: '0.77rem', color: 'var(--ink-muted)' }}>
                {expiryDual.secondary}
              </div>
            </span>
          </div>
        )}
        {doc.customFields.map((field) => {
          const isMasked = Boolean(field.sensitive) && !revealedFields[field.id];
          return (
            <div key={field.id} className="detail-row">
              <span className="detail-row-label">{field.label}</span>
              <span className="detail-row-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{isMasked ? maskValue(field.value) : field.value}</span>
                {field.sensitive && (
                  <button
                    type="button"
                    className="text-btn accent"
                    style={{ padding: '2px 6px' }}
                    onClick={() =>
                      setRevealedFields((prev) => ({ ...prev, [field.id]: !prev[field.id] }))
                    }
                    aria-label={isMasked ? t.reveal : t.hide}
                  >
                    {isMasked ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                )}
              </span>
            </div>
          );
        })}

        {doc.expiryDateIso && (
          <button
            id="btn-download-ics"
            type="button"
            className="btn btn-secondary btn-full"
            onClick={() => {
              if (downloadDocumentReminder(doc, language)) {
                onNotify(t.reminderDownloaded);
              }
            }}
          >
            <CalendarPlus size={18} />
            <span>{t.addCalendarReminder}</span>
          </button>
        )}
      </div>

      {/* Encrypted Attachments */}
      {(doc.attachments?.length ?? 0) > 0 && (
        <div className="detail-section">
          <h3 className="section-heading">{t.attachmentsHeading}</h3>
          <div className="photo-grid">
            {doc.attachments.map((att) => {
              const url = decryptedUrls[att.id];
              const isPdf = att.mimeType === 'application/pdf';
              if (isPdf) {
                return (
                  <div key={att.id} className="photo-slot filled" style={{ padding: 12, gap: 8 }}>
                    <FileText size={22} style={{ color: 'var(--accent-primary)' }} />
                    <div style={{ fontSize: '0.8rem', fontWeight: 600, wordBreak: 'break-all' }}>
                      {att.name}
                    </div>
                    <div className="field-hint">{formatBytes(att.sizeBytes)}</div>
                    {url ? (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => allowBriefHide()}
                          className="mini-action-btn primary"
                          style={{ textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} />
                          <span>{t.openPdfBtn}</span>
                        </a>
                        <a
                          href={url}
                          download={att.name}
                          className="mini-action-btn"
                          style={{ textDecoration: 'none' }}
                        >
                          <Download size={13} />
                        </a>
                      </div>
                    ) : (
                      <span className="field-hint">
                        {failedIds.includes(att.id) ? t.fileUnavailable : t.decryptingFile}
                      </span>
                    )}
                  </div>
                );
              }

              return (
                <div key={att.id} className="photo-slot filled">
                  {url ? (
                    <button
                      type="button"
                      className="photo-thumb-btn"
                      onClick={() => setLightboxAtt({ meta: att, url })}
                    >
                      <img src={url} alt={att.name} />
                    </button>
                  ) : (
                    <div className="photo-slot-empty">
                      {failedIds.includes(att.id) ? t.fileUnavailable : t.decryptingFile}
                    </div>
                  )}
                  <div className="photo-slot-footer">
                    <span>{att.label === 'front' ? t.frontPhoto : att.label === 'back' ? t.backPhoto : t.extraFile}</span>
                    <span>{formatBytes(att.sizeBytes)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {doc.notes && (
        <div className="detail-section">
          <h3 className="section-heading">{t.notesHeading}</h3>
          <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
            {doc.notes}
          </p>
        </div>
      )}

      <div className="independent-strip">
        <ShieldCheck size={16} />
        <span>{t.independentFooter}</span>
      </div>

      <button
        id="btn-detail-delete"
        type="button"
        className="btn btn-danger btn-full"
        onClick={() => setConfirmDelete(true)}
      >
        <Trash2 size={17} />
        <span>{t.delete}</span>
      </button>

      {/* Mark Paid Modal */}
      {payModal && (
        <div className="sheet-backdrop centered" role="dialog" aria-modal="true">
          <div className="sheet-panel modal-card">
            <div className="sheet-header">
              <h2 className="sheet-title">{t.confirmMarkPaidTitle}</h2>
              <button type="button" className="icon-btn" onClick={() => setPayModal(null)}>
                <X size={18} />
              </button>
            </div>
            <form
              className="sheet-body"
              onSubmit={(e) => {
                e.preventDefault();
                onMarkPaid(payModal.id, receiptRef);
                setPayModal(null);
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{payModal.title}</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                  {formatMoney(payModal.amount, payModal.currency, language)}
                </div>
              </div>
              <div className="field-group">
                <label htmlFor="receipt-ref-input" className="field-label">
                  {t.receiptRefLabel}
                </label>
                <input
                  id="receipt-ref-input"
                  type="text"
                  className="text-input mono"
                  value={receiptRef}
                  onChange={(e) => setReceiptRef(e.target.value)}
                  placeholder={t.receiptRefPlaceholder}
                />
              </div>
              <button id="btn-confirm-mark-paid" type="submit" className="btn btn-primary btn-full">
                {t.markPaidBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="sheet-backdrop centered" role="dialog" aria-modal="true">
          <div className="sheet-panel modal-card">
            <div className="sheet-header">
              <h2 className="sheet-title">{t.confirmDeleteTitle}</h2>
            </div>
            <div className="sheet-body">
              <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                {t.confirmDeleteBody}
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmDelete(false)}
                >
                  {t.cancel}
                </button>
                <button
                  id="btn-confirm-delete"
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setConfirmDelete(false);
                    onDelete();
                  }}
                >
                  {t.deleteConfirmBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {lightboxAtt && (
        <div className="lightbox" role="dialog" aria-modal="true">
          <div className="lightbox-top">
            <span style={{ fontWeight: 600 }}>{lightboxAtt.meta.name}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setLightboxAtt(null)}
              aria-label={t.close}
            >
              <X size={18} />
            </button>
          </div>
          <div className="lightbox-img-wrap">
            <img src={lightboxAtt.url} alt={lightboxAtt.meta.name} />
          </div>
        </div>
      )}
    </section>
  );
}
