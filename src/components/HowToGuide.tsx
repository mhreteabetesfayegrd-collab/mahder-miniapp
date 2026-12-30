import {
  BellRing,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Paperclip,
  Plus,
  ReceiptText,
  Search,
} from 'lucide-react';
import { useState } from 'react';
import type { Language } from '../types/document';
import type { Translations } from '../lib/i18n';

interface HowToGuideProps {
  t: Translations;
  language: Language;
  onToggleLanguage: () => void;
  /** Skipped, or read to the end. */
  onDone: () => void;
  doneLabel: string;
}

/** Four short steps, each beside a small picture of the control it describes. */
export function HowToGuide({ t, language, onToggleLanguage, onDone, doneLabel }: HowToGuideProps) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: t.guideAddTitle,
      body: t.guideAddBody,
      art: (
        <>
          <div className="guide-row">
            <FileText size={20} />
            <span>{t.guideSamplePaper}</span>
            <Paperclip size={17} />
          </div>
          <span className="guide-fab">
            <Plus size={30} />
          </span>
        </>
      ),
    },
    {
      title: t.guideFindTitle,
      body: t.guideFindBody,
      art: (
        <>
          <div className="guide-row">
            <Search size={19} />
            <span>{t.searchPlaceholder}</span>
          </div>
          <div className="guide-row">
            <span className="number-value">••••-1234</span>
            <span className="guide-btn light">
              <Eye size={17} />
            </span>
            <span className="guide-btn">
              <Copy size={15} />
              {t.copy}
            </span>
          </div>
        </>
      ),
    },
    {
      title: t.guideBillsTitle,
      body: t.guideBillsBody,
      art: (
        <>
          <span className="guide-pill">
            <BellRing size={18} />
            {t.navAlerts}
          </span>
          <div className="guide-row">
            <ReceiptText size={20} />
            <span>{t.guideSampleBill}</span>
            <span className="guide-btn">
              <Check size={16} />
              {t.markPaidBtn}
            </span>
          </div>
        </>
      ),
    },
    {
      title: t.guideSafeTitle,
      body: t.guideSafeBody,
      art: (
        <>
          <div className="guide-row">
            <span className="number-value">MHDR-••••-••••</span>
          </div>
          <span className="guide-btn wide">
            <Download size={18} />
            {t.exportBackupBtn}
          </span>
        </>
      ),
    },
  ];

  const current = steps[step];
  const last = step === steps.length - 1;

  return (
    <section className="welcome-screen" id="how-to-guide" aria-labelledby="guide-title">
      <div className="welcome-top">
        <button id="btn-guide-skip" type="button" className="mini-action-btn" onClick={onDone}>
          {t.guideSkip}
        </button>
        <button type="button" className="lang-toggle" onClick={onToggleLanguage}>
          {language === 'en' ? 'አማርኛ' : 'English'}
        </button>
      </div>

      <div className="guide-step" key={step} aria-live="polite">
        <div className="guide-art" aria-hidden="true">
          {current.art}
        </div>
        <p className="field-hint">{t.guideProgress(step + 1, steps.length)}</p>
        <h1 id="guide-title" className="welcome-title" style={{ fontSize: '1.6rem' }}>
          {current.title}
        </h1>
        <p className="welcome-subtitle">{current.body}</p>
      </div>

      <div className="guide-actions">
        {step > 0 && (
          <button
            id="btn-guide-back"
            type="button"
            className="btn btn-secondary"
            onClick={() => setStep(step - 1)}
          >
            {t.back}
          </button>
        )}
        <button
          id="btn-guide-next"
          type="button"
          className="btn btn-primary"
          onClick={() => (last ? onDone() : setStep(step + 1))}
        >
          {last ? doneLabel : t.guideNext}
        </button>
      </div>
    </section>
  );
}
