import {
  CalendarRange,
  Check,
  Copy,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Language, PasscodeKind, VaultHeader } from '../types/document';
import type { Translations } from '../lib/i18n';
import { createVaultHeader } from '../lib/crypto';
import { copyToClipboard, setTelegramClosingConfirmation, triggerHaptic } from '../lib/telegram';
import { MahderLogoMark } from './Header';
import { HowToGuide } from './HowToGuide';
import { IntroVideo } from './IntroVideo';
import { TibebRule } from './TibebRule';

interface VaultSetupScreenProps {
  t: Translations;
  language: Language;
  ownerScope: string;
  onToggleLanguage: () => void;
  onVaultCreated: (result: {
    header: VaultHeader;
    dek: CryptoKey;
    loadSamples: boolean;
  }) => void;
}

export function VaultSetupScreen({
  t,
  language,
  ownerScope,
  onToggleLanguage,
  onVaultCreated,
}: VaultSetupScreenProps) {
  const [step, setStep] = useState<'video' | 'intro' | 'guide' | 'passcode' | 'recovery'>('video');
  const [kind, setKind] = useState<PasscodeKind>('pin6');
  const [secret, setSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [created, setCreated] = useState<{
    header: VaultHeader;
    dek: CryptoKey;
    recoveryKey: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [loadSamples, setLoadSamples] = useState(true);

  // Protect the user from accidentally closing Telegram before copying their Recovery Key
  useEffect(() => {
    setTelegramClosingConfirmation(step === 'recovery');
    return () => setTelegramClosingConfirmation(false);
  }, [step]);

  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (kind === 'pin6') {
      if (!/^\d{6}$/.test(secret)) {
        setError(t.pin6Invalid);
        return;
      }
    } else if (secret.length < 8) {
      setError(t.phraseInvalid);
      return;
    }

    if (secret !== confirmSecret) {
      setError(t.passcodeMismatch);
      return;
    }

    setBusy(true);
    try {
      const result = await createVaultHeader(secret, kind, ownerScope);
      setCreated(result);
      setSecret('');
      setConfirmSecret('');
      setStep('recovery');
      triggerHaptic('success');
    } catch {
      setError('Could not initialize encryption on this device.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRecovery = async () => {
    if (!created) return;
    const ok = await copyToClipboard(created.recoveryKey);
    if (ok) {
      setCopiedKey(true);
      triggerHaptic('success');
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  if (step === 'video') {
    return (
      <IntroVideo
        t={t}
        language={language}
        onToggleLanguage={onToggleLanguage}
        onContinue={() => setStep('intro')}
      />
    );
  }

  if (step === 'intro') {
    return (
      <section className="welcome-screen" aria-labelledby="setup-heading">
        <div>
          <div className="welcome-top">
            <div className="brand-group">
              <div className="brand-mark" aria-hidden="true">
                <MahderLogoMark size={22} />
              </div>
              <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {t.appName} ·{' '}
                <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>{t.appNameAlt}</span>
              </span>
            </div>

            <button
              id="btn-setup-lang"
              type="button"
              className="lang-toggle"
              onClick={onToggleLanguage}
            >
              {language === 'en' ? 'አማርኛ' : 'English'}
            </button>
          </div>

          <div style={{ marginTop: 16, marginBottom: 16 }}>
            <TibebRule />
          </div>

          <div className="welcome-hero">
            <h1 id="setup-heading" className="welcome-title">
              {t.setupTitle}
            </h1>
            <p className="welcome-subtitle">{t.setupSubtitle}</p>
          </div>

          <div className="welcome-points">
            <div className="welcome-point">
              <div className="welcome-point-icon">
                <Lock size={20} strokeWidth={1.85} />
              </div>
              <div>
                <h3>{t.setupPoint1Title}</h3>
                <p>{t.setupPoint1Body}</p>
              </div>
            </div>

            <div className="welcome-point">
              <div className="welcome-point-icon">
                <CalendarRange size={20} strokeWidth={1.85} />
              </div>
              <div>
                <h3>{t.setupPoint2Title}</h3>
                <p>{t.setupPoint2Body}</p>
              </div>
            </div>

            <div className="welcome-point">
              <div className="welcome-point-icon">
                <ShieldCheck size={20} strokeWidth={1.85} />
              </div>
              <div>
                <h3>{t.setupPoint3Title}</h3>
                <p>{t.setupPoint3Body}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="welcome-actions">
          <button
            id="btn-setup-continue"
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => setStep('guide')}
          >
            {t.setupStartBtn}
          </button>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '0.75rem',
              textAlign: 'center',
              color: 'var(--ink-muted)',
            }}
          >
            {t.independentShort}
          </p>
        </div>
      </section>
    );
  }

  if (step === 'guide') {
    return (
      <HowToGuide
        t={t}
        language={language}
        onToggleLanguage={onToggleLanguage}
        onDone={() => setStep('passcode')}
        doneLabel={t.setupContinueBtn}
      />
    );
  }

  if (step === 'passcode') {
    return (
      <section className="welcome-screen" aria-labelledby="setup-step2-heading">
        <div>
          <div className="welcome-top">
            <button
              type="button"
              className="mini-action-btn"
              onClick={() => setStep('intro')}
            >
              {t.back}
            </button>
            <button
              id="btn-setup-lang-2"
              type="button"
              className="lang-toggle"
              onClick={onToggleLanguage}
            >
              {language === 'en' ? 'አማ' : 'EN'}
            </button>
          </div>

          <div className="welcome-hero" style={{ marginTop: 22 }}>
            <h1 id="setup-step2-heading" className="welcome-title" style={{ fontSize: '1.52rem' }}>
              {t.setupStep2Title}
            </h1>
            <p className="welcome-subtitle">{t.setupStep2Subtitle}</p>
          </div>

          <form className="form-stack" style={{ marginTop: 18 }} onSubmit={handleCreateVault}>
            <div className="segmented-control" style={{ width: '100%' }}>
              <button
                id="mode-pin6"
                type="button"
                className={`segmented-btn ${kind === 'pin6' ? 'active' : ''}`}
                style={{ flex: 1, minHeight: 38 }}
                onClick={() => {
                  setKind('pin6');
                  setSecret('');
                  setConfirmSecret('');
                  setError(null);
                }}
              >
                {t.passcodeModePin6}
              </button>
              <button
                id="mode-passphrase"
                type="button"
                className={`segmented-btn ${kind === 'passphrase' ? 'active' : ''}`}
                style={{ flex: 1, minHeight: 38 }}
                onClick={() => {
                  setKind('passphrase');
                  setSecret('');
                  setConfirmSecret('');
                  setError(null);
                }}
              >
                {t.passcodeModePhrase}
              </button>
            </div>

            <div className="field-group">
              <label htmlFor="setup-secret" className="field-label">
                {kind === 'pin6' ? t.pin6Label : t.phraseLabel}
              </label>
              <input
                id="setup-secret"
                type="password"
                inputMode={kind === 'pin6' ? 'numeric' : 'text'}
                maxLength={kind === 'pin6' ? 6 : undefined}
                className="text-input mono"
                placeholder={kind === 'pin6' ? '••••••' : t.phrasePlaceholder}
                value={secret}
                onChange={(e) => {
                  const val = kind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value;
                  setSecret(val);
                  setError(null);
                }}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="setup-secret-confirm" className="field-label">
                {kind === 'pin6' ? t.pin6ConfirmLabel : t.phraseConfirmLabel}
              </label>
              <input
                id="setup-secret-confirm"
                type="password"
                inputMode={kind === 'pin6' ? 'numeric' : 'text'}
                maxLength={kind === 'pin6' ? 6 : undefined}
                className="text-input mono"
                placeholder={kind === 'pin6' ? '••••••' : t.phrasePlaceholder}
                value={confirmSecret}
                onChange={(e) => {
                  const val = kind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value;
                  setConfirmSecret(val);
                  setError(null);
                }}
                autoComplete="new-password"
                required
              />
            </div>

            {error && <p className="field-error">{error}</p>}

            <button
              id="btn-create-vault"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={busy}
            >
              {busy ? t.creatingVault : t.setupContinueBtn}
            </button>
          </form>
        </div>

        <p style={{ margin: 0, fontSize: '0.75rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
          {t.independentShort}
        </p>
      </section>
    );
  }

  return (
    <section className="welcome-screen" aria-labelledby="recovery-heading">
      <div>
        <div className="welcome-hero" style={{ marginTop: 4 }}>
          <div className="welcome-point-icon" style={{ width: 46, height: 46, borderRadius: 14 }}>
            <KeyRound size={22} />
          </div>
          <h1 id="recovery-heading" className="welcome-title" style={{ fontSize: '1.52rem' }}>
            {t.recoveryTitle}
          </h1>
          <p className="welcome-subtitle">{t.recoverySubtitle}</p>
        </div>

        {created && (
          <div className="recovery-card" style={{ marginTop: 16 }}>
            <div id="recovery-key-display" className="recovery-key-text">
              {created.recoveryKey}
            </div>
            <button
              id="btn-copy-recovery"
              type="button"
              className="btn btn-secondary btn-full"
              onClick={handleCopyRecovery}
            >
              {copiedKey ? <Check size={17} /> : <Copy size={17} />}
              <span>{copiedKey ? t.recoveryCopied : t.recoveryCopyBtn}</span>
            </button>
          </div>
        )}

        <div className="independent-strip" style={{ marginTop: 14 }}>
          <ShieldCheck size={16} />
          <span>{t.recoveryWarning}</span>
        </div>

        <div className="form-stack" style={{ marginTop: 16, gap: 12 }}>
          <label className="checkbox-label" style={{ fontSize: '0.88rem' }}>
            <input
              id="checkbox-recovery-saved"
              type="checkbox"
              checked={savedConfirmed}
              onChange={(e) => setSavedConfirmed(e.target.checked)}
            />
            <span>{t.recoverySavedCheckbox}</span>
          </label>

          <label className="checkbox-label" style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            <input
              id="checkbox-load-samples"
              type="checkbox"
              checked={loadSamples}
              onChange={(e) => setLoadSamples(e.target.checked)}
            />
            <span>{t.recoveryLoadSampleCheckbox}</span>
          </label>
        </div>
      </div>

      <button
        id="btn-finish-setup"
        type="button"
        className="btn btn-primary btn-full"
        disabled={!savedConfirmed || !created}
        onClick={() => {
          if (!created) return;
          onVaultCreated({
            header: created.header,
            dek: created.dek,
            loadSamples,
          });
        }}
      >
        {t.recoveryFinishBtn}
      </button>
    </section>
  );
}
