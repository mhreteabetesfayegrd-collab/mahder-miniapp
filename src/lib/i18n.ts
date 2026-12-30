import type { Language } from '../types/document';

export interface Translations {
  appName: string;
  appNameAlt: string;
  tagline: string;
  greetingPrefix: string;
  independentShort: string;
  independentTitle: string;
  independentBody: string;
  independentFooter: string;
  // Vault Setup
  setupTitle: string;
  setupSubtitle: string;
  setupPoint1Title: string;
  setupPoint1Body: string;
  setupPoint2Title: string;
  setupPoint2Body: string;
  setupPoint3Title: string;
  setupPoint3Body: string;
  setupContinueBtn: string;
  setupStartBtn: string;
  videoTitle: string;
  videoPlay: string;
  videoHint: string;
  videoFailed: string;
  guideOpenBtn: string;
  guideSkip: string;
  guideNext: string;
  guideDone: string;
  guideSamplePaper: string;
  guideSampleBill: string;
  guideAddTitle: string;
  guideAddBody: string;
  guideFindTitle: string;
  guideFindBody: string;
  guideBillsTitle: string;
  guideBillsBody: string;
  guideSafeTitle: string;
  guideSafeBody: string;
  guideProgress: (step: number, total: number) => string;
  setupStep2Title: string;
  setupStep2Subtitle: string;
  passcodeModePin6: string;
  passcodeModePhrase: string;
  pin6Label: string;
  pin6ConfirmLabel: string;
  pin6Invalid: string;
  phraseLabel: string;
  phrasePlaceholder: string;
  phraseConfirmLabel: string;
  phraseInvalid: string;
  passcodeMismatch: string;
  creatingVault: string;
  recoveryTitle: string;
  recoverySubtitle: string;
  recoveryWarning: string;
  recoveryCopyBtn: string;
  recoveryCopied: string;
  recoverySavedCheckbox: string;
  recoveryLoadSampleCheckbox: string;
  recoveryFinishBtn: string;
  // Unlock
  unlockTitle: string;
  unlockSubtitlePin6: string;
  unlockSubtitlePhrase: string;
  unlockBtn: string;
  unlockWrong: string;
  unlockLockout: (secs: number) => string;
  forgotPasscodeLink: string;
  recoveryResetTitle: string;
  recoveryResetSubtitle: string;
  recoveryKeyLabel: string;
  recoveryKeyPlaceholder: string;
  recoveryResetBtn: string;
  recoveryResetInvalid: string;
  recoveryResetSuccess: string;
  changePasscodeTitle: string;
  currentPasscodeLabel: string;
  newPasscodeLabel: string;
  // Nav
  navFolder: string;
  navAlerts: string;
  navSettings: string;
  // Home & Query
  searchPlaceholder: string;
  queryHint: string;
  allCategories: string;
  addDocument: string;
  docCountSingle: string;
  docCountPlural: string;
  pinnedSection: string;
  allSection: string;
  sampleBadge: string;
  fileCountSingle: string;
  fileCountPlural: (n: number) => string;
  clearSampleBanner: string;
  clearSampleAction: string;
  emptyTitle: string;
  emptyBody: string;
  emptyAction: string;
  noSearchTitle: string;
  noSearchBody: string;
  clearSearch: string;
  // Quick Views & Sort
  qvAll: string;
  qvAction: string;
  qvUnpaid: string;
  qvExpiring: string;
  qvFiles: string;
  qvPinned: string;
  sortLabel: string;
  filtersLabel: string;
  filterFolderType: string;
  filterTags: string;
  filterShortcuts: string;
  resetFilters: string;
  sortRelevance: string;
  sortDueSoon: string;
  sortAmountDesc: string;
  sortUpdatedDesc: string;
  sortTitleAsc: string;
  matchLabel: Record<'number' | 'title' | 'tag' | 'payment' | 'file' | 'field' | 'note', string>;
  actionBannerTitle: (count: number) => string;
  actionBannerSub: (etbFormatted: string) => string;
  actionBannerCta: string;
  // Card & Detail Actions
  copy: string;
  copied: string;
  copiedText: string;
  copiedWithAutoClear: string;
  reveal: string;
  hide: string;
  qrCode: string;
  share: string;
  edit: string;
  delete: string;
  pin: string;
  unpin: string;
  back: string;
  close: string;
  save: string;
  cancel: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  deleteConfirmBtn: string;
  // Expiry & Payment Labels
  expiredAgo: (days: number) => string;
  overdueAgo: (days: number) => string;
  expiresToday: string;
  dueToday: string;
  expiresInDays: (days: number) => string;
  dueInDays: (days: number) => string;
  validStatus: string;
  paidStatus: string;
  unpaidLabel: string;
  markPaidBtn: string;
  markedPaidToast: string;
  markedPaidRolledToast: string;
  receiptRefLabel: string;
  receiptRefPlaceholder: string;
  confirmMarkPaidTitle: string;
  paymentHistoryHeading: string;
  recurrenceOneTime: string;
  recurrenceMonthly: string;
  recurrenceQuarterly: string;
  recurrenceSemiannual: string;
  recurrenceYearly: string;
  // Template Picker
  chooseTemplateTitle: string;
  chooseTemplateSubtitle: string;
  // Document Form
  newDocTitle: string;
  editDocTitle: string;
  titleLabel: string;
  titlePlaceholder: string;
  categoryLabel: string;
  primaryNumberLabel: string;
  holderLabel: string;
  holderPlaceholder: string;
  issuerLabel: string;
  issueDateLabel: string;
  expiryDateLabel: string;
  expiryLeadLabel: string;
  remindDaysOption: (d: number) => string;
  ethiopianCal: string;
  gregorianCal: string;
  addDate: string;
  clearDate: string;
  day: string;
  month: string;
  year: string;
  tagsLabel: string;
  tagsPlaceholder: string;
  addTagBtn: string;
  paymentsSectionLabel: string;
  addPaymentBtn: string;
  paymentTitlePlaceholder: string;
  paymentAmountLabel: string;
  paymentCurrencyLabel: string;
  paymentDueDateLabel: string;
  paymentRecurrenceLabel: string;
  paymentRemindLabel: string;
  attachmentsLabel: string;
  attachmentsHint: string;
  frontPhoto: string;
  backPhoto: string;
  extraFile: string;
  pdfLabel: string;
  addFileBtn: string;
  removeFile: string;
  encryptingFile: string;
  fileTooLarge: string;
  fileError: string;
  openPdfBtn: string;
  downloadFileBtn: string;
  decryptingFile: string;
  customFieldsLabel: string;
  addCustomField: string;
  fieldLabelPlaceholder: string;
  fieldValuePlaceholder: string;
  sensitiveField: string;
  notesLabel: string;
  notesPlaceholder: string;
  titleRequiredError: string;
  documentSaved: string;
  documentDeleted: string;
  // Detail
  detailsHeading: string;
  paymentsHeading: string;
  attachmentsHeading: string;
  notesHeading: string;
  addCalendarReminder: string;
  reminderDownloaded: string;
  noNumberSaved: string;
  // QR Modal
  qrTitle: string;
  qrSubtitle: string;
  qrLocalNote: string;
  qrEmpty: string;
  qrCopyValue: string;
  // Alerts View
  alertsTitle: string;
  todayLabel: string;
  upcoming30EtbLabel: string;
  filterAllAlerts: string;
  filterPaymentAlerts: string;
  filterExpiryAlerts: string;
  groupOverdue: string;
  groupUrgent: string;
  groupSoon: string;
  groupLater: string;
  noAlertsTitle: string;
  noAlertsBody: string;
  copySummaryForTelegram: string;
  summaryCopied: string;
  paymentBadgeShort: string;
  expiryBadgeShort: string;
  // Settings
  settingsTitle: string;
  sectionVaultSecurity: string;
  vaultStatusTitle: string;
  vaultStatusDesc: string;
  autoLockLabel: string;
  autoLockOff: string;
  autoLockMin: (m: number) => string;
  lockOnHideLabel: string;
  lockOnHideHint: string;
  clipboardClearLabel: string;
  clipboardClearHint: string;
  changePasscodeBtn: string;
  lockNowBtn: string;
  passcodeChangedToast: string;
  sectionPreferences: string;
  languageLabel: string;
  calendarOrderLabel: string;
  calendarEthFirst: string;
  calendarGregFirst: string;
  themeLabel: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  maskDefaultLabel: string;
  maskDefaultHint: string;
  sectionBackup: string;
  backupOptionalBadge: string;
  backupHint: string;
  exportBackupBtn: string;
  importBackupBtn: string;
  backupPassphraseLabel: string;
  backupPassphrasePlaceholder: string;
  backupConfirmLabel: string;
  backupMinLength: string;
  backupMismatch: string;
  backupImportSuccess: (count: number) => string;
  backupImportError: string;
  backupReplaceOption: string;
  backupMergeOption: string;
  selectFileLabel: string;
  sectionPaymentModules: string;
  paymentModulesTitle: string;
  paymentModulesInactive: string;
  paymentModulesDesc: string;
  sectionSample: string;
  loadSampleBtn: string;
  clearSampleBtn: string;
  sampleLoadedToast: string;
  sampleClearedToast: string;
  wipeVaultBtn: string;
  confirmClearAllTitle: string;
  confirmClearAllBody: string;
  dataClearedToast: string;
  versionLabel: string;
  shareUnavailable: string;
  saveFailed: string;
  storageErrorTitle: string;
  storageErrorBody: string;
  retry: string;
  billIncomplete: string;
  fileUnavailable: string;
  backupReady: string;
  backupCopyHint: string;
  saveFileBtn: string;
  shareFileBtn: string;
  copyAsTextBtn: string;
  copyFailed: string;
  pasteBackupLabel: string;
  sourceCodeLink: string;
  damagedRecords: (count: number) => string;
}

