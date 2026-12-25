import { BellRing, FolderPlus, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_UI_PREFS,
  type ActiveTab,
  type DocumentCategory,
  type MahderDocument,
  type UiPrefs,
  type VaultHeader,
} from './types/document';
import { buildAlerts, computeAlertSummary, formatMoney, markObligationPaid } from './lib/alerts';
import { getTranslations } from './lib/i18n';
import {
  extractAllTags,
  queryDocuments,
  type QuickViewFilter,
  type SortOption,
} from './lib/queryEngine';
import { buildSampleDocuments } from './lib/sampleData';
import {
  bindTelegramBackButton,
  copyToClipboard,
  getTelegramColorScheme,
  getTelegramStartParam,
  getTelegramUser,
  getTelegramUserId,
  initTelegram,
  shareText,
  subscribeTelegramTheme,
  syncTelegramTheme,
  triggerHaptic,
} from './lib/telegram';
import { DOCUMENT_TEMPLATES } from './lib/templates';
import {
  deleteEncryptedDocument,
  deleteEncryptedFile,
  getOwnerScope,
  loadAllDecryptedDocuments,
  loadUiPrefs,
  loadVaultHeader,
  replaceAllEncryptedDocuments,
  saveEncryptedDocument,
  saveEncryptedFile,
  saveUiPrefs,
  saveVaultHeader,
  wipeVault,
} from './lib/vaultStorage';
import { AlertsView } from './components/AlertsView';
import { BottomNav } from './components/BottomNav';
import { DocumentCard } from './components/DocumentCard';
import { DocumentDetail } from './components/DocumentDetail';
import { DocumentForm, type StagedAttachment } from './components/DocumentForm';
import { Header } from './components/Header';
import { QrModal } from './components/QrModal';
import { SettingsView } from './components/SettingsView';
import { TemplatePickerSheet } from './components/TemplatePickerSheet';
import { Toast } from './components/Toast';
import { VaultSetupScreen } from './components/VaultSetupScreen';
import { VaultUnlockScreen } from './components/VaultUnlockScreen';

