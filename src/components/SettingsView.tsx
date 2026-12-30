import { CircleHelp, Copy, CreditCard, Download, Lock, Share2, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { allowBriefHide, cancelBriefHide } from '../lib/lockGuard';
import { canShareFile, downloadFile, shareFile } from '../lib/saveFile';
import { copyToClipboard } from '../lib/telegram';
import type {
  BackupPayload,
  EncryptedBackupEnvelope,
  MahderDocument,
  UiPrefs,
  VaultHeader,
} from '../types/document';
import type { Translations } from '../lib/i18n';
import {
  base64ToBytes,
  bytesToBase64,
  decryptBackup,
  encryptBackup,
} from '../lib/crypto';
import { loadAllDecryptedFiles } from '../lib/vaultStorage';
import { paymentRegistry } from '../modules/payments/registry';

interface SettingsViewProps {
  uiPrefs: UiPrefs;
  vaultHeader: VaultHeader;
  ownerScope: string;
  dek: CryptoKey;
  documents: MahderDocument[];
  t: Translations;
  onUpdateUiPrefs: (patch: Partial<UiPrefs>) => void;
  onUpdateVaultHeader: (patch: Partial<VaultHeader>) => void;
  onStartChangePasscode: () => void;
  onLockNow: () => void;
  onLoadSample: () => void;
  onClearSample: () => void;
  onRestoreBackup: (
    docs: MahderDocument[],
    files: Record<string, Uint8Array>,
    replace: boolean,
  ) => Promise<void>;
  onWipeVault: () => void;
  onOpenGuide: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  uiPrefs,
  vaultHeader,
  ownerScope,
  dek,
  documents,
  t,
  onUpdateUiPrefs,
  onUpdateVaultHeader,
  onStartChangePasscode,
  onLockNow,
  onLoadSample,
  onClearSample,
  onRestoreBackup,
  onWipeVault,
  onOpenGuide,
  onNotify,
}: SettingsViewProps) {
  const [backupModal, setBackupModal] = useState<'export' | 'import' | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [importFileText, setImportFileText] = useState<string | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [replaceOnImport, setReplaceOnImport] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [exported, setExported] = useState<{ file: File; text: string; missing: string[] } | null>(
    null,
  );
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const hasSamples = documents.some((d) => d.isSample);
  const paymentEnabled = paymentRegistry.isEnabled();

  const resetBackupModal = () => {
    setBackupModal(null);
    setPassphrase('');
    setConfirmPass('');
    setImportFileText(null);
    setImportFileName('');
    setExported(null);
    setBackupError(null);
    setBackupBusy(false);
  };

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.length < 8) {
      setBackupError(t.backupMinLength);
      return;
    }
    if (passphrase !== confirmPass) {
      setBackupError(t.backupMismatch);
      return;
    }
    setBackupBusy(true);
    setBackupError(null);
    try {
      const allFiles = documents.flatMap((d) => d.attachments);
      const rawFiles = await loadAllDecryptedFiles(
        ownerScope,
        dek,
        allFiles.map((a) => a.id),
      );
      const encodedFiles: Record<string, string> = {};
      for (const [id, bytes] of Object.entries(rawFiles)) {
        encodedFiles[id] = bytesToBase64(bytes);
      }

      const payload: BackupPayload = {
        format: 'mahder-backup',
        version: 2,
        exportedAt: new Date().toISOString(),
        documents,
        files: encodedFiles,
        settings: uiPrefs,
      };
      const encrypted = await encryptBackup(payload, passphrase);
      const stamp = new Date().toISOString().slice(0, 10);
      const text = JSON.stringify(encrypted);
      setPassphrase('');
      setConfirmPass('');
      setExported({
        file: new File([text], `mahder-backup-${stamp}.mahder.enc.txt`, { type: 'text/plain' }),
        text,
        missing: allFiles.filter((a) => !rawFiles[a.id]).map((a) => a.name),
      });
    } catch {
      setBackupError(t.saveFailed);
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFileText || !passphrase) {
      setBackupError(t.backupImportError);
      return;
    }
    setBackupBusy(true);
    setBackupError(null);
    try {
      const parsed = JSON.parse(importFileText.replace(/\s+/g, '')) as EncryptedBackupEnvelope;
      const decrypted = await decryptBackup(parsed, passphrase);
      const decodedFiles: Record<string, Uint8Array> = {};
      for (const [id, b64] of Object.entries(decrypted.files ?? {})) {
        decodedFiles[id] = base64ToBytes(b64);
      }
      await onRestoreBackup(decrypted.documents, decodedFiles, replaceOnImport);
      resetBackupModal();
      onNotify(t.backupImportSuccess(decrypted.documents.length));
    } catch {
      setBackupError(t.backupImportError);
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <section className="form-stack" id="settings-view">
      <h2 className="view-title">{t.settingsTitle}</h2>
      <button
        id="btn-open-guide"
        type="button"
        className="btn btn-secondary btn-full"
        onClick={onOpenGuide}
      >
        <CircleHelp size={18} />
        <span>{t.guideOpenBtn}</span>
      </button>

      {/* Vault Encryption & Security */}
      <div className="settings-group" id="settings-vault-security">
        <h3 className="section-heading">{t.sectionVaultSecurity}</h3>

        <div className="vault-status-banner">
          <Lock size={20} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t.vaultStatusTitle}</div>
            <div className="setting-desc">{t.vaultStatusDesc}</div>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-copy">
            <div className="setting-title">{t.autoLockLabel}</div>
          </div>
          <select
            id="set-autolock"
            className="select-input"
            style={{ width: 'auto', minHeight: 38, padding: '4px 10px', fontSize: '0.82rem' }}
            value={vaultHeader.autoLockMinutes}
            onChange={(e) =>
              onUpdateVaultHeader({
                autoLockMinutes: Number(e.target.value) as VaultHeader['autoLockMinutes'],
              })
            }
          >
            <option value={1}>{t.autoLockMin(1)}</option>
            <option value={3}>{t.autoLockMin(3)}</option>
            <option value={5}>{t.autoLockMin(5)}</option>
            <option value={0}>{t.autoLockOff}</option>
          </select>
        </div>

        <div className="settings-divider" />

        <div className="setting-row">
          <div className="setting-copy">
            <div className="setting-title">{t.lockOnHideLabel}</div>
            <div className="setting-desc">{t.lockOnHideHint}</div>
          </div>
          <button
            id="toggle-lock-on-hide"
            type="button"
            role="switch"
            aria-checked={vaultHeader.lockOnHide}
            className={`switch-btn ${vaultHeader.lockOnHide ? 'on' : ''}`}
            onClick={() => onUpdateVaultHeader({ lockOnHide: !vaultHeader.lockOnHide })}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="settings-divider" />

        <div className="setting-row">
          <div className="setting-copy">
            <div className="setting-title">{t.clipboardClearLabel}</div>
            <div className="setting-desc">{t.clipboardClearHint}</div>
          </div>
          <button
            id="toggle-clipboard-clear"
            type="button"
            role="switch"
            aria-checked={vaultHeader.clipboardClearSeconds === 30}
            className={`switch-btn ${vaultHeader.clipboardClearSeconds === 30 ? 'on' : ''}`}
            onClick={() =>
              onUpdateVaultHeader({
                clipboardClearSeconds: vaultHeader.clipboardClearSeconds === 30 ? 0 : 30,
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            id="btn-lock-now"
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={onLockNow}
          >
            {t.lockNowBtn}
          </button>
          <button
            id="btn-change-passcode"
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={onStartChangePasscode}
          >
            {t.changePasscodeBtn}
          </button>
        </div>
      </div>

      {/* Preferences */}
      <div className="settings-group">
        <h3 className="section-heading">{t.sectionPreferences}</h3>

        <div className="setting-row">
          <div className="setting-title">{t.languageLabel}</div>
          <div className="segmented-control">
            <button
              id="set-lang-am"
              type="button"
              className={`segmented-btn ${uiPrefs.language === 'am' ? 'active' : ''}`}
              onClick={() => onUpdateUiPrefs({ language: 'am' })}
            >
              አማ
            </button>
            <button
              id="set-lang-en"
              type="button"
              className={`segmented-btn ${uiPrefs.language === 'en' ? 'active' : ''}`}
              onClick={() => onUpdateUiPrefs({ language: 'en' })}
            >
              EN
            </button>
          </div>
        </div>

        <div className="settings-divider" />

        <div className="setting-row">
          <div className="setting-title">{t.calendarOrderLabel}</div>
          <select
            id="set-calendar-order"
            className="select-input"
            style={{ width: 'auto', minHeight: 38, padding: '4px 10px', fontSize: '0.82rem' }}
            value={uiPrefs.primaryCalendar}
            onChange={(e) =>
              onUpdateUiPrefs({
                primaryCalendar: e.target.value as UiPrefs['primaryCalendar'],
              })
            }
          >
            <option value="ethiopian">{t.calendarEthFirst}</option>
            <option value="gregorian">{t.calendarGregFirst}</option>
          </select>
        </div>

        <div className="settings-divider" />

        <div className="setting-row">
          <div className="setting-title">{t.themeLabel}</div>
          <div className="segmented-control">
            {(['auto', 'light', 'dark'] as const).map((themeMode) => (
              <button
                key={themeMode}
                id={`set-theme-${themeMode}`}
                type="button"
                className={`segmented-btn ${uiPrefs.theme === themeMode ? 'active' : ''}`}
                onClick={() => onUpdateUiPrefs({ theme: themeMode })}
              >
                {themeMode === 'auto'
                  ? t.themeAuto
                  : themeMode === 'light'
                    ? t.themeLight
                    : t.themeDark}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-divider" />

        <div className="setting-row">
          <div className="setting-copy">
            <div className="setting-title">{t.maskDefaultLabel}</div>
            <div className="setting-desc">{t.maskDefaultHint}</div>
          </div>
          <button
            id="toggle-mask-default"
            type="button"
            role="switch"
            aria-checked={uiPrefs.maskByDefault}
            className={`switch-btn ${uiPrefs.maskByDefault ? 'on' : ''}`}
            onClick={() => onUpdateUiPrefs({ maskByDefault: !uiPrefs.maskByDefault })}
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </div>

      {/* Optional Encrypted Backup */}
      <div className="settings-group" id="settings-backup-card">
        <div className="dual-date-header">
          <h3 className="section-heading">{t.sectionBackup}</h3>
          <span className="meta-badge">{t.backupOptionalBadge}</span>
        </div>
        <p className="setting-desc" style={{ margin: 0 }}>
          {t.backupHint}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            id="btn-open-export-backup"
            type="button"
            className="btn btn-secondary btn-full"
            onClick={() => setBackupModal('export')}
          >
            <Download size={17} />
            <span>{t.exportBackupBtn}</span>
          </button>
          <button
            id="btn-open-import-backup"
            type="button"
            className="btn btn-secondary btn-full"
            onClick={() => setBackupModal('import')}
          >
            <Upload size={17} />
            <span>{t.importBackupBtn}</span>
          </button>
        </div>
      </div>

      {/* Payment Modules Status (Dormant) */}
      <div className="settings-group" id="settings-payment-modules">
        <div className="dual-date-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="section-heading">{t.sectionPaymentModules}</h3>
          </div>
          <span className="meta-badge">{paymentEnabled ? 'Active' : t.paymentModulesInactive}</span>
        </div>
        <div className="setting-title">{t.paymentModulesTitle}</div>
        <p className="setting-desc" style={{ margin: 0 }}>
          {t.paymentModulesDesc}
        </p>
      </div>

      {/* Sample & Wipe */}
      <div className="settings-group">
        <h3 className="section-heading">{t.sectionSample}</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            id="btn-settings-load-sample"
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1, fontSize: '0.84rem' }}
            onClick={onLoadSample}
          >
            {t.loadSampleBtn}
          </button>
          {hasSamples && (
            <button
              id="btn-settings-clear-sample"
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1, fontSize: '0.84rem' }}
              onClick={onClearSample}
            >
              {t.clearSampleBtn}
            </button>
          )}
        </div>
        <button
          id="btn-wipe-vault"
          type="button"
          className="btn btn-danger btn-full"
          onClick={() => setConfirmClearAll(true)}
        >
          <Trash2 size={16} />
          <span>{t.wipeVaultBtn}</span>
        </button>
      </div>

      {/* About & Independence */}
      <div className="settings-group" id="about-independence-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={20} style={{ color: 'var(--accent-primary)' }} />
          <h3 className="section-heading" style={{ color: 'var(--ink-primary)' }}>
            {t.independentTitle}
          </h3>
        </div>
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
          {t.independentBody}
        </p>
        <p className="field-hint">{t.versionLabel}</p>
        <a
          className="text-btn accent"
          style={{ alignSelf: 'flex-start' }}
          href="https://github.com/mhreteabetesfayegrd-collab/mahder-miniapp"
          target="_blank"
          rel="noreferrer"
        >
          {t.sourceCodeLink}
        </a>
      </div>

      {backupModal && (
        <div className="sheet-backdrop centered" role="dialog" aria-modal="true">
          <div className="sheet-panel modal-card">
            <div className="sheet-header">
              <h2 className="sheet-title">
                {backupModal === 'export' ? t.exportBackupBtn : t.importBackupBtn}
              </h2>
              <button type="button" className="icon-btn" onClick={resetBackupModal} aria-label={t.close}>
                <X size={18} />
              </button>
            </div>
            <form
              className="sheet-body"
              onSubmit={backupModal === 'export' ? handleExport : handleImport}
              style={exported ? { display: 'none' } : undefined}
            >
              {backupModal === 'import' && (
                <div className="field-group">
                  <label htmlFor="backup-file-input" className="btn btn-secondary btn-full">
                    <Upload size={16} />
                    <span>{importFileName || t.selectFileLabel}</span>
                  </label>
                  <input
                    id="backup-file-input"
                    type="file"
                    className="sr-only-input"
                    onClick={() => allowBriefHide()}
                    onChange={(e) => {
                      cancelBriefHide();
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setImportFileName(file.name);
                      void file.text().then(setImportFileText);
                    }}
                  />
                  {!importFileName && (
                    <textarea
                      id="backup-paste-input"
                      className="text-area"
                      aria-label={t.pasteBackupLabel}
                      placeholder={t.pasteBackupLabel}
                      value={importFileText ?? ''}
                      onChange={(e) => setImportFileText(e.target.value || null)}
                    />
                  )}
                </div>
              )}

              <div className="field-group">
                <label htmlFor="backup-passphrase" className="field-label">
                  {t.backupPassphraseLabel}
                </label>
                <input
                  id="backup-passphrase"
                  type="password"
                  className="text-input"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder={t.backupPassphrasePlaceholder}
                  required
                />
              </div>

              {backupModal === 'export' && (
                <div className="field-group">
                  <label htmlFor="backup-passphrase-confirm" className="field-label">
                    {t.backupConfirmLabel}
                  </label>
                  <input
                    id="backup-passphrase-confirm"
                    type="password"
                    className="text-input"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder={t.backupPassphrasePlaceholder}
                    required
                  />
                </div>
              )}

              {backupModal === 'import' && (
                <label className="checkbox-label" style={{ fontSize: '0.84rem' }}>
                  <input
                    type="checkbox"
                    checked={replaceOnImport}
                    onChange={(e) => setReplaceOnImport(e.target.checked)}
                  />
                  <span>{replaceOnImport ? t.backupReplaceOption : t.backupMergeOption}</span>
                </label>
              )}

              {backupError && <p className="field-error">{backupError}</p>}

              <button type="submit" className="btn btn-primary btn-full" disabled={backupBusy}>
                {backupModal === 'export' ? t.exportBackupBtn : t.importBackupBtn}
              </button>
            </form>
            {exported && (
              <div className="sheet-body form-stack" id="backup-ready">
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                  {t.backupReady}
                </p>
                {exported.missing.length > 0 && (
                  <p className="field-error">
                    {t.fileUnavailable}: {exported.missing.join(', ')}
                  </p>
                )}
                <button
                  id="btn-backup-save-file"
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => downloadFile(exported.file)}
                >
                  <Download size={17} />
                  <span>{t.saveFileBtn}</span>
                </button>
                {canShareFile(exported.file) && (
                  <button
                    id="btn-backup-share-file"
                    type="button"
                    className="btn btn-secondary btn-full"
                    onClick={() => void shareFile(exported.file)}
                  >
                    <Share2 size={17} />
                    <span>{t.shareFileBtn}</span>
                  </button>
                )}
                {/* Phone clipboards fail on very large text, so only offer this for small backups */}
                {exported.text.length < 500_000 && (
                  <>
                    <p className="field-hint">{t.backupCopyHint}</p>
                    <button
                      id="btn-backup-copy-text"
                      type="button"
                      className="btn btn-secondary btn-full"
                      onClick={() =>
                        void copyToClipboard(exported.text).then((ok) =>
                          onNotify(ok ? t.copiedText : t.copyFailed),
                        )
                      }
                    >
                      <Copy size={17} />
                      <span>{t.copyAsTextBtn}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmClearAll && (
        <div className="sheet-backdrop centered" role="dialog" aria-modal="true">
          <div className="sheet-panel modal-card">
            <div className="sheet-header">
              <h2 className="sheet-title">{t.confirmClearAllTitle}</h2>
            </div>
            <div className="sheet-body">
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                {t.confirmClearAllBody}
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmClearAll(false)}
                >
                  {t.cancel}
                </button>
                <button
                  id="btn-confirm-clear-all"
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setConfirmClearAll(false);
                    onWipeVault();
                  }}
                >
                  {t.deleteConfirmBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
