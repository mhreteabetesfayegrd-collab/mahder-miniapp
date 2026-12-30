import { Camera, FileText, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type {
  AttachmentMeta,
  CalendarPreference,
  CustomField,
  DocumentCategory,
  Language,
  MahderDocument,
  PaymentCurrency,
  PaymentObligation,
  PaymentRecurrence,
} from '../types/document';
import type { Translations } from '../lib/i18n';
import { allowBriefHide, cancelBriefHide } from '../lib/lockGuard';
import { getTodayIso } from '../lib/ethiopianCalendar';
import { formatBytes, prepareAttachmentFile } from '../lib/imageUtils';
import { DOCUMENT_TEMPLATES, getTemplate } from '../lib/templates';
import { DualDateInput } from './DualDateInput';

export interface StagedAttachment {
  meta: AttachmentMeta;
  bytes: Uint8Array;
}

interface DocumentFormProps {
  mode: 'create' | 'edit';
  initialCategory: DocumentCategory;
  existingDoc?: MahderDocument;
  language: Language;
  primaryCalendar: CalendarPreference;
  t: Translations;
  onSave: (
    doc: MahderDocument,
    stagedFiles: StagedAttachment[],
    removedFileIds: string[],
  ) => Promise<void>;
  onClose: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const QUICK_TAGS_EN = ['house', 'car', 'bank', 'travel', 'family', 'work'];
const QUICK_TAGS_AM = ['ቤት', 'መኪና', 'ባንክ', 'ጉዞ', 'ቤተሰብ', 'ሥራ'];

export function DocumentForm({
  mode,
  initialCategory,
  existingDoc,
  language,
  primaryCalendar,
  t,
  onSave,
  onClose,
}: DocumentFormProps) {
  const tplInitial = getTemplate(existingDoc?.category ?? initialCategory);

  const [category, setCategory] = useState<DocumentCategory>(
    existingDoc?.category ?? initialCategory,
  );
  const [title, setTitle] = useState<string>(
    existingDoc?.title ?? (language === 'am' ? tplInitial.defaultTitleAm : tplInitial.defaultTitleEn),
  );
  const [primaryNumberLabel, setPrimaryNumberLabel] = useState<string>(
    existingDoc?.primaryNumberLabel ??
      (language === 'am' ? tplInitial.numberLabelAm : tplInitial.numberLabelEn),
  );
  const [primaryNumber, setPrimaryNumber] = useState<string>(existingDoc?.primaryNumber ?? '');
  const [holderName, setHolderName] = useState<string>(existingDoc?.holderName ?? '');
  const [issuer, setIssuer] = useState<string>(existingDoc?.issuer ?? '');
  const [issueDateIso, setIssueDateIso] = useState<string | undefined>(existingDoc?.issueDateIso);
  const [expiryDateIso, setExpiryDateIso] = useState<string | undefined>(
    existingDoc?.expiryDateIso,
  );
  const [expiryRemindDays, setExpiryRemindDays] = useState<number>(
    existingDoc?.expiryRemindDays ?? 30,
  );
  const [tags, setTags] = useState<string[]>(existingDoc?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [notes, setNotes] = useState<string>(existingDoc?.notes ?? '');
  const [customFields, setCustomFields] = useState<CustomField[]>(
    existingDoc?.customFields ?? [],
  );
  const [payments, setPayments] = useState<PaymentObligation[]>(existingDoc?.payments ?? []);
  const [attachments, setAttachments] = useState<AttachmentMeta[]>(
    existingDoc?.attachments ?? [],
  );
  const [stagedFiles, setStagedFiles] = useState<StagedAttachment[]>([]);
  const [removedFileIds, setRemovedFileIds] = useState<string[]>([]);
  const [processingFile, setProcessingFile] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentTpl = getTemplate(category);
  const quickTags = language === 'am' ? QUICK_TAGS_AM : QUICK_TAGS_EN;

  const handleCategoryChange = (next: DocumentCategory) => {
    setCategory(next);
    if (mode === 'create') {
      const nextTpl = getTemplate(next);
      // Follow the new category unless the user already typed their own title
      if (title === currentTpl.defaultTitleAm || title === currentTpl.defaultTitleEn) {
        setTitle(language === 'am' ? nextTpl.defaultTitleAm : nextTpl.defaultTitleEn);
      }
      setPrimaryNumberLabel(language === 'am' ? nextTpl.numberLabelAm : nextTpl.numberLabelEn);
    }
  };

  const addTag = (raw: string) => {
    const clean = raw.trim().replace(/^#/, '');
    if (!clean) return;
    if (!tags.some((tg) => tg.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagDraft('');
  };

  const handleFileUpload = async (label: AttachmentMeta['label'], file?: File) => {
    cancelBriefHide();
    if (!file) return;
    setProcessingFile(true);
    setError(null);
    try {
      const prepared = await prepareAttachmentFile(file, label);
      setStagedFiles((prev) => [...prev, prepared]);
      setAttachments((prev) => {
        if (label === 'front' || label === 'back') {
          const old = prev.find((a) => a.label === label);
          if (old) {
            setRemovedFileIds((r) => [...r, old.id]);
          }
          return [...prev.filter((a) => a.label !== label), prepared.meta];
        }
        return [...prev, prepared.meta];
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'FILE_TOO_LARGE') {
        setError(t.fileTooLarge);
      } else {
        setError(t.fileError);
      }
    } finally {
      setProcessingFile(false);
    }
  };

  const removeAttachment = (attId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
    const wasStaged = stagedFiles.some((sf) => sf.meta.id === attId);
    if (wasStaged) {
      setStagedFiles((prev) => prev.filter((sf) => sf.meta.id !== attId));
    } else {
      setRemovedFileIds((prev) => [...prev, attId]);
    }
  };

  const addPayment = () => {
    setPayments((prev) => [
      ...prev,
      {
        id: makeId('pay'),
        title: '',
        amount: 0,
        currency: 'ETB',
        dueDateIso: getTodayIso(),
        recurrence: 'monthly',
        status: 'unpaid',
        remindDaysBefore: 7,
        history: [],
      },
    ]);
  };

  const updatePayment = (id: string, patch: Partial<PaymentObligation>) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePayment = (id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
  };

  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      { id: makeId('cf'), label: '', value: '', sensitive: false },
    ]);
  };

  const updateCustomField = (id: string, patch: Partial<CustomField>) => {
    setCustomFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(t.titleRequiredError);
      return;
    }
    const now = new Date().toISOString();
    const cleanedFields = customFields.filter(
      (f) => f.label.trim().length > 0 || f.value.trim().length > 0,
    );
    // Ignore untouched blank bills, but never silently drop a half-filled one
    const cleanedPayments = payments
      .map((p) => ({ ...p, title: p.title.trim() }))
      .filter((p) => p.title.length > 0 || p.amount !== 0);
    if (cleanedPayments.some((p) => p.title.length === 0 || !(p.amount > 0))) {
      setError(t.billIncomplete);
      return;
    }
    const pendingTag = tagDraft.trim().replace(/^#/, '');
    const allTags =
      pendingTag && !tags.some((tg) => tg.toLowerCase() === pendingTag.toLowerCase())
        ? [...tags, pendingTag]
        : tags;

    const saved: MahderDocument = {
      id: existingDoc?.id ?? makeId('doc'),
      category,
      title: cleanTitle,
      primaryNumberLabel:
        primaryNumberLabel.trim() ||
        (language === 'am' ? currentTpl.numberLabelAm : currentTpl.numberLabelEn),
      primaryNumber: primaryNumber.trim(),
      holderName: holderName.trim(),
      issuer: issuer.trim(),
      issueDateIso,
      expiryDateIso,
      expiryRemindDays: expiryDateIso ? expiryRemindDays : undefined,
      tags: allTags,
      notes: notes.trim(),
      customFields: cleanedFields,
      payments: cleanedPayments,
      attachments,
      pinned: existingDoc?.pinned ?? false,
      isSample: false,
      createdAt: existingDoc?.createdAt ?? now,
      updatedAt: now,
    };
    setSaving(true);
    try {
      await onSave(saved, stagedFiles, removedFileIds);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-form-title"
    >
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id="doc-form-title" className="sheet-title">
            {mode === 'create' ? t.newDocTitle : t.editDocTitle}
          </h2>
          <button
            id="btn-close-doc-form"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={18} />
          </button>
        </div>

        <form className="sheet-body" onSubmit={handleSubmit}>
          <div className="form-stack">
            <div className="field-group">
              <label htmlFor="field-category" className="field-label">
                {t.categoryLabel}
              </label>
              <select
                id="field-category"
                className="select-input"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as DocumentCategory)}
              >
                {DOCUMENT_TEMPLATES.map((tpl) => (
                  <option key={tpl.category} value={tpl.category}>
                    {language === 'am' ? tpl.nameAm : tpl.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="field-title" className="field-label">
                {t.titleLabel} *
              </label>
              <input
                id="field-title"
                type="text"
                className="text-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.titlePlaceholder}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="field-primary-number" className="field-label">
                {primaryNumberLabel || t.primaryNumberLabel}
              </label>
              <input
                id="field-primary-number"
                type="text"
                className="text-input mono"
                value={primaryNumber}
                onChange={(e) => setPrimaryNumber(e.target.value)}
                placeholder={currentTpl.numberPlaceholder}
              />
            </div>

            <div className="field-group">
              <label htmlFor="field-holder" className="field-label">
                {t.holderLabel}
              </label>
              <input
                id="field-holder"
                type="text"
                className="text-input"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder={t.holderPlaceholder}
              />
            </div>

            <div className="field-group">
              <label htmlFor="field-issuer" className="field-label">
                {t.issuerLabel}
              </label>
              <input
                id="field-issuer"
                type="text"
                className="text-input"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                placeholder={
                  language === 'am' ? currentTpl.issuerPlaceholderAm : currentTpl.issuerPlaceholderEn
                }
              />
            </div>

            {/* Tags */}
            <div className="field-group">
              <label htmlFor="field-tag-input" className="field-label">
                {t.tagsLabel}
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="field-tag-input"
                  type="text"
                  className="text-input"
                  style={{ minHeight: 40 }}
                  value={tagDraft}
                  placeholder={t.tagsPlaceholder}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag(tagDraft);
                    }
                  }}
                />
                <button
                  id="btn-add-tag"
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 40, padding: '0 14px', fontSize: '0.84rem' }}
                  onClick={() => addTag(tagDraft)}
                >
                  {t.addTagBtn}
                </button>
              </div>
              <div className="tag-row" style={{ marginTop: 4 }}>
                {quickTags.map((qt) => (
                  <button
                    key={qt}
                    type="button"
                    className="tag-chip-btn"
                    onClick={() => addTag(qt)}
                  >
                    + #{qt}
                  </button>
                ))}
              </div>
              {tags.length > 0 && (
                <div className="tag-row" style={{ marginTop: 4 }}>
                  {tags.map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      className="tag-chip-btn active"
                      onClick={() => setTags((prev) => prev.filter((x) => x !== tg))}
                    >
                      #{tg} ×
                    </button>
                  ))}
                </div>
              )}
            </div>

            <DualDateInput
              idPrefix="issue-date"
              label={t.issueDateLabel}
              valueIso={issueDateIso}
              language={language}
              defaultCalendar={primaryCalendar}
              t={t}
              onChange={setIssueDateIso}
            />

            <DualDateInput
              idPrefix="expiry-date"
              label={t.expiryDateLabel}
              valueIso={expiryDateIso}
              language={language}
              defaultCalendar={primaryCalendar}
              t={t}
              onChange={setExpiryDateIso}
            />

            {expiryDateIso && (
              <div className="field-group">
                <label htmlFor="field-expiry-lead" className="field-label">
                  {t.expiryLeadLabel}
                </label>
                <select
                  id="field-expiry-lead"
                  className="select-input"
                  value={expiryRemindDays}
                  onChange={(e) => setExpiryRemindDays(Number(e.target.value))}
                >
                  {[7, 14, 30, 60, 90].map((d) => (
                    <option key={d} value={d}>
                      {t.remindDaysOption(d)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Payment Obligations / Bills */}
            <div className="field-group">
              <div className="dual-date-header">
                <span className="field-label">{t.paymentsSectionLabel}</span>
                <button
                  id="btn-add-payment"
                  type="button"
                  className="text-btn accent"
                  onClick={addPayment}
                >
                  + {t.addPaymentBtn}
                </button>
              </div>

              {payments.map((pay) => (
                <div key={pay.id} className="custom-field-row" id={`form-payment-${pay.id}`}>
                  <input
                    type="text"
                    className="text-input form-payment-title"
                    style={{ minHeight: 40 }}
                    placeholder={t.paymentTitlePlaceholder}
                    value={pay.title}
                    onChange={(e) => updatePayment(pay.id, { title: e.target.value })}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 8 }}>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="text-input mono form-payment-amount"
                      style={{ minHeight: 40 }}
                      placeholder={t.paymentAmountLabel}
                      value={pay.amount || ''}
                      onChange={(e) =>
                        updatePayment(pay.id, { amount: Number(e.target.value) || 0 })
                      }
                    />
                    <select
                      className="select-input"
                      style={{ minHeight: 40 }}
                      aria-label={t.paymentCurrencyLabel}
                      value={pay.currency}
                      onChange={(e) =>
                        updatePayment(pay.id, { currency: e.target.value as PaymentCurrency })
                      }
                    >
                      <option value="ETB">ETB (ብር)</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>

                  <DualDateInput
                    idPrefix={`pay-due-${pay.id}`}
                    label={t.paymentDueDateLabel}
                    valueIso={pay.dueDateIso}
                    language={language}
                    defaultCalendar={primaryCalendar}
                    t={t}
                    onChange={(iso) => {
                      if (iso) updatePayment(pay.id, { dueDateIso: iso, dueDayAnchor: undefined });
                    }}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select
                      className="select-input"
                      style={{ minHeight: 38, fontSize: '0.84rem' }}
                      aria-label={t.paymentRecurrenceLabel}
                      value={pay.recurrence}
                      onChange={(e) =>
                        updatePayment(pay.id, {
                          recurrence: e.target.value as PaymentRecurrence,
                        })
                      }
                    >
                      <option value="one_time">{t.recurrenceOneTime}</option>
                      <option value="monthly">{t.recurrenceMonthly}</option>
                      <option value="quarterly">{t.recurrenceQuarterly}</option>
                      <option value="semiannual">{t.recurrenceSemiannual}</option>
                      <option value="yearly">{t.recurrenceYearly}</option>
                    </select>

                    <select
                      className="select-input"
                      style={{ minHeight: 38, fontSize: '0.84rem' }}
                      aria-label={t.paymentRemindLabel}
                      value={pay.remindDaysBefore}
                      onChange={(e) =>
                        updatePayment(pay.id, { remindDaysBefore: Number(e.target.value) })
                      }
                    >
                      {[3, 7, 14, 30].map((d) => (
                        <option key={d} value={d}>
                          {t.remindDaysOption(d)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="custom-field-bottom">
                    <span className="field-hint">{t.paymentCurrencyLabel}: {pay.currency}</span>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => removePayment(pay.id)}
                      aria-label={t.delete}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Encrypted Attachments (Photos & PDFs) */}
            <div className="field-group">
              <span className="field-label">{t.attachmentsLabel}</span>
              <p className="field-hint">{t.attachmentsHint}</p>

              <div className="photo-grid">
                {(['front', 'back'] as const).map((slot) => {
                  const att = attachments.find((a) => a.label === slot);
                  const inputId = `att-input-${slot}`;
                  const slotLabel = slot === 'front' ? t.frontPhoto : t.backPhoto;
                  return (
                    <div key={slot} className={`photo-slot ${att ? 'filled' : ''}`} style={{ minHeight: 96 }}>
                      <input
                        id={inputId}
                        type="file"
                        accept="image/*"
                        className="sr-only-input"
                        onClick={() => allowBriefHide()}
                        onChange={(e) => {
                          void handleFileUpload(slot, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                      {att ? (
                        <div className="photo-slot-empty" style={{ cursor: 'default' }}>
                          <Camera size={18} style={{ color: 'var(--accent-primary)' }} />
                          <span style={{ fontSize: '0.78rem', textAlign: 'center', wordBreak: 'break-all' }}>
                            {att.name}
                          </span>
                          <span className="field-hint">{formatBytes(att.sizeBytes)}</span>
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => removeAttachment(att.id)}
                          >
                            {t.removeFile}
                          </button>
                        </div>
                      ) : (
                        <label htmlFor={inputId} className="photo-slot-empty">
                          <Camera size={20} />
                          <span>{slotLabel}</span>
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>

              {attachments
                .filter((a) => a.label === 'extra' || a.label === 'pdf')
                .map((att) => (
                  <div key={att.id} className="custom-field-bottom">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <FileText size={15} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {att.name} · {formatBytes(att.sizeBytes)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => removeAttachment(att.id)}
                    >
                      {t.removeFile}
                    </button>
                  </div>
                ))}

              <label
                htmlFor="att-input-any"
                className="btn btn-secondary"
                style={{ minHeight: 40, fontSize: '0.84rem', alignSelf: 'flex-start' }}
              >
                <Plus size={16} />
                <span>{processingFile ? t.encryptingFile : t.addFileBtn}</span>
              </label>
              <input
                id="att-input-any"
                type="file"
                accept="image/*,application/pdf,.pdf"
                className="sr-only-input"
                onClick={() => allowBriefHide()}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
                    void handleFileUpload(isPdf ? 'pdf' : 'extra', file);
                  }
                  e.target.value = '';
                }}
              />
            </div>

            {/* Extra Custom Fields */}
            <div className="field-group">
              <div className="dual-date-header">
                <span className="field-label">{t.customFieldsLabel}</span>
                <button
                  id="btn-add-custom-field"
                  type="button"
                  className="text-btn accent"
                  onClick={addCustomField}
                >
                  + {t.addCustomField}
                </button>
              </div>
              {customFields.map((field) => (
                <div key={field.id} className="custom-field-row">
                  <input
                    type="text"
                    className="text-input"
                    style={{ minHeight: 40 }}
                    placeholder={t.fieldLabelPlaceholder}
                    value={field.label}
                    onChange={(e) => updateCustomField(field.id, { label: e.target.value })}
                  />
                  <input
                    type="text"
                    className="text-input"
                    style={{ minHeight: 40 }}
                    placeholder={t.fieldValuePlaceholder}
                    value={field.value}
                    onChange={(e) => updateCustomField(field.id, { value: e.target.value })}
                  />
                  <div className="custom-field-bottom">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={Boolean(field.sensitive)}
                        onChange={(e) =>
                          updateCustomField(field.id, { sensitive: e.target.checked })
                        }
                      />
                      <span>{t.sensitiveField}</span>
                    </label>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => removeCustomField(field.id)}
                      aria-label={t.delete}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="field-group">
              <label htmlFor="field-notes" className="field-label">
                {t.notesLabel}
              </label>
              <textarea
                id="field-notes"
                className="text-area"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.notesPlaceholder}
              />
            </div>

            {error && <p className="field-error">{error}</p>}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                id="btn-cancel-doc-form"
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={onClose}
              >
                {t.cancel}
              </button>
              <button
                id="btn-save-doc"
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1.6 }}
                disabled={processingFile || saving}
              >
                {t.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