const en: Translations = {
  appName: 'Mahder',
  appNameAlt: 'ማህደር',
  tagline: 'Private papers & bills',
  greetingPrefix: 'Selam',
  independentShort: 'Always encrypted · No government affiliation',
  independentTitle: 'Independent & Private',
  independentBody:
    'Mahder is an independent personal organizer built to help you keep encrypted copies, numbers, bills, and renewal alerts on your own device. It is NOT affiliated with, endorsed by, or connected to any government agency or database.',
  independentFooter:
    'Encrypted personal reference copy stored only on your device — not issued or verified by any government office.',
  setupTitle: 'Create your private vault',
  setupSubtitle:
    'Every paper, bill, photo, and PDF you save is encrypted with AES-256-GCM before touching your phone storage. Only you can unlock it.',
  setupPoint1Title: 'Always encrypted at rest',
  setupPoint1Body:
    'No plaintext is ever stored in browser storage or IndexedDB. Even someone inspecting your device files sees only scrambled data.',
  setupPoint2Title: 'Ethiopian dates & smart alerts',
  setupPoint2Body:
    'Search in Amharic or English, track bills in ETB (ብር), and get renewal alerts in both ዓ.ም. and Gregorian calendars.',
  setupPoint3Title: 'Zero government affiliation',
  setupPoint3Body:
    'Strictly your independent personal folder — no cloud accounts required, and encrypted backup is completely optional.',
  setupContinueBtn: 'Set up vault passcode',
  setupStartBtn: 'Get started',
  videoTitle: 'See how Mahder works',
  videoPlay: 'Play the video',
  videoHint: 'In Amharic · 1 minute · about 2 MB',
  videoFailed: 'The video did not load. Try again, or tap Next.',
  guideOpenBtn: 'How to use Mahder',
  guideSkip: 'Skip',
  guideNext: 'Next',
  guideDone: 'Done',
  guideSamplePaper: 'House rent contract',
  guideSampleBill: 'House rent',
  guideAddTitle: 'Add a paper',
  guideAddBody: 'Tap + and pick the type of paper. Type its number, then add a photo or a PDF. Tap Save encrypted.',
  guideFindTitle: 'Find and copy',
  guideFindBody: 'Search by name or number. Tap the eye to show a hidden number, or Copy to paste it somewhere else.',
  guideBillsTitle: 'Never miss a date',
  guideBillsBody: 'Give a paper an expiry date or a bill, then check Alerts. Tap Mark paid when you pay. Mahder cannot send messages, so open it to see your alerts.',
  guideSafeTitle: 'Keep it safe',
  guideSafeBody: 'Your papers are only on this phone. Write your Recovery Key on paper, and export a backup from Settings often.',
  guideProgress: (step, total) => `Step ${step} of ${total}`,
  setupStep2Title: 'Protect your vault',
  setupStep2Subtitle: 'Choose how you want to unlock Mahder on this device.',
  passcodeModePin6: '6-digit PIN',
  passcodeModePhrase: 'Passphrase',
  pin6Label: 'Create 6-digit PIN',
  pin6ConfirmLabel: 'Confirm 6-digit PIN',
  pin6Invalid: 'Enter exactly 6 digits.',
  phraseLabel: 'Create passphrase',
  phrasePlaceholder: 'At least 8 characters',
  phraseConfirmLabel: 'Confirm passphrase',
  phraseInvalid: 'Use at least 8 characters for your passphrase.',
  passcodeMismatch: 'Passcodes do not match.',
  creatingVault: 'Generating encrypted vault…',
  recoveryTitle: 'Save your Recovery Key',
  recoverySubtitle:
    'If you ever forget your passcode, this key is the ONLY way to unlock your encrypted files. We have no server and cannot reset it for you.',
  recoveryWarning: 'Write it on paper or store it somewhere safe offline. Never share it.',
  recoveryCopyBtn: 'Copy Recovery Key',
  recoveryCopied: 'Recovery Key copied',
  recoverySavedCheckbox: 'I saved my Recovery Key somewhere safe.',
  recoveryLoadSampleCheckbox: 'Start with sample encrypted papers & bills',
  recoveryFinishBtn: 'Open my encrypted vault',
  unlockTitle: 'Unlock Mahder',
  unlockSubtitlePin6: 'Enter your 6-digit PIN to decrypt your folder.',
  unlockSubtitlePhrase: 'Enter your passphrase to decrypt your folder.',
  unlockBtn: 'Unlock vault',
  unlockWrong: 'Incorrect passcode. Please try again.',
  unlockLockout: (s) => `Too many attempts. Try again in ${s}s.`,
  forgotPasscodeLink: 'Forgot passcode? Use Recovery Key',
  recoveryResetTitle: 'Recover vault access',
  recoveryResetSubtitle: 'Enter your saved MHDR Recovery Key and choose a new passcode.',
  recoveryKeyLabel: 'Recovery Key',
  recoveryKeyPlaceholder: 'MHDR-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX',
  recoveryResetBtn: 'Verify key & reset passcode',
  recoveryResetInvalid: 'Invalid Recovery Key. Check every letter and digit.',
  recoveryResetSuccess: 'Passcode updated — vault unlocked',
  changePasscodeTitle: 'Change vault passcode',
  currentPasscodeLabel: 'Current passcode',
  newPasscodeLabel: 'New passcode',
  navFolder: 'Folder',
  navAlerts: 'Alerts',
  navSettings: 'Settings',
  searchPlaceholder: 'Search papers…',
  queryHint: 'Try: status:unpaid · has:file · year:2019',
  allCategories: 'All',
  addDocument: 'Add paper',
  docCountSingle: '1 item',
  docCountPlural: 'items',
  pinnedSection: 'Pinned',
  allSection: 'Encrypted papers',
  sampleBadge: 'Sample',
  fileCountSingle: '1 file',
  fileCountPlural: (n) => `${n} files`,
  clearSampleBanner: 'These are samples, not real papers.',
  clearSampleAction: 'Remove samples',
  emptyTitle: 'Your vault is empty',
  emptyBody:
    'Save personal IDs, accounts, leases, bills, photos, and PDFs — all encrypted locally on your device.',
  emptyAction: 'Add first paper',
  noSearchTitle: 'No matching papers',
  noSearchBody: 'Try another Amharic/English word, tag, partial number, or clear filters.',
  clearSearch: 'Clear filters',
  qvAll: 'All',
  qvAction: 'Action needed',
  qvUnpaid: 'Unpaid bills',
  qvExpiring: 'Expiring soon',
  qvFiles: 'Has files',
  qvPinned: 'Pinned',
  sortLabel: 'Sort',
  filtersLabel: 'Filter and sort',
  filterFolderType: 'Folder type',
  filterTags: 'Tags',
  filterShortcuts: 'Search shortcuts',
  resetFilters: 'Reset filters',
  sortRelevance: 'Best match',
  sortDueSoon: 'Due / expiring soonest',
  sortAmountDesc: 'Highest unpaid (ETB)',
  sortUpdatedDesc: 'Recently updated',
  sortTitleAsc: 'Title A–Z',
  matchLabel: {
    number: 'Matched number',
    title: 'Matched title',
    tag: 'Matched tag',
    payment: 'Matched bill',
    file: 'Matched file',
    field: 'Matched detail',
    note: 'Matched note',
  },
  actionBannerTitle: (n) => (n === 1 ? '1 alert needs attention' : `${n} alerts need attention`),
  actionBannerSub: (etb) => `${etb} due in 30 days`,
  actionBannerCta: 'View',
  copy: 'Copy',
  copied: 'Copied',
  copiedText: 'Copied to clipboard',
  copiedWithAutoClear: 'Copied — clipboard clears in 30s',
  reveal: 'Show',
  hide: 'Hide',
  qrCode: 'QR Code',
  share: 'Share',
  edit: 'Edit',
  delete: 'Delete',
  pin: 'Pin to top',
  unpin: 'Unpin',
  back: 'Back',
  close: 'Close',
  save: 'Save encrypted',
  cancel: 'Cancel',
  confirmDeleteTitle: 'Delete this paper?',
  confirmDeleteBody: 'Removes the encrypted record and its attached files from this device.',
  deleteConfirmBtn: 'Delete',
  expiredAgo: (d) => (d === 1 ? 'Expired 1 day ago' : `Expired ${d} days ago`),
  overdueAgo: (d) => (d === 1 ? 'Overdue 1 day' : `Overdue ${d} days`),
  expiresToday: 'Renews today',
  dueToday: 'Due today',
  expiresInDays: (d) => (d === 1 ? '1 day left' : `${d} days left`),
  dueInDays: (d) => (d === 1 ? 'Due tomorrow' : `Due in ${d}d`),
  validStatus: 'Up to date',
  paidStatus: 'Paid',
  unpaidLabel: 'Unpaid',
  markPaidBtn: 'Mark paid',
  markedPaidToast: 'Marked as paid',
  markedPaidRolledToast: 'Paid & rolled to next due date',
  receiptRefLabel: 'Receipt / confirmation ref (optional)',
  receiptRefPlaceholder: 'e.g. TXN-00123 or Bank slip no.',
  confirmMarkPaidTitle: 'Confirm payment recorded',
  paymentHistoryHeading: 'Recorded payments',
  recurrenceOneTime: 'One-time',
  recurrenceMonthly: 'Monthly',
  recurrenceQuarterly: 'Quarterly',
  recurrenceSemiannual: 'Every 6 months',
  recurrenceYearly: 'Yearly',
  chooseTemplateTitle: 'What are you saving?',
  chooseTemplateSubtitle: 'Pick a template — everything is encrypted immediately.',
  newDocTitle: 'Add encrypted paper',
  editDocTitle: 'Edit encrypted paper',
  titleLabel: 'Title',
  titlePlaceholder: 'e.g. Apartment Lease & Rent',
  categoryLabel: 'Folder type',
  primaryNumberLabel: 'Main number',
  holderLabel: 'Name on paper',
  holderPlaceholder: 'Full name as written',
  issuerLabel: 'Issuer / note',
  issueDateLabel: 'Issue date',
  expiryDateLabel: 'Renewal / expiry date',
  expiryLeadLabel: 'Alert me before expiry',
  remindDaysOption: (d) => `${d} days before`,
  ethiopianCal: 'ዓ.ም. (Ethiopian)',
  gregorianCal: 'Gregorian',
  addDate: 'Add date',
  clearDate: 'Remove date',
  day: 'Day',
  month: 'Month',
  year: 'Year',
  tagsLabel: 'Tags (for fast filtering)',
  tagsPlaceholder: 'e.g. house, car, family',
  addTagBtn: 'Add',
  paymentsSectionLabel: 'Bills & payment alerts',
  addPaymentBtn: 'Add bill',
  paymentTitlePlaceholder: 'e.g. Monthly Rent, Electric Bill',
  paymentAmountLabel: 'Amount',
  paymentCurrencyLabel: 'Currency',
  paymentDueDateLabel: 'Due date',
  paymentRecurrenceLabel: 'Repeats',
  paymentRemindLabel: 'Alert before due',
  attachmentsLabel: 'Encrypted files (Photos & PDFs)',
  attachmentsHint: 'Images auto-compress; PDFs up to 5 MB. Encrypted with AES-256-GCM before saving.',
  frontPhoto: 'Front photo',
  backPhoto: 'Back photo',
  extraFile: 'Extra photo',
  pdfLabel: 'PDF file',
  addFileBtn: 'Add PDF or photo',
  removeFile: 'Remove',
  encryptingFile: 'Encrypting file…',
  fileTooLarge: 'File exceeds the 5 MB encrypted storage limit.',
  fileError: 'Could not read that file. Please try another photo or PDF.',
  openPdfBtn: 'Open PDF',
  downloadFileBtn: 'Download',
  decryptingFile: 'Decrypting…',
  customFieldsLabel: 'Extra details',
  addCustomField: 'Add detail',
  fieldLabelPlaceholder: 'Label (e.g. Branch, Blood type)',
  fieldValuePlaceholder: 'Value',
  sensitiveField: 'Mask by default',
  notesLabel: 'Personal notes',
  notesPlaceholder: 'Branch location, renewal tips, or reminders…',
  titleRequiredError: 'Please give this paper a title.',
  documentSaved: 'Encrypted & saved',
  documentDeleted: 'Removed from vault',
  detailsHeading: 'Saved details',
  paymentsHeading: 'Payments & bills',
  attachmentsHeading: 'Encrypted attachments',
  notesHeading: 'Notes',
  addCalendarReminder: 'Save reminder to calendar (.ics)',
  reminderDownloaded: 'Calendar reminder downloaded',
  noNumberSaved: 'No number saved',
  qrTitle: 'Quick QR Code',
  qrSubtitle: 'Generated privately on your device — no internet needed.',
  qrLocalNote: 'Tip: Check the text below before letting anyone scan it.',
  qrEmpty: 'Add a main number first to generate a QR code.',
  qrCopyValue: 'Copy text',
  alertsTitle: 'Payments & expirations',
  todayLabel: 'Today',
  upcoming30EtbLabel: 'Unpaid next 30 days',
  filterAllAlerts: 'All',
  filterPaymentAlerts: 'Payments',
  filterExpiryAlerts: 'Expirations',
  groupOverdue: 'Overdue / expired',
  groupUrgent: 'Due soon',
  groupSoon: 'Next 90 days',
  groupLater: 'Later',
  noAlertsTitle: 'All caught up',
  noAlertsBody: 'Add a bill due date or document renewal date to track it in both Ethiopian and Gregorian calendars.',
  copySummaryForTelegram: 'Copy alert digest',
  summaryCopied: 'Alert digest copied — paste into Saved Messages',
  paymentBadgeShort: 'Bill',
  expiryBadgeShort: 'Expiry',
  settingsTitle: 'Settings',
  sectionVaultSecurity: 'Vault Encryption & Security',
  vaultStatusTitle: 'Always Encrypted (AES-256-GCM)',
  vaultStatusDesc: 'Two-layer DEK/KEK encryption · PBKDF2-SHA256 (310,000 iterations) · Zero plaintext stored.',
  autoLockLabel: 'Auto-lock timeout',
  autoLockOff: 'Off',
  autoLockMin: (m) => `${m} min`,
  lockOnHideLabel: 'Lock when app is hidden',
  lockOnHideHint: 'Wipes decrypted data from memory when switching apps or tabs.',
  clipboardClearLabel: 'Auto-clear clipboard (30s)',
  clipboardClearHint: 'Clears copied sensitive numbers after 30 seconds while open.',
  changePasscodeBtn: 'Change passcode',
  lockNowBtn: 'Lock now',
  passcodeChangedToast: 'Vault passcode updated',
  sectionPreferences: 'Preferences',
  languageLabel: 'Language / ቋንቋ',
  calendarOrderLabel: 'Calendar shown first',
  calendarEthFirst: 'Ethiopian (ዓ.ም.)',
  calendarGregFirst: 'Gregorian',
  themeLabel: 'Appearance',
  themeAuto: 'Auto',
  themeLight: 'Light',
  themeDark: 'Dark',
  maskDefaultLabel: 'Hide numbers by default',
  maskDefaultHint: 'Protects numbers from shoulder-surfing until you tap Show.',
  sectionBackup: 'Optional Encrypted Backup',
  backupOptionalBadge: 'Optional',
  backupHint:
    'No cloud sync is forced. Optionally export a passphrase-locked .mahder.enc file (including encrypted attachments) to store locally or in Saved Messages.',
  exportBackupBtn: 'Export encrypted backup',
  importBackupBtn: 'Restore from backup',
  backupPassphraseLabel: 'Backup passphrase',
  backupPassphrasePlaceholder: 'At least 8 characters',
  backupConfirmLabel: 'Confirm passphrase',
  backupMinLength: 'Use at least 8 characters for your backup passphrase.',
  backupMismatch: 'Passphrases do not match.',
  backupImportSuccess: (n) => `Restored ${n} ${n === 1 ? 'paper' : 'papers'} (re-encrypted)`,
  backupImportError: 'Could not unlock backup. Check the file and passphrase.',
  backupReplaceOption: 'Replace current vault',
  backupMergeOption: 'Merge with existing papers',
  selectFileLabel: 'Choose .mahder.enc / .mahder file',
  sectionPaymentModules: 'Payment Integrations',
  paymentModulesTitle: 'Modular payment providers',
  paymentModulesInactive: 'Inactive (deferred)',
  paymentModulesDesc:
    'Clean plug-in boundary ready for your custom payment modules later. Vault keys are strictly isolated from any payment adapter.',
  sectionSample: 'Sample data',
  loadSampleBtn: 'Load sample cards',
  clearSampleBtn: 'Remove sample cards',
  sampleLoadedToast: 'Encrypted sample cards added',
  sampleClearedToast: 'Sample cards removed',
  wipeVaultBtn: 'Wipe encrypted vault',
  confirmClearAllTitle: 'Wipe everything on this device?',
  confirmClearAllBody:
    'All encrypted papers, bills, files, and your vault keys will be erased permanently. Export an encrypted backup first if you need them.',
  dataClearedToast: 'Vault wiped cleanly',
  versionLabel: 'Mahder Vault v2.0 · Independent edition',
  shareUnavailable: 'Share text copied to clipboard instead.',
  saveFailed: 'Could not save. Free up some phone storage and try again.',
  storageErrorTitle: 'Could not open your vault storage',
  storageErrorBody: 'Your papers have not been deleted. Close other Mahder windows, then try again.',
  retry: 'Try again',
  billIncomplete: 'Each bill needs a title and an amount above 0.',
  fileUnavailable: 'This file could not be opened',
  backupReady: 'Backup encrypted. Now save it, then check that the file is really on your device.',
  backupCopyHint:
    'If saving does nothing, copy the backup as text and paste it into a notes app. Do not paste it into a Telegram message: long messages get split and the backup breaks.',
  saveFileBtn: 'Save file',
  shareFileBtn: 'Share file',
  copyAsTextBtn: 'Copy as text',
  copyFailed: 'Could not copy. Please try another way.',
  pasteBackupLabel: '…or paste backup text',
  sourceCodeLink: 'Open source — view the code',
  damagedRecords: (n) =>
    `${n} ${n === 1 ? 'paper' : 'papers'} could not be decrypted. Nothing was deleted.`,
};

