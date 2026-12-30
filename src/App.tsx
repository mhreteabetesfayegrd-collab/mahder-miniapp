import { BellRing, FolderPlus, Plus, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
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
import { planRestore } from './lib/backupMerge';
import { consumeBriefHide } from './lib/lockGuard';
import { buildSampleDocuments } from './lib/sampleData';
import {
  bindTelegramBackButton,
  copyToClipboard,
  getTelegramColorScheme,
  getTelegramStartParam,
  getTelegramUser,
  getTelegramUserId,
  initTelegram,
  setTelegramClosingConfirmation,
  setTelegramVerticalSwipes,
  shareText,
  subscribeTelegramTheme,
  syncTelegramTheme,
  triggerHaptic,
} from './lib/telegram';
import { DOCUMENT_TEMPLATES } from './lib/templates';
import {
  applyVaultChange,
  getOwnerScope,
  loadAllDecryptedDocuments,
  loadUiPrefs,
  loadVaultHeader,
  saveUiPrefs,
  saveVaultHeader,
  wipeVault,
} from './lib/vaultStorage';
import { getTodayIso, isoToEthiopian } from './lib/ethiopianCalendar';
import { AlertsView } from './components/AlertsView';
import { BottomNav } from './components/BottomNav';
import { DocumentCard } from './components/DocumentCard';
import { DocumentDetail } from './components/DocumentDetail';
import { DocumentForm, type StagedAttachment } from './components/DocumentForm';
import { Header } from './components/Header';
import { HowToGuide } from './components/HowToGuide';
import { IntroVideo } from './components/IntroVideo';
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
  const [storageFailed, setStorageFailed] = useState(false);
  const [vaultHeader, setVaultHeader] = useState<VaultHeader | null>(null);
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [guideOpen, setGuideOpen] = useState<'video' | 'steps' | false>(false);
  const [changingPasscode, setChangingPasscode] = useState(false);

  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(DEFAULT_UI_PREFS);
  const [isDark, setIsDark] = useState(false);

  // Decrypted documents exist strictly in RAM while unlocked
  const [documents, setDocuments] = useState<MahderDocument[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('folder');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'all'>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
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
    // The clipboard timer deliberately survives locking, so a copied number is still cleared.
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
        // Never fall through to "create vault" here: it would overwrite the keys of an existing one.
        if (mounted) setStorageFailed(true);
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

  // Lock on tab/app hide when enabled (the camera and file picker get a short allowance)
  useEffect(() => {
    if (!dek || !vaultHeader?.lockOnHide) return;
    let deadlineMs = 0;
    let timer = 0;
    const onVisibility = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === 'hidden') {
        deadlineMs = consumeBriefHide();
        if (deadlineMs === 0) lockVault();
        else timer = window.setTimeout(lockVault, deadlineMs - Date.now());
      } else {
        // Timers pause while the phone suspends the app, so check the clock on return too.
        if (deadlineMs > 0 && Date.now() >= deadlineMs) lockVault();
        deadlineMs = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [dek, vaultHeader?.lockOnHide, lockVault]);

  // Configurable inactivity auto-lock timer
  const autoLockMinutes = vaultHeader?.autoLockMinutes ?? 0;
  useEffect(() => {
    if (!dek || autoLockMinutes === 0) return;
    const timeoutMs = autoLockMinutes * 60_000;
    let lastActiveMs = Date.now();
    let timer = window.setTimeout(lockVault, timeoutMs);
    const bump = () => {
      lastActiveMs = Date.now();
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, timeoutMs);
    };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];
    for (const ev of events) {
      window.addEventListener(ev, bump, { passive: true, capture: true });
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastActiveMs >= timeoutMs) {
        lockVault();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, bump, { capture: true });
      }
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [dek, autoLockMinutes, lockVault]);

  // While a form is open, stop a downward swipe from closing the Mini App and losing the draft
  const formOpen = formState !== null;
  useEffect(() => {
    if (!formOpen) return;
    setTelegramVerticalSwipes(false);
    setTelegramClosingConfirmation(true);
    return () => {
      setTelegramVerticalSwipes(true);
      setTelegramClosingConfirmation(false);
    };
  }, [formOpen]);

  // Native Telegram BackButton wiring
  useEffect(() => {
    const hasBack =
      Boolean(qrDoc) ||
      Boolean(formState) ||
      templatePickerOpen ||
      Boolean(selectedDocId) ||
      Boolean(guideOpen) ||
      changingPasscode;
    return bindTelegramBackButton(hasBack, () => {
      if (qrDoc) setQrDoc(null);
      else if (formState) setFormState(null);
      else if (templatePickerOpen) setTemplatePickerOpen(false);
      else if (changingPasscode) setChangingPasscode(false);
      else if (guideOpen) setGuideOpen(false);
      else if (selectedDocId) setSelectedDocId(null);
    });
  }, [qrDoc, formState, templatePickerOpen, selectedDocId, guideOpen, changingPasscode]);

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
      if (!ok) {
        showToast(t.copyFailed);
        return;
      }
      triggerHaptic('success');
      if (vaultHeader?.clipboardClearSeconds === 30) {
        showToast(t.copiedWithAutoClear);
        if (clipboardTimerRef.current) window.clearTimeout(clipboardTimerRef.current);
        clipboardTimerRef.current = window.setTimeout(() => {
          clipboardTimerRef.current = null;
          // Browsers refuse clipboard writes in the background, so wait until the app is visible.
          const clear = () => {
            if (document.visibilityState !== 'visible') return;
            document.removeEventListener('visibilitychange', clear);
            void copyToClipboard('');
          };
          document.addEventListener('visibilitychange', clear);
          clear();
        }, 30_000);
      } else {
        showToast(t.copiedText);
      }
    },
    [showToast, t.copiedText, t.copiedWithAutoClear, t.copyFailed, vaultHeader?.clipboardClearSeconds],
  );

  const handleShare = useCallback(
    async (text: string, title: string) => {
      const result = await shareText(text, title);
      if (result === 'copied') showToast(t.shareUnavailable);
    },
    [showToast, t.shareUnavailable],
  );

  /** Runs a storage write; on failure tells the user instead of failing silently. */
  const guardSave = useCallback(
    async (work: () => Promise<void>): Promise<boolean> => {
      try {
        await work();
        return true;
      } catch {
        triggerHaptic('error');
        showToast(t.saveFailed);
        return false;
      }
    },
    [showToast, t.saveFailed],
  );

  const handleVaultCreated = useCallback(
    async (result: { header: VaultHeader; dek: CryptoKey; loadSamples: boolean }) => {
      const samples = result.loadSamples ? buildSampleDocuments(uiPrefs.language) : [];
      const ok = await guardSave(async () => {
        await saveVaultHeader(ownerScope, result.header);
        await applyVaultChange(ownerScope, result.dek, { putDocs: samples });
      });
      if (!ok) return;
      // Ask the browser not to evict this data when storage runs low (best effort).
      void navigator.storage?.persist?.().catch(() => false);
      setVaultHeader(result.header);
      setDek(result.dek);
      setDocuments(samples);
      applyStartParamOnce();
    },
    [applyStartParamOnce, guardSave, ownerScope, uiPrefs.language],
  );

  const handleUnlocked = useCallback(
    async (activeDek: CryptoKey, nextHeader: VaultHeader) => {
      let loaded;
      try {
        await saveVaultHeader(ownerScope, nextHeader);
        loaded = await loadAllDecryptedDocuments(ownerScope, activeDek);
      } catch {
        setStorageFailed(true);
        return;
      }
      setVaultHeader(nextHeader);
      setDek(activeDek);
      setDocuments(loaded.documents);
      if (loaded.damagedCount > 0) showToast(t.damagedRecords(loaded.damagedCount));
      applyStartParamOnce();
    },
    [applyStartParamOnce, ownerScope, showToast, t],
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
      const kept = new Set(doc.attachments.map((a) => a.id));
      const ok = await guardSave(() =>
        applyVaultChange(ownerScope, dek, {
          putDocs: [doc],
          putFiles: Object.fromEntries(
            stagedFiles.filter((sf) => kept.has(sf.meta.id)).map((sf) => [sf.meta.id, sf.bytes]),
          ),
          deleteFileIds: removedFileIds,
        }),
      );
      if (!ok) return;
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
    [dek, guardSave, ownerScope, showToast, t.documentSaved],
  );

  const handleDeleteDoc = useCallback(
    async (doc: MahderDocument) => {
      if (!dek) return;
      const ok = await guardSave(() =>
        applyVaultChange(ownerScope, dek, {
          deleteDocIds: [doc.id],
          deleteFileIds: doc.attachments.map((a) => a.id),
        }),
      );
      if (!ok) return;
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setSelectedDocId(null);
      triggerHaptic('warning');
      showToast(t.documentDeleted);
    },
    [dek, guardSave, ownerScope, showToast, t.documentDeleted],
  );

  const handleTogglePin = useCallback(
    async (doc: MahderDocument) => {
      if (!dek) return;
      const updated: MahderDocument = {
        ...doc,
        pinned: !doc.pinned,
        updatedAt: new Date().toISOString(),
      };
      if (!(await guardSave(() => applyVaultChange(ownerScope, dek, { putDocs: [updated] })))) return;
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      triggerHaptic('selection');
    },
    [dek, guardSave, ownerScope],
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
      if (!(await guardSave(() => applyVaultChange(ownerScope, dek, { putDocs: [updatedDoc] })))) return;
      setDocuments((prev) => prev.map((d) => (d.id === docId ? updatedDoc : d)));
      triggerHaptic('success');
      showToast(rolled ? t.markedPaidRolledToast : t.markedPaidToast);
    },
    [dek, documents, guardSave, ownerScope, showToast, t.markedPaidRolledToast, t.markedPaidToast],
  );

  const handleLoadSample = useCallback(async () => {
    if (!dek) return;
    // A sample the user edited is their own paper now; never overwrite it.
    const own = documents.filter((d) => !d.isSample);
    const samples = buildSampleDocuments(uiPrefs.language).filter(
      (s) => !own.some((d) => d.id === s.id),
    );
    const merged = [...samples, ...own];
    if (!(await guardSave(() => applyVaultChange(ownerScope, dek, { putDocs: samples })))) return;
    setDocuments(merged);
    setActiveTab('folder');
    setSelectedDocId(null);
    triggerHaptic('success');
    showToast(t.sampleLoadedToast);
  }, [dek, documents, guardSave, ownerScope, showToast, t.sampleLoadedToast, uiPrefs.language]);

  const handleClearSample = useCallback(async () => {
    if (!dek) return;
    const remaining = documents.filter((d) => !d.isSample);
    const samples = documents.filter((d) => d.isSample);
    const ok = await guardSave(() =>
      applyVaultChange(ownerScope, dek, {
        deleteDocIds: samples.map((d) => d.id),
        deleteFileIds: samples.flatMap((d) => d.attachments.map((a) => a.id)),
      }),
    );
    if (!ok) return;
    setDocuments(remaining);
    showToast(t.sampleClearedToast);
  }, [dek, documents, guardSave, ownerScope, showToast, t.sampleClearedToast]);

  const handleRestoreBackup = useCallback(
    async (
      incomingDocs: MahderDocument[],
      incomingFiles: Record<string, Uint8Array>,
      replace: boolean,
    ) => {
      if (!dek) return;
      const plan = planRestore(documents, incomingDocs, incomingFiles, replace);
      await applyVaultChange(ownerScope, dek, plan.change);
      setDocuments(plan.documents);
    },
    [dek, documents, ownerScope],
  );

  const handleWipeVault = useCallback(async () => {
    if (!(await guardSave(() => wipeVault(ownerScope)))) return;
    lockVault();
    setVaultHeader(null);
    showToast(t.dataClearedToast);
  }, [guardSave, lockVault, ownerScope, showToast, t.dataClearedToast]);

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

  // Each screen opens at its top; going back to the list returns to where you were
  const folderScroll = useRef(0);
  const screenKey = selectedDocId ?? activeTab;
  useEffect(() => {
    if (screenKey !== 'folder') {
      window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, folderScroll.current);
    const remember = () => {
      folderScroll.current = window.scrollY;
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [screenKey]);

  if (storageFailed) {
    return (
      <div className="app-backdrop">
        <div className="app-shell" style={{ justifyContent: 'center' }}>
          <div className="empty-state" id="storage-error-screen" role="alert">
            <h3>{t.storageErrorTitle}</h3>
            <p>{t.storageErrorBody}</p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              {t.retry}
            </button>
          </div>
        </div>
      </div>
    );
  }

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
          <Toast message={toast} />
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

  if (guideOpen === 'video') {
    return (
      <div className="app-backdrop">
        <div className="app-shell">
          <IntroVideo
            t={t}
            language={uiPrefs.language}
            onToggleLanguage={toggleLanguage}
            onContinue={() => setGuideOpen('steps')}
          />
        </div>
      </div>
    );
  }

  if (guideOpen) {
    return (
      <div className="app-backdrop">
        <div className="app-shell">
          <HowToGuide
            t={t}
            language={uiPrefs.language}
            onToggleLanguage={toggleLanguage}
            onDone={() => setGuideOpen(false)}
            doneLabel={t.guideDone}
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

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) + (tagFilter ? 1 : 0) + (sortOption !== 'relevance' ? 1 : 0);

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

              {documents.length > 0 && (
                <>
                  <div className="search-row">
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
                    <button
                      id="btn-toggle-filters"
                      type="button"
                      className={`filter-toggle ${filtersOpen || activeFilterCount > 0 ? 'active' : ''}`}
                      aria-expanded={filtersOpen}
                      aria-label={t.filtersLabel}
                      title={t.filtersLabel}
                      onClick={() => setFiltersOpen((open) => !open)}
                    >
                      <SlidersHorizontal size={19} />
                      {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
                    </button>
                  </div>

                  {filtersOpen && (
                    <div className="filter-panel" id="filter-panel">
                      <div className="filter-panel-row">
                        <label className="section-heading" htmlFor="sort-documents">{t.sortLabel}</label>
                        <select
                          id="sort-documents"
                          className="sort-select"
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
                      <h2 className="section-heading">{t.filterFolderType}</h2>
                      <div className="chip-wrap" role="tablist" aria-label="Document categories">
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
                        {DOCUMENT_TEMPLATES.filter(
                          (tpl) =>
                            tpl.category === categoryFilter ||
                            documents.some((d) => d.category === tpl.category),
                        ).map((tpl) => (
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
                      {allTags.length > 0 && <h2 className="section-heading">{t.filterTags}</h2>}
                      {allTags.length > 0 && (
                        <div className="tag-row">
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
                      <h2 className="section-heading">{t.filterShortcuts}</h2>
                      <div className="query-hint-row">
                        {['status:unpaid', 'has:file', `year:${isoToEthiopian(getTodayIso())?.year ?? 2019}`].map((token) => (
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
                      </div>
                      {activeFilterCount > 0 && (
                        <button
                          id="btn-reset-filters"
                          type="button"
                          className="text-btn accent"
                          onClick={() => {
                            setCategoryFilter('all');
                            setTagFilter(null);
                            setSortOption('relevance');
                          }}
                        >
                          {t.resetFilters}
                        </button>
                      )}
                    </div>
                  )}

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
                </>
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

              <div className="independent-strip" id="home-independent-notice">
                <ShieldCheck size={15} />
                <span>{t.independentShort}</span>
              </div>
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
              onOpenGuide={() => setGuideOpen('video')}
              onNotify={showToast}
            />
          )}
        </main>

        {activeTab === 'folder' && !selectedDoc && documents.length > 0 && (
          <button
            id="btn-fab-add"
            type="button"
            className="fab-add"
            onClick={() => setTemplatePickerOpen(true)}
            aria-label={t.addDocument}
          >
            <Plus size={25} strokeWidth={2.2} />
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
            onSave={handleSaveDoc}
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
