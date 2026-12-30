export type DocumentCategory =
  | 'id'
  | 'travel'
  | 'driving'
  | 'bank'
  | 'tax'
  | 'vehicle'
  | 'health'
  | 'education'
  | 'housing'
  | 'other';

export type Language = 'en' | 'am';
export type CalendarPreference = 'ethiopian' | 'gregorian';
export type ThemePreference = 'auto' | 'light' | 'dark';
export type ActiveTab = 'folder' | 'alerts' | 'settings';
export type PasscodeKind = 'pin6' | 'passphrase';

export type PaymentRecurrence =
  | 'one_time'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'yearly';

export type PaymentCurrency = 'ETB' | 'USD' | 'EUR';

export interface PaymentReceiptEntry {
  id: string;
  paidAtIso: string;
  amount: number;
  currency: PaymentCurrency;
  receiptRef?: string;
  providerId?: string;
  note?: string;
}

export interface PaymentObligation {
  id: string;
  title: string;
  amount: number;
  currency: PaymentCurrency;
  dueDateIso: string;
  /** Original day of month, so a bill due on the 31st returns to the 31st after February. */
  dueDayAnchor?: number;
  recurrence: PaymentRecurrence;
  status: 'unpaid' | 'paid';
  remindDaysBefore: number;
  paidAtIso?: string;
  receiptRef?: string;
  note?: string;
  history?: PaymentReceiptEntry[];
}

export interface AttachmentMeta {
  id: string;
  name: string;
  label: 'front' | 'back' | 'extra' | 'pdf';
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  addedAt: string;
}

/** Legacy v1 embedded photo format kept strictly for optional v1 backup migration. */
export interface DocumentPhoto {
  id: string;
  label: 'front' | 'back' | 'extra';
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  sensitive?: boolean;
}

export interface MahderDocument {
  id: string;
  category: DocumentCategory;
  title: string;
  primaryNumberLabel: string;
  primaryNumber: string;
  holderName: string;
  issuer: string;
  issueDateIso?: string;
  expiryDateIso?: string;
  expiryRemindDays?: number;
  tags: string[];
  notes: string;
  customFields: CustomField[];
  payments: PaymentObligation[];
  attachments: AttachmentMeta[];
  /** Optional legacy v1 photo list when importing old backups. */
  photos?: DocumentPhoto[];
  pinned?: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WrappedKeyRecord {
  saltB64: string;
  ivB64: string;
  wrappedKeyB64: string;
  iterations: number;
}

export interface VaultHeader {
  version: 2;
  ownerScope: string;
  passcodeKind: PasscodeKind;
  wrappedDekByPasscode: WrappedKeyRecord;
  wrappedDekByRecovery: WrappedKeyRecord;
  autoLockMinutes: 1 | 3 | 5 | 0;
  lockOnHide: boolean;
  clipboardClearSeconds: 0 | 30;
  failedAttempts: number;
  lockoutUntilMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface EncryptedRecordEnvelope {
  id: string;
  v: 2;
  ivB64: string;
  ciphertextB64: string;
  updatedAt: string;
}

export interface EncryptedFileEnvelope {
  id: string;
  v: 2;
  ivB64: string;
  ciphertext: ArrayBuffer;
  updatedAt: string;
}

/** Strictly non-sensitive UI preferences stored outside document ciphertext. */
export interface UiPrefs {
  language: Language;
  primaryCalendar: CalendarPreference;
  theme: ThemePreference;
  maskByDefault: boolean;
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  language: 'en',
  primaryCalendar: 'ethiopian',
  theme: 'auto',
  maskByDefault: true,
};

export interface BackupPayload {
  format: 'mahder-backup';
  version: 1 | 2;
  exportedAt: string;
  documents: MahderDocument[];
  /** Base64-encoded raw attachment bytes keyed by AttachmentMeta.id (inside encrypted payload). */
  files?: Record<string, string>;
  settings?: Partial<UiPrefs>;
}

export interface EncryptedBackupEnvelope {
  format: 'mahder-encrypted-backup';
  version: 1 | 2;
  kdf: 'PBKDF2-SHA256';
  cipher: 'AES-256-GCM';
  iterations: number;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  aad?: string;
  exportedAt: string;
}