function resolveIsDark(themePref: UiPrefs['theme']): boolean {
  if (themePref === 'dark') return true;
  if (themePref === 'light') return false;
  const tgScheme = getTelegramColorScheme();
  if (tgScheme) return tgScheme === 'dark';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function App() {
  const telegramUser = useMemo(() => getTelegramUser(), []);
  const ownerScope = useMemo(() => getOwnerScope(getTelegramUserId()), []);

  const [hydrated, setHydrated] = useState(false);
  const [vaultHeader, setVaultHeader] = useState<VaultHeader | null>(null);
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [changingPasscode, setChangingPasscode] = useState(false);

  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(DEFAULT_UI_PREFS);
  const [isDark, setIsDark] = useState(false);

  // Decrypted documents exist strictly in RAM while unlocked
  const [documents, setDocuments] = useState<MahderDocument[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('folder');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'all'>('all');
  const [quickView, setQuickView] = useState<QuickViewFilter>('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>('relevance');

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [formState, setFormState] = useState<{
    mode: 'create' | 'edit';
    category: DocumentCategory;
    doc?: MahderDocument;
  } | null>(null);
  const [qrDoc, setQrDoc] = useState<MahderDocument | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const clipboardTimerRef = useRef<number | null>(null);
  const startParamConsumedRef = useRef(false);

  const t = useMemo(() => getTranslations(uiPrefs.language), [uiPrefs.language]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  /** Immediately wipes all decrypted data and DEK reference from React memory. */
  const lockVault = useCallback(() => {
    setDek(null);
    setDocuments([]);
    setSelectedDocId(null);
    setTemplatePickerOpen(false);
    setFormState(null);
    setQrDoc(null);
    setChangingPasscode(false);
    setSearchQuery('');
    if (clipboardTimerRef.current) {
      window.clearTimeout(clipboardTimerRef.current);
      clipboardTimerRef.current = null;
    }
  }, []);

  // Bootstrap Telegram SDK, UI preferences, and vault header (never decrypts before passcode)
  useEffect(() => {
    const cleanupTg = initTelegram();
    const prefs = loadUiPrefs();
    setUiPrefs(prefs);
    let mounted = true;
    void loadVaultHeader(ownerScope)
      .then((header) => {
        if (!mounted) return;
        setVaultHeader(header);
        setHydrated(true);
      })
      .catch(() => {
        if (mounted) setHydrated(true);
      });
    return () => {
      mounted = false;
      cleanupTg();
    };
  }, [ownerScope]);

  // Apply theme & language attributes and sync Telegram chrome
  useEffect(() => {
    const applyTheme = () => {
      const dark = resolveIsDark(uiPrefs.theme);
      setIsDark(dark);
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      document.documentElement.setAttribute('lang', uiPrefs.language);
      syncTelegramTheme(dark);
    };
    applyTheme();
    const unsubTg = subscribeTelegramTheme(applyTheme);
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onMq = () => applyTheme();
    mq?.addEventListener?.('change', onMq);
    return () => {
      unsubTg();
      mq?.removeEventListener?.('change', onMq);
    };
  }, [uiPrefs.theme, uiPrefs.language]);

  // Lock on tab/app hide when enabled
  useEffect(() => {
    if (!dek || !vaultHeader?.lockOnHide) return;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        lockVault();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [dek, vaultHeader?.lockOnHide, lockVault]);

  // Configurable inactivity auto-lock timer
  useEffect(() => {
    if (!dek || !vaultHeader || vaultHeader.autoLockMinutes === 0) return;
    const timeoutMs = vaultHeader.autoLockMinutes * 60_000;
    let timer = window.setTimeout(lockVault, timeoutMs);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, timeoutMs);
    };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];
    for (const ev of events) {
      window.addEventListener(ev, bump, { passive: true });
    }
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, bump);
      }
    };
  }, [dek, vaultHeader, lockVault]);

  // Native Telegram BackButton wiring
  useEffect(() => {
    const hasBack =
      Boolean(qrDoc) ||
      Boolean(formState) ||
      templatePickerOpen ||
      Boolean(selectedDocId) ||
      changingPasscode;
    return bindTelegramBackButton(hasBack, () => {
      if (qrDoc) setQrDoc(null);
      else if (formState) setFormState(null);
      else if (templatePickerOpen) setTemplatePickerOpen(false);
      else if (changingPasscode) setChangingPasscode(false);
      else if (selectedDocId) setSelectedDocId(null);
    });
  }, [qrDoc, formState, templatePickerOpen, selectedDocId, changingPasscode]);

  // Honor Telegram ?startapp= deep links once unlocked
  const applyStartParamOnce = useCallback(() => {
    if (startParamConsumedRef.current) return;
    startParamConsumedRef.current = true;
    const param = getTelegramStartParam();
    if (param === 'alerts') setActiveTab('alerts');
    else if (param === 'settings') setActiveTab('settings');
    else if (param === 'add') {
      setActiveTab('folder');
      setTemplatePickerOpen(true);
    }
  }, []);

  const updateUiPrefs = useCallback((patch: Partial<UiPrefs>) => {
    setUiPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveUiPrefs(next);
      return next;
    });
  }, []);

  const updateVaultHeader = useCallback(
    (patch: Partial<VaultHeader>) => {
      setVaultHeader((prev) => {
        if (!prev) return prev;
        const next: VaultHeader = { ...prev, ...patch, updatedAt: new Date().toISOString() };
        void saveVaultHeader(ownerScope, next);
        return next;
      });
    },
    [ownerScope],
  );

  const toggleLanguage = useCallback(() => {
    triggerHaptic('selection');
    updateUiPrefs({ language: uiPrefs.language === 'en' ? 'am' : 'en' });
  }, [uiPrefs.language, updateUiPrefs]);

  const handleCopy = useCallback(
    async (text: string) => {
      const ok = await copyToClipboard(text);
      if (!ok) return;
      triggerHaptic('success');
      if (vaultHeader?.clipboardClearSeconds === 30) {
        showToast(t.copiedWithAutoClear);
        if (clipboardTimerRef.current) window.clearTimeout(clipboardTimerRef.current);
        clipboardTimerRef.current = window.setTimeout(() => {
          void copyToClipboard('');
        }, 30_000);
      } else {
        showToast(t.copiedText);
      }
    },
    [showToast, t.copiedText, t.copiedWithAutoClear, vaultHeader?.clipboardClearSeconds],
  );

  const handleShare = useCallback(
    async (text: string, title: string) => {
      const result = await shareText(text, title);
      if (result === 'copied') showToast(t.shareUnavailable);
    },
    [showToast, t.shareUnavailable],
  );

  const handleVaultCreated = useCallback(
    async (result: { header: VaultHeader; dek: CryptoKey; loadSamples: boolean }) => {
      await saveVaultHeader(ownerScope, result.header);
      setVaultHeader(result.header);
      setDek(result.dek);
      if (result.loadSamples) {
        const samples = buildSampleDocuments(uiPrefs.language);
        await replaceAllEncryptedDocuments(ownerScope, result.dek, samples);
        setDocuments(samples);
      } else {
        setDocuments([]);
      }
      applyStartParamOnce();
    },
    [applyStartParamOnce, ownerScope, uiPrefs.language],
  );

  const handleUnlocked = useCallback(
    async (activeDek: CryptoKey, nextHeader: VaultHeader) => {
      await saveVaultHeader(ownerScope, nextHeader);
      const decryptedDocs = await loadAllDecryptedDocuments(ownerScope, activeDek);
      setVaultHeader(nextHeader);
      setDek(activeDek);
      setDocuments(decryptedDocs);
      applyStartParamOnce();
    },
    [applyStartParamOnce, ownerScope],
  );

  const handleFailedUnlock = useCallback(
    (nextHeader: VaultHeader) => {
      setVaultHeader(nextHeader);
      void saveVaultHeader(ownerScope, nextHeader);
    },
    [ownerScope],
  );

  const handleSaveDoc = useCallback(
    async (
      doc: MahderDocument,
      stagedFiles: StagedAttachment[],
      removedFileIds: string[],
    ) => {
      if (!dek) return;
      for (const sf of stagedFiles) {
        await saveEncryptedFile(ownerScope, dek, sf.meta.id, sf.bytes);
      }
      for (const id of removedFileIds) {
        await deleteEncryptedFile(ownerScope, id);
      }
      await saveEncryptedDocument(ownerScope, dek, doc);
      setDocuments((prev) => {
        const exists = prev.some((d) => d.id === doc.id);
        return exists ? prev.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...prev];
      });
      setFormState(null);
      setSelectedDocId(doc.id);
      setActiveTab('folder');
      triggerHaptic('success');
      showToast(t.documentSaved);
    },
    [dek, ownerScope, showToast, t.documentSaved],
  );

  const handleDeleteDoc = useCallback(
    async (doc: MahderDocument) => {
      const fileIds = (doc.attachments ?? []).map((a) => a.id);
      await deleteEncryptedDocument(ownerScope, doc.id, fileIds);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setSelectedDocId(null);
      triggerHaptic('warning');
      showToast(t.documentDeleted);
    },
    [ownerScope, showToast, t.documentDeleted],
  );

  const handleTogglePin = useCallback(
    async (doc: MahderDocument) => {
      if (!dek) return;
      const updated: MahderDocument = {
        ...doc,
        pinned: !doc.pinned,
        updatedAt: new Date().toISOString(),
      };
      await saveEncryptedDocument(ownerScope, dek, updated);
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      triggerHaptic('selection');
    },
    [dek, ownerScope],
  );

  const handleMarkPaid = useCallback(
    async (docId: string, obligationId: string, receiptRef?: string) => {
      if (!dek) return;
      const target = documents.find((d) => d.id === docId);
      if (!target) return;
      let rolled = false;
      const nextPayments = target.payments.map((p) => {
        if (p.id !== obligationId) return p;
        const updated = markObligationPaid(p, undefined, receiptRef);
        if (p.recurrence !== 'one_time') rolled = true;
        return updated;
      });
      const updatedDoc: MahderDocument = {
        ...target,
        payments: nextPayments,
        updatedAt: new Date().toISOString(),
      };
      await saveEncryptedDocument(ownerScope, dek, updatedDoc);
      setDocuments((prev) => prev.map((d) => (d.id === docId ? updatedDoc : d)));
      triggerHaptic('success');
      showToast(rolled ? t.markedPaidRolledToast : t.markedPaidToast);
    },
    [dek, documents, ownerScope, showToast, t.markedPaidRolledToast, t.markedPaidToast],
  );

  const handleLoadSample = useCallback(async () => {
    if (!dek) return;
    const samples = buildSampleDocuments(uiPrefs.language);
    const merged = [...samples, ...documents.filter((d) => !d.isSample)];
    await replaceAllEncryptedDocuments(ownerScope, dek, merged);
    setDocuments(merged);
    setActiveTab('folder');
    setSelectedDocId(null);
    triggerHaptic('success');
    showToast(t.sampleLoadedToast);
  }, [dek, documents, ownerScope, showToast, t.sampleLoadedToast, uiPrefs.language]);

  const handleClearSample = useCallback(async () => {
    if (!dek) return;
    const remaining = documents.filter((d) => !d.isSample);
    await replaceAllEncryptedDocuments(ownerScope, dek, remaining);
    setDocuments(remaining);
    if (selectedDocId?.startsWith('sample_')) setSelectedDocId(null);
    showToast(t.sampleClearedToast);
  }, [dek, documents, ownerScope, selectedDocId, showToast, t.sampleClearedToast]);

  const handleRestoreBackup = useCallback(
    async (
      incomingDocs: MahderDocument[],
      incomingFiles: Record<string, Uint8Array>,
      replace: boolean,
    ) => {
      if (!dek) return;
      for (const [id, bytes] of Object.entries(incomingFiles)) {
        await saveEncryptedFile(ownerScope, dek, id, bytes);
      }
      const nextDocs = replace
        ? incomingDocs
        : Array.from(
            new Map([...documents, ...incomingDocs].map((d) => [d.id, d])).values(),
          );
      await replaceAllEncryptedDocuments(ownerScope, dek, nextDocs);
      setDocuments(nextDocs);
    },
    [dek, documents, ownerScope],
  );

  const handleWipeVault = useCallback(async () => {
    await wipeVault(ownerScope);
    lockVault();
    setVaultHeader(null);
    showToast(t.dataClearedToast);
  }, [lockVault, ownerScope, showToast, t.dataClearedToast]);

  const alerts = useMemo(() => buildAlerts(documents), [documents]);
  const alertSummary = useMemo(() => computeAlertSummary(alerts), [alerts]);
  const allTags = useMemo(() => extractAllTags(documents), [documents]);

  const queryResults = useMemo(
    () =>
      queryDocuments(documents, {
        query: searchQuery,
        category: categoryFilter,
        quickView,
        tag: tagFilter,
        sort: sortOption,
      }),
    [documents, searchQuery, categoryFilter, quickView, tagFilter, sortOption],
  );

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? null,
    [documents, selectedDocId],
  );

  const pinnedResults = useMemo(
    () => (sortOption === 'relevance' ? queryResults.filter((r) => r.doc.pinned) : []),
    [queryResults, sortOption],
  );
  const regularResults = useMemo(
    () => (sortOption === 'relevance' ? queryResults.filter((r) => !r.doc.pinned) : queryResults),
    [queryResults, sortOption],
  );

  const hasSamples = useMemo(() => documents.some((d) => d.isSample), [documents]);

  if (!hydrated) {
    return (
      <div className="app-backdrop">
        <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.92rem' }}>Mahder · ማህደር</span>
        </div>
      </div>
    );
  }

  if (!vaultHeader) {
    return (
      <div className="app-backdrop">
        <div className="app-shell">
          <VaultSetupScreen
            t={t}
            language={uiPrefs.language}
            ownerScope={ownerScope}
            onToggleLanguage={toggleLanguage}
            onVaultCreated={(res) => void handleVaultCreated(res)}
          />
        </div>
      </div>
    );
  }

  if (!dek) {
    return (
      <div className="app-backdrop">
        <div className="app-shell">
          <VaultUnlockScreen
            mode="unlock"
            header={vaultHeader}
            t={t}
            onUnlocked={(nextDek, nextHeader) => void handleUnlocked(nextDek, nextHeader)}
            onFailedAttempt={handleFailedUnlock}
          />
        </div>
      </div>
    );
  }

  if (changingPasscode) {
    return (
      <div className="app-backdrop">
        <div className="app-shell">
          <VaultUnlockScreen
            mode="change"
            header={vaultHeader}
            t={t}
            onUnlocked={(nextDek, nextHeader) => {
              setDek(nextDek);
              setVaultHeader(nextHeader);
              void saveVaultHeader(ownerScope, nextHeader);
              setChangingPasscode(false);
              showToast(t.passcodeChangedToast);
            }}
            onFailedAttempt={handleFailedUnlock}
            onPasscodeChanged={(nextDek, nextHeader) => {
              setDek(nextDek);
              setVaultHeader(nextHeader);
              void saveVaultHeader(ownerScope, nextHeader);
              setChangingPasscode(false);
              showToast(t.passcodeChangedToast);
            }}
            onCancel={() => setChangingPasscode(false)}
          />
        </div>
      </div>
    );
  }

  const quickViewChips: Array<{ id: QuickViewFilter; label: string }> = [
    { id: 'all', label: t.qvAll },
    { id: 'action', label: t.qvAction },
    { id: 'unpaid', label: t.qvUnpaid },
    { id: 'expiring', label: t.qvExpiring },
    { id: 'files', label: t.qvFiles },
    { id: 'pinned', label: t.qvPinned },
  ];

  return (
    <div className="app-backdrop">
      <div className="app-shell">
        <Header
          t={t}
          language={uiPrefs.language}
          telegramUser={telegramUser}
          hasPin={true}
          onToggleLanguage={toggleLanguage}
          onLockNow={lockVault}
        />

        <main className="app-main">
          {activeTab === 'folder' && selectedDoc && (
            <DocumentDetail
              doc={selectedDoc}
              ownerScope={ownerScope}
              dek={dek}
              t={t}
              language={uiPrefs.language}
              primaryCalendar={uiPrefs.primaryCalendar}
              maskByDefault={uiPrefs.maskByDefault}
              isDark={isDark}
              onBack={() => setSelectedDocId(null)}
              onEdit={() =>
                setFormState({ mode: 'edit', category: selectedDoc.category, doc: selectedDoc })
              }
              onDelete={() => void handleDeleteDoc(selectedDoc)}
              onTogglePin={() => void handleTogglePin(selectedDoc)}
              onMarkPaid={(obId, ref) => void handleMarkPaid(selectedDoc.id, obId, ref)}
              onCopy={(txt) => void handleCopy(txt)}
              onShare={(txt, title) => void handleShare(txt, title)}
              onOpenQr={() => setQrDoc(selectedDoc)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'folder' && !selectedDoc && (
            <>
              <div className="independent-strip" id="home-independent-notice">
                <ShieldCheck size={15} />
                <span>{t.independentShort}</span>
              </div>

              {alertSummary.totalActionCount > 0 && (
                <div className="action-banner" id="home-action-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <BellRing size={20} style={{ color: 'var(--status-urgent)', flexShrink: 0 }} />
                    <div>
                      <div className="action-banner-title">
                        {t.actionBannerTitle(alertSummary.totalActionCount)}
                      </div>
                      {alertSummary.unpaidEtb30Days > 0 && (
                        <div className="action-banner-sub">
                          {t.actionBannerSub(
                            formatMoney(alertSummary.unpaidEtb30Days, 'ETB', uiPrefs.language),
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    id="btn-banner-open-alerts"
                    type="button"
                    className="mini-action-btn primary"
                    onClick={() => setActiveTab('alerts')}
                  >
                    {t.actionBannerCta}
                  </button>
                </div>
              )}

              <div className="search-box">
                <Search size={18} className="search-icon" aria-hidden="true" />
                <input
                  id="search-documents"
                  type="search"
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                />
                {searchQuery && (
                  <button
                    id="btn-clear-search"
                    type="button"
                    className="search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.clearSearch}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="query-hint-row">
                {['status:unpaid', 'has:file', 'year:2019'].map((token) => (
                  <button
                    key={token}
                    type="button"
                    className="query-shortcut-btn"
                    onClick={() =>
                      setSearchQuery((prev) =>
                        prev.includes(token) ? prev : `${prev ? `${prev} ` : ''}${token}`,
                      )
                    }
                  >
                    {token}
                  </button>
                ))}
                <select
                  id="sort-documents"
                  className="sort-select"
                  style={{ marginLeft: 'auto' }}
                  aria-label={t.sortLabel}
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as SortOption)}
                >
                  <option value="relevance">{t.sortRelevance}</option>
                  <option value="due_soon">{t.sortDueSoon}</option>
                  <option value="amount_desc">{t.sortAmountDesc}</option>
                  <option value="updated_desc">{t.sortUpdatedDesc}</option>
                  <option value="title_asc">{t.sortTitleAsc}</option>
                </select>
              </div>

              {/* Quick View Filter Chips */}
              <div className="chip-row" role="tablist" aria-label="Quick views">
                {quickViewChips.map((chip) => (
                  <button
                    key={chip.id}
                    id={`qv-${chip.id}`}
                    type="button"
                    role="tab"
                    aria-selected={quickView === chip.id}
                    className={`filter-chip ${quickView === chip.id ? 'active' : ''}`}
                    onClick={() => setQuickView(chip.id)}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Category Chips */}
              <div className="chip-row" role="tablist" aria-label="Document categories">
                <button
                  id="filter-all"
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === 'all'}
                  className={`filter-chip ${categoryFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('all')}
                >
                  {t.allCategories}
                </button>
                {DOCUMENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.category}
                    id={`filter-${tpl.category}`}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === tpl.category}
                    className={`filter-chip ${categoryFilter === tpl.category ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(tpl.category)}
                  >
                    {uiPrefs.language === 'am' ? tpl.nameAm : tpl.nameEn}
                  </button>
                ))}
              </div>

              {allTags.length > 0 && (
                <div className="tag-row" style={{ marginTop: -4 }}>
                  {allTags.map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      className={`tag-chip-btn ${tagFilter === tg ? 'active' : ''}`}
                      onClick={() => setTagFilter((prev) => (prev === tg ? null : tg))}
                    >
                      #{tg}
                    </button>
                  ))}
                </div>
              )}

              {hasSamples && (
                <div className="sample-banner" id="sample-data-banner">
                  <span>{t.clearSampleBanner}</span>
                  <button
                    id="btn-banner-clear-sample"
                    type="button"
                    onClick={() => void handleClearSample()}
                  >
                    {t.clearSampleAction}
                  </button>
                </div>
              )}

              {documents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <FolderPlus size={28} />
                  </div>
                  <h3>{t.emptyTitle}</h3>
                  <p>{t.emptyBody}</p>
                  <button
                    id="btn-empty-add"
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setTemplatePickerOpen(true)}
                  >
                    <Plus size={18} />
                    <span>{t.emptyAction}</span>
                  </button>
                </div>
              ) : queryResults.length === 0 ? (
                <div className="empty-state">
                  <h3>{t.noSearchTitle}</h3>
                  <p>{t.noSearchBody}</p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setQuickView('all');
                      setTagFilter(null);
                    }}
                  >
                    {t.clearSearch}
                  </button>
                </div>
              ) : (
                <>
                  {pinnedResults.length > 0 && (
                    <div className="doc-list">
                      <h2 className="section-heading">{t.pinnedSection}</h2>
                      {pinnedResults.map((res) => (
                        <DocumentCard
                          key={res.doc.id}
                          doc={res.doc}
                          matchReason={res.matchReason}
                          t={t}
                          language={uiPrefs.language}
                          primaryCalendar={uiPrefs.primaryCalendar}
                          maskByDefault={uiPrefs.maskByDefault}
                          isDark={isDark}
                          onOpen={(d) => setSelectedDocId(d.id)}
                          onCopy={(txt) => void handleCopy(txt)}
                        />
                      ))}
                    </div>
                  )}

                  {regularResults.length > 0 && (
                    <div className="doc-list">
                      <div className="page-header-inline">
                        <h2 className="section-heading">{t.allSection}</h2>
                        <span className="field-hint">
                          {queryResults.length === 1
                            ? t.docCountSingle
                            : `${queryResults.length} ${t.docCountPlural}`}
                        </span>
                      </div>
                      {regularResults.map((res) => (
                        <DocumentCard
                          key={res.doc.id}
                          doc={res.doc}
                          matchReason={res.matchReason}
                          t={t}
                          language={uiPrefs.language}
                          primaryCalendar={uiPrefs.primaryCalendar}
                          maskByDefault={uiPrefs.maskByDefault}
                          isDark={isDark}
                          onOpen={(d) => setSelectedDocId(d.id)}
                          onCopy={(txt) => void handleCopy(txt)}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'alerts' && (
            <AlertsView
              documents={documents}
              t={t}
              language={uiPrefs.language}
              primaryCalendar={uiPrefs.primaryCalendar}
              onOpenDoc={(docId) => {
                setSelectedDocId(docId);
                setActiveTab('folder');
              }}
              onMarkPaid={(docId, obId) => void handleMarkPaid(docId, obId)}
              onCopySummary={(text) => {
                void copyToClipboard(text).then((ok) => {
                  if (ok) {
                    triggerHaptic('success');
                    showToast(t.summaryCopied);
                  }
                });
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              uiPrefs={uiPrefs}
              vaultHeader={vaultHeader}
              ownerScope={ownerScope}
              dek={dek}
              documents={documents}
              t={t}
              onUpdateUiPrefs={updateUiPrefs}
              onUpdateVaultHeader={updateVaultHeader}
              onStartChangePasscode={() => setChangingPasscode(true)}
              onLockNow={lockVault}
              onLoadSample={() => void handleLoadSample()}
              onClearSample={() => void handleClearSample()}
              onRestoreBackup={handleRestoreBackup}
              onWipeVault={() => void handleWipeVault()}
              onNotify={showToast}
            />
          )}
        </main>

        {activeTab === 'folder' && !selectedDoc && (
          <button
            id="btn-fab-add"
            type="button"
            className="fab-add"
            onClick={() => setTemplatePickerOpen(true)}
            aria-label={t.addDocument}
          >
            <Plus size={19} strokeWidth={2.4} />
            <span>{t.addDocument}</span>
          </button>
        )}

        <BottomNav
          t={t}
          activeTab={activeTab}
          actionCount={alertSummary.totalActionCount}
          onSelect={(tab) => {
            setActiveTab(tab);
            if (tab !== 'folder') setSelectedDocId(null);
          }}
        />

        {templatePickerOpen && (
          <TemplatePickerSheet
            t={t}
            language={uiPrefs.language}
            isDark={isDark}
            onClose={() => setTemplatePickerOpen(false)}
            onSelect={(category) => {
              setTemplatePickerOpen(false);
              setFormState({ mode: 'create', category });
            }}
          />
        )}

        {formState && (
          <DocumentForm
            mode={formState.mode}
            initialCategory={formState.category}
            existingDoc={formState.doc}
            language={uiPrefs.language}
            primaryCalendar={uiPrefs.primaryCalendar}
            t={t}
            onSave={(doc, staged, removed) => void handleSaveDoc(doc, staged, removed)}
            onClose={() => setFormState(null)}
          />
        )}

        {qrDoc && (
          <QrModal
            title={qrDoc.title}
            value={qrDoc.primaryNumber}
            t={t}
            onCopy={(txt) => void handleCopy(txt)}
            onClose={() => setQrDoc(null)}
          />
        )}

        <Toast message={toast} />
      </div>
    </div>
  );
}

export default App;
