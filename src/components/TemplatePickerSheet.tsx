import { X } from 'lucide-react';
import type { DocumentCategory, Language } from '../types/document';
import type { Translations } from '../lib/i18n';
import { DOCUMENT_TEMPLATES } from '../lib/templates';
import { CategoryIcon } from './CategoryIcon';

interface TemplatePickerSheetProps {
  t: Translations;
  language: Language;
  isDark: boolean;
  onSelect: (category: DocumentCategory) => void;
  onClose: () => void;
}

export function TemplatePickerSheet({
  t,
  language,
  isDark,
  onSelect,
  onClose,
}: TemplatePickerSheetProps) {
  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <div>
            <h2 id="template-picker-title" className="sheet-title">
              {t.chooseTemplateTitle}
            </h2>
            <p className="field-hint">{t.chooseTemplateSubtitle}</p>
          </div>
          <button
            id="btn-close-template-picker"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="template-grid">
            {DOCUMENT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.category}
                id={`template-${tpl.category}`}
                type="button"
                className="template-card"
                onClick={() => onSelect(tpl.category)}
              >
                <div
                  className="doc-icon-badge"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 11,
                    background: isDark ? tpl.accentBgDark : tpl.accentBgLight,
                    color: isDark ? '#F5EFE7' : tpl.accentHex,
                  }}
                >
                  <CategoryIcon category={tpl.category} size={19} />
                </div>
                <span className="template-card-title">
                  {language === 'am' ? tpl.nameAm : tpl.nameEn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
