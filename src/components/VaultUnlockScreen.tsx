import { Delete, KeyRound, Lock } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import type { PasscodeKind, VaultHeader } from '../types/document';
import type { Translations } from '../lib/i18n';
import {
  resetPasscodeWithRecoveryKey,
  rotatePasscode,
  unlockWithPasscode,
} from '../lib/crypto';
import { recordFailedUnlock, resetFailedUnlock } from '../lib/vaultStorage';
import { triggerHaptic } from '../lib/telegram';

export type UnlockScreenMode = 'unlock' | 'change';

interface VaultUnlockScreenProps {
  mode: UnlockScreenMode;
  header: VaultHeader;
  t: Translations;
  onUnlocked: (dek: CryptoKey, nextHeader: VaultHeader) => void;
  onFailedAttempt: (nextHeader: VaultHeader) => void;
  onPasscodeChanged?: (dek: CryptoKey, nextHeader: VaultHeader) => void;
  onCancel?: () => void;
}

export function VaultUnlockScreen({
  mode,
  header,
  t,
  onUnlocked,
  onFailedAttempt,
  onPasscodeChanged,
  onCancel,
}: VaultUnlockScreenProps) {
  const [subMode, setSubMode] = useState<'main' | 'recover'>('main');
  const [pinDigits, setPinDigits] = useState('');
  const [phrase, setPhrase] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [newKind, setNewKind] = useState<PasscodeKind>(header.passcodeKind);
  const [newSecret, setNewSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const remainingLockSecs = Math.max(0, Math.ceil((header.lockoutUntilMs - nowMs) / 1000));
  const isLockedOut = remainingLockSecs > 0;

  useEffect(() => {
    if (!isLockedOut) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [isLockedOut]);

  const flashError = (msg: string) => {
    setError(msg);
    setShake(true);
    triggerHaptic('error');
    setTimeout(() => {
      setShake(false);
      setPinDigits('');
    }, 340);
  };

  const attemptUnlock = async (candidate: string) => {
    if (isLockedOut || busy) return;
    setBusy(true);
    setError(null);
    try {
      const dek = await unlockWithPasscode(header, candidate);
      triggerHaptic('success');
      const cleaned = resetFailedUnlock(header);
      onUnlocked(dek, cleaned);
    } catch {
      const updated = recordFailedUnlock(header);
      onFailedAttempt(updated);
      const secs = Math.max(0, Math.ceil((updated.lockoutUntilMs - Date.now()) / 1000));
      flashError(secs > 0 ? t.unlockLockout(secs) : t.unlockWrong);
    } finally {
      setBusy(false);
    }
  };

  const pressDigit = (d: string) => {
    if (busy || isLockedOut || pinDigits.length >= 6) return;
    triggerHaptic('selection');
    setError(null);
    const next = pinDigits + d;
    setPinDigits(next);
    if (next.length === 6) {
      void attemptUnlock(next);
    }
  };

  // Physical keyboards (Telegram Desktop / Web)
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/^[0-9]$/.test(e.key)) pressDigit(e.key);
    else if (e.key === 'Backspace') setPinDigits((prev) => prev.slice(0, -1));
  });
  const keypadActive = mode === 'unlock' && subMode === 'main' && header.passcodeKind === 'pin6';
  useEffect(() => {
    if (!keypadActive) return;
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [keypadActive]);

  const handleRecoveryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newKind === 'pin6' && !/^\d{6}$/.test(newSecret)) {
      setError(t.pin6Invalid);
      return;
    }
    if (newKind === 'passphrase' && newSecret.length < 8) {
      setError(t.phraseInvalid);
      return;
    }
    if (newSecret !== confirmSecret) {
      setError(t.passcodeMismatch);
      return;
    }
    setBusy(true);
    try {
      const res = await resetPasscodeWithRecoveryKey(header, recoveryInput, newSecret, newKind);
      triggerHaptic('success');
      if (onPasscodeChanged) {
        onPasscodeChanged(res.dek, res.header);
      } else {
        onUnlocked(res.dek, res.header);
      }
    } catch {
      flashError(t.recoveryResetInvalid);
    } finally {
      setBusy(false);
    }
  };

  const handleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newKind === 'pin6' && !/^\d{6}$/.test(newSecret)) {
      setError(t.pin6Invalid);
      return;
    }
    if (newKind === 'passphrase' && newSecret.length < 8) {
      setError(t.phraseInvalid);
      return;
    }
    if (newSecret !== confirmSecret) {
      setError(t.passcodeMismatch);
      return;
    }
    setBusy(true);
    try {
      const res = await rotatePasscode(header, phrase, newSecret, newKind);
      triggerHaptic('success');
      onPasscodeChanged?.(res.dek, res.header);
    } catch {
      flashError(t.unlockWrong);
    } finally {
      setBusy(false);
    }
  };

  if (subMode === 'recover') {
    return (
      <section className="welcome-screen" id="vault-recovery-screen">
        <div>
          <button type="button" className="mini-action-btn" onClick={() => setSubMode('main')}>
            {t.back}
          </button>

          <div className="welcome-hero" style={{ marginTop: 18 }}>
            <div className="welcome-point-icon" style={{ width: 46, height: 46, borderRadius: 14 }}>
              <KeyRound size={22} />
            </div>
            <h2 className="view-title">{t.recoveryResetTitle}</h2>
            <p className="welcome-subtitle">{t.recoveryResetSubtitle}</p>
          </div>

          <form className="form-stack" style={{ marginTop: 16 }} onSubmit={handleRecoveryReset}>
            <div className="field-group">
              <label htmlFor="recover-key-input" className="field-label">
                {t.recoveryKeyLabel}
              </label>
              <input
                id="recover-key-input"
                type="text"
                className="text-input mono"
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
                placeholder={t.recoveryKeyPlaceholder}
                required
              />
            </div>

            <div className="segmented-control" style={{ width: '100%' }}>
              <button
                type="button"
                className={`segmented-btn ${newKind === 'pin6' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setNewKind('pin6');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
              >
                {t.passcodeModePin6}
              </button>
              <button
                type="button"
                className={`segmented-btn ${newKind === 'passphrase' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setNewKind('passphrase');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
              >
                {t.passcodeModePhrase}
              </button>
            </div>

            <div className="field-group">
              <label htmlFor="recover-new-secret" className="field-label">
                {t.newPasscodeLabel}
              </label>
              <input
                id="recover-new-secret"
                type="password"
                inputMode={newKind === 'pin6' ? 'numeric' : 'text'}
                className="text-input mono"
                value={newSecret}
                onChange={(e) =>
                  setNewSecret(
                    newKind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
                  )
                }
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="recover-confirm-secret" className="field-label">
                {newKind === 'pin6' ? t.pin6ConfirmLabel : t.phraseConfirmLabel}
              </label>
              <input
                id="recover-confirm-secret"
                type="password"
                inputMode={newKind === 'pin6' ? 'numeric' : 'text'}
                className="text-input mono"
                value={confirmSecret}
                onChange={(e) =>
                  setConfirmSecret(
                    newKind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
                  )
                }
                required
              />
            </div>

            {error && <p className="field-error">{error}</p>}

            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {t.recoveryResetBtn}
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (mode === 'change') {
    return (
      <section className="welcome-screen" id="vault-change-screen">
        <div>
          <button type="button" className="mini-action-btn" onClick={onCancel}>
            {t.cancel}
          </button>

          <div className="welcome-hero" style={{ marginTop: 18 }}>
            <h2 className="view-title">{t.changePasscodeTitle}</h2>
          </div>

          <form className="form-stack" style={{ marginTop: 16 }} onSubmit={handleChangeSubmit}>
            <div className="field-group">
              <label htmlFor="change-current" className="field-label">
                {t.currentPasscodeLabel}
              </label>
              <input
                id="change-current"
                type="password"
                className="text-input mono"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                required
              />
            </div>

            <div className="segmented-control" style={{ width: '100%' }}>
              <button
                type="button"
                className={`segmented-btn ${newKind === 'pin6' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setNewKind('pin6');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
              >
                {t.passcodeModePin6}
              </button>
              <button
                type="button"
                className={`segmented-btn ${newKind === 'passphrase' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setNewKind('passphrase');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
              >
                {t.passcodeModePhrase}
              </button>
            </div>

            <div className="field-group">
              <label htmlFor="change-new" className="field-label">
                {t.newPasscodeLabel}
              </label>
              <input
                id="change-new"
                type="password"
                inputMode={newKind === 'pin6' ? 'numeric' : 'text'}
                className="text-input mono"
                value={newSecret}
                onChange={(e) =>
                  setNewSecret(
                    newKind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
                  )
                }
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="change-confirm" className="field-label">
                {newKind === 'pin6' ? t.pin6ConfirmLabel : t.phraseConfirmLabel}
              </label>
              <input
                id="change-confirm"
                type="password"
                inputMode={newKind === 'pin6' ? 'numeric' : 'text'}
                className="text-input mono"
                value={confirmSecret}
                onChange={(e) =>
                  setConfirmSecret(
                    newKind === 'pin6' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
                  )
                }
                required
              />
            </div>

            {error && <p className="field-error">{error}</p>}

            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {t.save}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <div className="pin-screen" id="vault-unlock-screen" role="dialog" aria-modal="true">
      <div style={{ marginTop: 12 }}>
        <div
          className="brand-mark"
          style={{ width: 52, height: 52, margin: '0 auto 14px', borderRadius: 16 }}
        >
          <Lock size={24} />
        </div>
        <h2 style={{ margin: 0, fontSize: '1.28rem' }}>{t.unlockTitle}</h2>
        <p style={{ margin: '6px auto 0', fontSize: '0.88rem', color: 'var(--ink-secondary)', maxWidth: 290 }}>
          {header.passcodeKind === 'pin6' ? t.unlockSubtitlePin6 : t.unlockSubtitlePhrase}
        </p>

        {header.passcodeKind === 'pin6' ? (
          <div className={`pin-dots ${shake ? 'shake' : ''}`} aria-label={`${pinDigits.length} of 6 digits entered`}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`pin-dot ${i < pinDigits.length ? 'filled' : ''}`} />
            ))}
          </div>
        ) : (
          <form
            className="form-stack"
            style={{ width: '100%', maxWidth: 300, margin: '20px auto 0' }}
            onSubmit={(e) => {
              e.preventDefault();
              void attemptUnlock(phrase);
            }}
          >
            <input
              id="unlock-passphrase-input"
              type="password"
              className="text-input mono"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              disabled={busy || isLockedOut}
              required
            />
            <button
              id="btn-unlock-submit"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={busy || isLockedOut}
            >
              {t.unlockBtn}
            </button>
          </form>
        )}

        <div style={{ minHeight: 24, marginTop: 8 }}>
          {isLockedOut ? (
            <p className="field-error">{t.unlockLockout(remainingLockSecs)}</p>
          ) : (
            error && <p className="field-error">{error}</p>
          )}
        </div>
      </div>

      {header.passcodeKind === 'pin6' && (
        <div className="pin-keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              id={`pin-key-${digit}`}
              type="button"
              className="pin-key"
              onClick={() => pressDigit(digit)}
              disabled={busy || isLockedOut}
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            id="pin-key-0"
            type="button"
            className="pin-key"
            onClick={() => pressDigit('0')}
            disabled={busy || isLockedOut}
          >
            0
          </button>
          <button
            id="pin-key-back"
            type="button"
            className="pin-key ghost"
            onClick={() => setPinDigits((prev) => prev.slice(0, -1))}
            aria-label="Backspace"
            disabled={busy || isLockedOut}
          >
            <Delete size={22} />
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
        <button
          id="btn-forgot-passcode"
          type="button"
          className="text-btn accent"
          onClick={() => {
            setError(null);
            setSubMode('recover');
          }}
        >
          {t.forgotPasscodeLink}
        </button>
        <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{t.independentShort}</div>
      </div>
    </div>
  );
}