const am: Translations = {
  appName: 'ማህደር',
  appNameAlt: 'Mahder',
  tagline: 'የተመሠጠረ የግል ሰነድና ክፍያ ማህደር',
  greetingPrefix: 'ሰላም',
  independentShort: 'ሁልጊዜ የተመሠጠረ · ከመንግሥት ጋር ግንኙነት የለውም',
  independentTitle: 'ነፃና የግል መተግበሪያ',
  independentBody:
    'ማህደር የራስዎን ቅጂዎች፣ ቁጥሮች፣ ቢሎችና የማደሻ ቀናት በራስዎ ስልክ ላይ ተመሥጥረው እንዲቀመጡ የተሠራ ነፃ የግል ማህደር ነው። ከየትኛውም የመንግሥት መሥሪያ ቤት ወይም ይፋዊ ዳታቤዝ ጋር ምንም ዓይነት ግንኙነት የለውም።',
  independentFooter:
    'በራስዎ ስልክ ብቻ ተመሥጥሮ የተቀመጠ የግል ቅጂ — በየትኛውም የመንግሥት አካል የተሰጠ ወይም የተረጋገጠ አይደለም።',
  setupTitle: 'የግል ማህደርዎን ይፍጠሩ',
  setupSubtitle:
    'የሚያስቀምጡት እያንዳንዱ ሰነድ፣ ቢል፣ ፎቶና PDF በስልክዎ ከመቀመጡ በፊት በ AES-256-GCM ይመሠጠራል። መክፈት የሚችሉት እርስዎ ብቻ ነዎት።',
  setupPoint1Title: 'ሁልጊዜ ተመሥጥሮ ይቀመጣል',
  setupPoint1Body: 'ምንም ዓይነት ግልጽ ጽሑፍ በስልኩ ማከማቻ አይቀመጥም። ሌላ ሰው ፋይሎቹን ቢመለከት እንኳ የተመሠጠረ መረጃ ብቻ ያያል።',
  setupPoint2Title: 'የኢትዮጵያ ቀንና ብልህ ማንቂያ',
  setupPoint2Body: 'በአማርኛ ወይም በእንግሊዝኛ ይፈልጉ፣ ክፍያዎችን በብር (ETB) ይከታተሉ፣ በዓ.ም. እና በፈረንጅ አቆጣጠር ማንቂያ ያግኙ።',
  setupPoint3Title: 'ከመንግሥት ጋር ግንኙነት የለውም',
  setupPoint3Body: 'ነፃ የግል ማህደር ነው — ምንም ክላውድ መለያ አያስፈልግም፤ የተመሠጠረ ምትኬም በፈቃድዎ ብቻ ነው።',
  setupContinueBtn: 'የማህደር ቁልፍ አዘጋጅ',
  setupStartBtn: 'ጀምር',
  videoTitle: 'ማህደር እንዴት እንደሚሠራ ይመልከቱ',
  videoPlay: 'ቪዲዮውን አጫውት',
  videoHint: '1 ደቂቃ · 2 MB ገደማ',
  videoFailed: 'ቪዲዮው አልተከፈተም። እንደገና ይሞክሩ ወይም «ቀጣይ» ን ይጫኑ።',
  guideOpenBtn: 'ማህደርን እንዴት እንደሚጠቀሙ',
  guideSkip: 'ዝለል',
  guideNext: 'ቀጣይ',
  guideDone: 'ጨርሻለሁ',
  guideSamplePaper: 'የቤት ኪራይ ውል',
  guideSampleBill: 'የቤት ኪራይ',
  guideAddTitle: 'ሰነድ ይጨምሩ',
  guideAddBody: '+ ን ይጫኑና የሰነዱን ዓይነት ይምረጡ። ቁጥሩን ይጻፉ፤ ፎቶ ወይም PDF ያያይዙ። ከዚያ «መሥጥረህ አስቀምጥ» ን ይጫኑ።',
  guideFindTitle: 'ይፈልጉ፣ ይቅዱ',
  guideFindBody: 'በስም ወይም በቁጥር ይፈልጉ። የተደበቀ ቁጥር ለማየት የዓይን ምልክቱን፣ ለመቅዳት «ቅዳ» ን ይጫኑ።',
  guideBillsTitle: 'ቀን አያምልጥዎ',
  guideBillsBody: 'ለሰነዱ የማደሻ ቀን ወይም ክፍያ ይጨምሩ፤ ከዚያ «ማንቂያዎች» ን ይመልከቱ። ሲከፍሉ «ተከፍሏል» ን ይጫኑ። ማህደር መልእክት ስለማይልክ ማንቂያዎን ለማየት ይክፈቱት።',
  guideSafeTitle: 'በጥንቃቄ ይያዙ',
  guideSafeBody: 'ሰነዶችዎ ያሉት በዚህ ስልክ ላይ ብቻ ነው። የመልሶ ማግኛ ቁልፍዎን በወረቀት ይጻፉ። ከቅንብሮች ውስጥ ምትኬ በየጊዜው ያውርዱ።',
  guideProgress: (step, total) => `ደረጃ ${step} ከ${total}`,
  setupStep2Title: 'ማህደርዎን ይቆልፉ',
  setupStep2Subtitle: 'ማህደርን በዚህ ስልክ እንዴት መክፈት እንደሚፈልጉ ይምረጡ።',
  passcodeModePin6: 'ባለ 6 አሃዝ PIN',
  passcodeModePhrase: 'የይለፍ ቃል',
  pin6Label: 'ባለ 6 አሃዝ PIN ይፍጠሩ',
  pin6ConfirmLabel: 'PIN እንደገና ያስገቡ',
  pin6Invalid: 'እባክዎ ትክክለኛ 6 አሃዝ ያስገቡ።',
  phraseLabel: 'የይለፍ ቃል ይፍጠሩ',
  phrasePlaceholder: 'ቢያንስ 8 ፊደላት ወይም ቁጥሮች',
  phraseConfirmLabel: 'የይለፍ ቃሉን ያረጋግጡ',
  phraseInvalid: 'ቢያንስ 8 ቁምፊዎች ያሉት የይለፍ ቃል ይጠቀሙ።',
  passcodeMismatch: 'ቁልፎቹ አይመሳሰሉም።',
  creatingVault: 'የተመሠጠረ ማህደር በመፍጠር ላይ…',
  recoveryTitle: 'የመልሶ ማግኛ ቁልፍዎን ያስቀምጡ',
  recoverySubtitle:
    'የይለፍ ቃልዎን ቢረሱ የተመሠጠሩ ፋይሎችዎን መክፈት የሚችሉበት ብቸኛው መንገድ ይህ ቁልፍ ነው። ሰርቨር ስለሌለን ልንመልስልዎ አንችልም።',
  recoveryWarning: 'በወረቀት ላይ ይጻፉት ወይም ደህንነቱ በተጠበቀ ቦታ ያስቀምጡት። ለማንም አያጋሩ።',
  recoveryCopyBtn: 'ቁልፉን ቅዳ',
  recoveryCopied: 'የመልሶ ማግኛ ቁልፍ ተቀድቷል',
  recoverySavedCheckbox: 'የመልሶ ማግኛ ቁልፌን ደህንነቱ በተጠበቀ ቦታ አስቀምጫለሁ።',
  recoveryLoadSampleCheckbox: 'በምሳሌ የተመሠጠሩ ካርዶችና ቢሎች ጀምር',
  recoveryFinishBtn: 'ማህደሬን ክፈት',
  unlockTitle: 'ማህደርን ክፈት',
  unlockSubtitlePin6: 'ማህደርዎን ለመክፈት ባለ 6 አሃዝ PIN ያስገቡ።',
  unlockSubtitlePhrase: 'ማህደርዎን ለመክፈት የይለፍ ቃልዎን ያስገቡ።',
  unlockBtn: 'ክፈት',
  unlockWrong: 'የተሳሳተ ቁልፍ ነው። እባክዎ እንደገና ይሞክሩ።',
  unlockLockout: (s) => `ብዙ ሙከራዎች ተደርገዋል። ከ${s} ሰከንድ በኋላ ይሞክሩ።`,
  forgotPasscodeLink: 'ቁልፍ ረሱ? በመልሶ ማግኛ ቁልፍ ይክፈቱ',
  recoveryResetTitle: 'ማህደርን መልሰው ይክፈቱ',
  recoveryResetSubtitle: 'ያስቀመጡትን MHDR ቁልፍ እና አዲስ የይለፍ ቃል ያስገቡ።',
  recoveryKeyLabel: 'የመልሶ ማግኛ ቁልፍ',
  recoveryKeyPlaceholder: 'MHDR-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX',
  recoveryResetBtn: 'ቁልፉን አረጋግጥና ቀይር',
  recoveryResetInvalid: 'ልክ ያልሆነ ቁልፍ። እያንዳንዱን ፊደልና ቁጥር ያረጋግጡ።',
  recoveryResetSuccess: 'አዲስ ቁልፍ ተዘጋጅቷል — ማህደሩ ተከፍቷል',
  changePasscodeTitle: 'የማህደር ቁልፍ ቀይር',
  currentPasscodeLabel: 'የአሁኑ ቁልፍ',
  newPasscodeLabel: 'አዲስ ቁልፍ',
  navFolder: 'ማህደር',
  navAlerts: 'ማንቂያዎች',
  navSettings: 'ቅንብሮች',
  searchPlaceholder: 'ሰነድ ይፈልጉ…',
  queryHint: 'ምሳሌ፡ status:unpaid · has:file · year:2019',
  allCategories: 'ሁሉም',
  addDocument: 'ሰነድ ጨምር',
  docCountSingle: '1 ሰነድ',
  docCountPlural: 'ሰነዶች',
  pinnedSection: 'ከላይ የተሰኩ',
  allSection: 'የተመሠጠሩ ሰነዶች',
  sampleBadge: 'ምሳሌ',
  fileCountSingle: '1 ፋይል',
  fileCountPlural: (n) => `${n} ፋይሎች`,
  clearSampleBanner: 'እነዚህ ምሳሌዎች ናቸው።',
  clearSampleAction: 'ምሳሌዎችን አጥፋ',
  emptyTitle: 'ማህደርዎ ባዶ ነው',
  emptyBody: 'መታወቂያ ቅጂ፣ ባንክ፣ ኪራይ፣ ቢሎች፣ ፎቶና PDF እዚህ ተመሥጥረው ያስቀምጡ።',
  emptyAction: 'የመጀመሪያ ሰነድ ጨምር',
  noSearchTitle: 'ተዛማጅ ሰነድ አልተገኘም',
  noSearchBody: 'ሌላ ቃል በአማርኛ ወይም በእንግሊዝኛ፣ መለያ (tag) ወይም ከፊል ቁጥር ይሞክሩ።',
  clearSearch: 'ማጣሪያ አጽዳ',
  qvAll: 'ሁሉም',
  qvAction: 'ትኩረት የሚሹ',
  qvUnpaid: 'ያልተከፈሉ',
  qvExpiring: 'ሊያልቁ የቀረቡ',
  qvFiles: 'ፋይል ያላቸው',
  qvPinned: 'የተሰኩ',
  sortLabel: 'አደራደር',
  filtersLabel: 'አጣራ እና ደርድር',
  filterFolderType: 'የማህደር ዓይነት',
  filterTags: 'መለያዎች',
  filterShortcuts: 'የፍለጋ አቋራጮች',
  resetFilters: 'ማጣሪያዎችን አጥፋ',
  sortRelevance: 'ተዛማጅነት',
  sortDueSoon: 'ቅድሚያ የሚያስፈልጋቸው',
  sortAmountDesc: 'ከፍተኛ ክፍያ (ብር)',
  sortUpdatedDesc: 'በቅርቡ የተሻሻሉ',
  sortTitleAsc: 'በፊደል ቅደም ተከተል',
  matchLabel: {
    number: 'ቁጥር ተዛምዷል',
    title: 'ርዕስ ተዛምዷል',
    tag: 'መለያ ተዛምዷል',
    payment: 'ክፍያ ተዛምዷል',
    file: 'ፋይል ተዛምዷል',
    field: 'ዝርዝር ተዛምዷል',
    note: 'ማስታወሻ ተዛምዷል',
  },
  actionBannerTitle: (n) => (n === 1 ? '1 ማንቂያ ትኩረት ይፈልጋል' : `${n} ማንቂያዎች ትኩረት ይፈልጋሉ`),
  actionBannerSub: (etb) => `በ30 ቀናት ውስጥ የሚከፈል፡ ${etb}`,
  actionBannerCta: 'እይ',
  copy: 'ቅዳ',
  copied: 'ተቀድቷል',
  copiedText: 'ቁጥሩ ተቀድቷል',
  copiedWithAutoClear: 'ተቀድቷል — ከ30 ሰከንድ በኋላ ይጸዳል',
  reveal: 'አሳይ',
  hide: 'ደብቅ',
  qrCode: 'QR ኮድ',
  share: 'አጋራ',
  edit: 'አርም',
  delete: 'ሰርዝ',
  pin: 'ከላይ ስካ',
  unpin: 'አንሳ',
  back: 'ተመለስ',
  close: 'ዝጋ',
  save: 'መሥጥረህ አስቀምጥ',
  cancel: 'ተው',
  confirmDeleteTitle: 'ይህን ሰነድ ልሰርዘው?',
  confirmDeleteBody: 'የተመሠጠረውን ሰነድና የተያያዙ ፋይሎች ከስልክዎ ያጠፋል።',
  deleteConfirmBtn: 'ሰርዝ',
  expiredAgo: (d) => (d === 1 ? 'ከ1 ቀን በፊት አልፏል' : `ከ${d} ቀን በፊት አልፏል`),
  overdueAgo: (d) => (d === 1 ? '1 ቀን አልፏል' : `${d} ቀን አልፏል`),
  expiresToday: 'ዛሬ ይታደሳል',
  dueToday: 'ዛሬ የሚከፈል',
  expiresInDays: (d) => (d === 1 ? '1 ቀን ቀርቷል' : `${d} ቀን ቀርቷል`),
  dueInDays: (d) => (d === 1 ? 'ነገ የሚከፈል' : `በ${d} ቀን`),
  validStatus: 'ወቅታዊ',
  paidStatus: 'ተከፍሏል',
  unpaidLabel: 'ያልተከፈለ',
  markPaidBtn: 'ተከፍሏል',
  markedPaidToast: 'ተከፍሏል ተብሎ ተመዝግቧል',
  markedPaidRolledToast: 'ተመዝግቧል — ወደሚቀጥለው ቀን ተሸጋግሯል',
  receiptRefLabel: 'የደረሰኝ ቁጥር (አማራጭ)',
  receiptRefPlaceholder: 'ምሳሌ፡ TXN-00123',
  confirmMarkPaidTitle: 'ክፍያውን መዝግብ',
  paymentHistoryHeading: 'የክፍያ ታሪክ',
  recurrenceOneTime: 'አንድ ጊዜ',
  recurrenceMonthly: 'ወርሃዊ',
  recurrenceQuarterly: 'በየ3 ወሩ',
  recurrenceSemiannual: 'በየ6 ወሩ',
  recurrenceYearly: 'ዓመታዊ',
  chooseTemplateTitle: 'ምን ማስቀመጥ ይፈልጋሉ?',
  chooseTemplateSubtitle: 'አብነት ይምረጡ — ሁሉም ወዲያውኑ ይመሠጠራል።',
  newDocTitle: 'አዲስ የተመሠጠረ ሰነድ',
  editDocTitle: 'ሰነድ አርም',
  titleLabel: 'ርዕስ',
  titlePlaceholder: 'ምሳሌ፡ የቤት ኪራይና ውል',
  categoryLabel: 'የማህደር ዓይነት',
  primaryNumberLabel: 'ዋና ቁጥር',
  holderLabel: 'በሰነዱ ላይ ያለ ስም',
  holderPlaceholder: 'ሙሉ ስም',
  issuerLabel: 'ያወጣው / ማስታወሻ',
  issueDateLabel: 'የተሰጠበት ቀን',
  expiryDateLabel: 'የሚያልቅበት / የማደሻ ቀን',
  expiryLeadLabel: 'ከማለቁ በፊት አስታውሰኝ',
  remindDaysOption: (d) => `ከ${d} ቀን በፊት`,
  ethiopianCal: 'ዓ.ም. (ኢትዮጵያ)',
  gregorianCal: 'ፈረንጅ (G.C.)',
  addDate: 'ቀን ጨምር',
  clearDate: 'ቀን አጥፋ',
  day: 'ቀን',
  month: 'ወር',
  year: 'ዓመት',
  tagsLabel: 'መለያዎች (Tags)',
  tagsPlaceholder: 'ምሳሌ፡ ቤት፣ መኪና፣ ቤተሰብ',
  addTagBtn: 'ጨምር',
  paymentsSectionLabel: 'ቢሎችና የክፍያ ማንቂያዎች',
  addPaymentBtn: 'ክፍያ ጨምር',
  paymentTitlePlaceholder: 'ምሳሌ፡ ወርሃዊ ኪራይ፣ መብራት',
  paymentAmountLabel: 'መጠን',
  paymentCurrencyLabel: 'ገንዘብ',
  paymentDueDateLabel: 'የሚከፈልበት ቀን',
  paymentRecurrenceLabel: 'ድግግሞሽ',
  paymentRemindLabel: 'ከቀኑ በፊት አስታውስ',
  attachmentsLabel: 'የተመሠጠሩ ፋይሎች (ፎቶና PDF)',
  attachmentsHint: 'ፎቶዎች ይቀንሳሉ፤ PDF እስከ 5 MB። ከመቀመጣቸው በፊት በ AES-256-GCM ይመሠጠራሉ።',
  frontPhoto: 'የፊት ፎቶ',
  backPhoto: 'የጀርባ ፎቶ',
  extraFile: 'ተጨማሪ ፎቶ',
  pdfLabel: 'PDF ፋይል',
  addFileBtn: 'PDF ወይም ፎቶ ጨምር',
  removeFile: 'አስወግድ',
  encryptingFile: 'ፋይሉ በመመሥጠር ላይ…',
  fileTooLarge: 'ፋይሉ ከ5 MB በላይ ነው። እባክዎ ትንሽ ያለ ፋይል ይሞክሩ።',
  fileError: 'ፋይሉን ማንበብ አልተቻለም። እባክዎ ሌላ ፎቶ ወይም PDF ይሞክሩ።',
  openPdfBtn: 'PDF ክፈት',
  downloadFileBtn: 'አውርድ',
  decryptingFile: 'በመክፈት ላይ…',
  customFieldsLabel: 'ተጨማሪ መረጃዎች',
  addCustomField: 'ዝርዝር ጨምር',
  fieldLabelPlaceholder: 'መለያ (ምሳሌ፡ ቅርንጫፍ)',
  fieldValuePlaceholder: 'መረጃ',
  sensitiveField: 'በነባሪ ደብቅ',
  notesLabel: 'የግል ማስታወሻ',
  notesPlaceholder: 'ቅርንጫፍ፣ የማደሻ መመሪያ ወይም ማስታወሻ…',
  titleRequiredError: 'እባክዎ ለሰነዱ ርዕስ ያስገቡ።',
  documentSaved: 'ተመሥጥሮ ተቀምጧል',
  documentDeleted: 'ከማህደርዎ ተሰርዟል',
  detailsHeading: 'የተቀመጠ መረጃ',
  paymentsHeading: 'ክፍያዎችና ቢሎች',
  attachmentsHeading: 'የተመሠጠሩ ፋይሎች',
  notesHeading: 'ማስታወሻዎች',
  addCalendarReminder: 'ወደ ስልክ ካሌንደር ጨምር (.ics)',
  reminderDownloaded: 'የካሌንደር ማስታወሻ ወርዷል',
  noNumberSaved: 'ምንም ቁጥር አልተቀመጠም',
  qrTitle: 'ፈጣን QR ኮድ',
  qrSubtitle: 'በስልክዎ ብቻ የተፈጠረ — ኢንተርኔት አያስፈልግም።',
  qrLocalNote: 'ማሳሰቢያ፡ ሌላ ሰው ከመቃኘቱ በፊት ከታች ያለውን ጽሑፍ ያረጋግጡ።',
  qrEmpty: 'QR ኮድ ለመፍጠር መጀመሪያ ዋና ቁጥር ያስገቡ።',
  qrCopyValue: 'ጽሑፉን ቅዳ',
  alertsTitle: 'ክፍያዎችና ማደሻዎች',
  todayLabel: 'ዛሬ',
  upcoming30EtbLabel: 'በሚቀጥሉት 30 ቀናት ያልተከፈለ',
  filterAllAlerts: 'ሁሉም',
  filterPaymentAlerts: 'ክፍያዎች',
  filterExpiryAlerts: 'ማደሻዎች',
  groupOverdue: 'ቀናቸው ያለፈ',
  groupUrgent: 'በቅርቡ የሚደርሱ',
  groupSoon: 'በሚቀጥሉት 90 ቀናት',
  groupLater: 'ቆይተው የሚደርሱ',
  noAlertsTitle: 'ሁሉም ወቅታዊ ነው',
  noAlertsBody: 'በኢትዮጵያና በፈረንጅ አቆጣጠር ለመከታተል የክፍያ ወይም የማደሻ ቀን ያስገቡ።',
  copySummaryForTelegram: 'የማንቂያ ዝርዝር ቅዳ',
  summaryCopied: 'ተቀድቷል — በቴሌግራም Saved Messages ላይ ያስቀምጡት',
  paymentBadgeShort: 'ክፍያ',
  expiryBadgeShort: 'ማደሻ',
  settingsTitle: 'ቅንብሮች',
  sectionVaultSecurity: 'የማህደር ምሥጠራና ደህንነት',
  vaultStatusTitle: 'ሁልጊዜ የተመሠጠረ (AES-256-GCM)',
  vaultStatusDesc: 'ባለ ሁለት ንብርብር DEK/KEK ምሥጠራ · PBKDF2-SHA256 (310,000) · ግልጽ ጽሑፍ የለም።',
  autoLockLabel: 'ራስ-ሰር መቆለፊያ ጊዜ',
  autoLockOff: 'ጠፍቷል',
  autoLockMin: (m) => `${m} ደቂቃ`,
  lockOnHideLabel: 'መተግበሪያው ሲደበቅ ቆልፍ',
  lockOnHideHint: 'ወደ ሌላ መተግበሪያ ሲቀይሩ የተፈቱ መረጃዎችን ከሚሞሪ ያጸዳል።',
  clipboardClearLabel: 'የተቀዳ ቁጥር አጽዳ (30 ሰከንድ)',
  clipboardClearHint: 'የተቀዱ ሚስጥራዊ ቁጥሮችን ከ30 ሰከንድ በኋላ ያጸዳል።',
  changePasscodeBtn: 'ቁልፍ ቀይር',
  lockNowBtn: 'አሁን ቆልፍ',
  passcodeChangedToast: 'የማህደሩ ቁልፍ ተቀይሯል',
  sectionPreferences: 'ምርጫዎች',
  languageLabel: 'ቋንቋ / Language',
  calendarOrderLabel: 'መጀመሪያ የሚታየው ካሌንደር',
  calendarEthFirst: 'ኢትዮጵያ (ዓ.ም.)',
  calendarGregFirst: 'ፈረንጅ (Gregorian)',
  themeLabel: 'ገጽታ',
  themeAuto: 'ራስ-ሰር',
  themeLight: 'ብርሃን',
  themeDark: 'ጨለማ',
  maskDefaultLabel: 'ቁጥሮችን በነባሪ ደብቅ',
  maskDefaultHint: 'አሳይ እስኪሉ ድረስ ቁጥሮች ከጎንዎ ላለ ሰው እንዳይታዩ ይጠብቃል።',
  sectionBackup: 'አማራጭ የተመሠጠረ ምትኬ',
  backupOptionalBadge: 'አማራጭ',
  backupHint: 'ግዴታ ክላውድ የለም። በፈቃድዎ በይለፍ ቃል የተቆለፈ .mahder.enc ምትኬ (ከፋይሎች ጋር) አውርደው ማስቀመጥ ይችላሉ።',
  exportBackupBtn: 'የተመሠጠረ ምትኬ አውርድ',
  importBackupBtn: 'ከምትኬ መልስ',
  backupPassphraseLabel: 'የምትኬ ይለፍ ቃል',
  backupPassphrasePlaceholder: 'ቢያንስ 8 ቁምፊዎች',
  backupConfirmLabel: 'ይለፍ ቃሉን ያረጋግጡ',
  backupMinLength: 'ቢያንስ 8 ቁምፊዎች ያሉት ይለፍ ቃል ይጠቀሙ።',
  backupMismatch: 'ይለፍ ቃሎቹ አይመሳሰሉም።',
  backupImportSuccess: (n) => `${n} ሰነዶች ተመሥጥረው ተመልሰዋል`,
  backupImportError: 'ምትኬውን መክፈት አልተቻለም። ፋይሉንና ይለፍ ቃሉን ያረጋግጡ።',
  backupReplaceOption: 'ያለውን ማህደር ተካ',
  backupMergeOption: 'ካሉት ሰነዶች ጋር ቀላቅል',
  selectFileLabel: 'የ .mahder.enc / .mahder ፋይል ይምረጡ',
  sectionPaymentModules: 'የክፍያ አገናኞች',
  paymentModulesTitle: 'ሞዱላር የክፍያ ሞጁሎች',
  paymentModulesInactive: 'አልተከፈተም (ለጊዜው ቆይቷል)',
  paymentModulesDesc: 'የራስዎን የክፍያ ሞጁሎች በኋላ ለማገናኘት ዝግጁ ነው። የማህደሩ ምሥጠራ ቁልፎች ፈጽሞ አይጋሩም።',
  sectionSample: 'የምሳሌ መረጃ',
  loadSampleBtn: 'የምሳሌ ካርዶች ጨምር',
  clearSampleBtn: 'የምሳሌ ካርዶችን አጥፋ',
  sampleLoadedToast: 'የተመሠጠሩ ምሳሌዎች ተጨምረዋል',
  sampleClearedToast: 'የምሳሌ ካርዶች ተሰርዘዋል',
  wipeVaultBtn: 'ማህደሩን ሙሉ በሙሉ አጥፋ',
  confirmClearAllTitle: 'በዚህ ስልክ ያሉትን ሁሉ ላጥፋው?',
  confirmClearAllBody: 'ሁሉም የተመሠጠሩ ሰነዶች፣ ቢሎች፣ ፋይሎችና ቁልፎች በቋሚነት ይሰረዛሉ። አስፈላጊ ከሆነ መጀመሪያ ምትኬ ያውርዱ።',
  dataClearedToast: 'ማህደሩ ሙሉ በሙሉ ጠፍቷል',
  versionLabel: 'ማህደር ማከማቻ v2.0 · ነፃ የግል እትም',
  shareUnavailable: 'ጽሑፉ ለማጋራት ተቀድቷል።',
  saveFailed: 'ማስቀመጥ አልተቻለም። በስልክዎ ላይ ቦታ አስለቅቀው እንደገና ይሞክሩ።',
  storageErrorTitle: 'የማህደርዎን ማከማቻ መክፈት አልተቻለም',
  storageErrorBody: 'ሰነዶችዎ አልተሰረዙም። ሌሎች የማህደር መስኮቶችን ዘግተው እንደገና ይሞክሩ።',
  retry: 'እንደገና ሞክር',
  billIncomplete: 'እያንዳንዱ ክፍያ ርዕስ እና ከ0 በላይ መጠን ያስፈልገዋል።',
  fileUnavailable: 'ይህን ፋይል መክፈት አልተቻለም',
  backupReady: 'ምትኬው ተመሥጥሯል። አሁን ያስቀምጡት፤ ከዚያ ፋይሉ መኖሩን ያረጋግጡ።',
  backupCopyHint:
    'ፋይሉ ካልተቀመጠ ምትኬውን እንደ ጽሑፍ ቀድተው በማስታወሻ መተግበሪያ ላይ ይለጥፉ። በቴሌግራም መልእክት ላይ አይለጥፉ፤ ረጅም መልእክት ስለሚከፋፈል ምትኬው ይበላሻል።',
  saveFileBtn: 'ፋይሉን አስቀምጥ',
  shareFileBtn: 'ፋይሉን አጋራ',
  copyAsTextBtn: 'እንደ ጽሑፍ ቅዳ',
  copyFailed: 'መቅዳት አልተቻለም። እባክዎ በሌላ መንገድ ይሞክሩ።',
  pasteBackupLabel: '…ወይም የምትኬውን ጽሑፍ ይለጥፉ',
  sourceCodeLink: 'ክፍት ምንጭ — ኮዱን ይመልከቱ',
  damagedRecords: (n) => `${n} ሰነዶችን መክፈት አልተቻለም። ምንም አልተሰረዘም።`,
};

export function getTranslations(language: Language): Translations {
  return language === 'am' ? am : en;
}
