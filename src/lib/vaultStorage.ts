import {
  DEFAULT_UI_PREFS,
  type EncryptedFileEnvelope,
  type EncryptedRecordEnvelope,
  type MahderDocument,
  type UiPrefs,
  type VaultHeader,
} from '../types/document';
import {
  decryptDocument,
  decryptFileBytes,
  encryptDocument,
  encryptFileBytes,
} from './crypto';

const DB_VERSION = 1;
const STORE_META = 'vault_meta';
const STORE_DOCS = 'encrypted_docs';
const STORE_FILES = 'encrypted_files';
const KEY_HEADER = 'vault_header';
const KEY_UI_PREFS = 'ui_prefs';
const LS_UI_PREFS_KEY = 'mahder_ui_prefs_v2';

const dbCache = new Map<string, Promise<IDBDatabase>>();

export function getOwnerScope(telegramUserId?: number | null): string {
  if (typeof telegramUserId === 'number' && Number.isFinite(telegramUserId)) {
    return `tg_${telegramUserId}`;
  }
  return 'local';
}

function getDbName(ownerScope: string): string {
  return `mahder_vault_v2_${ownerScope}`;
}

function openVaultDb(ownerScope: string): Promise<IDBDatabase> {
  const existing = dbCache.get(ownerScope);
  if (existing) return existing;

  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is required for always-encrypted storage.'));
      return;
    }
    const req = indexedDB.open(getDbName(ownerScope), DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // iOS can drop the connection in the background; reopen on next use instead of failing forever.
      const forget = () => dbCache.delete(ownerScope);
      db.onclose = forget;
      db.onversionchange = () => {
        db.close();
        forget();
      };
      resolve(db);
    };
    req.onerror = () => {
      dbCache.delete(ownerScope);
      reject(req.error ?? new Error('Failed to open encrypted vault database.'));
    };
  });

  dbCache.set(ownerScope, promise);
  promise.catch(() => dbCache.delete(ownerScope));
  return promise;
}

export function loadUiPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(LS_UI_PREFS_KEY);
    if (!raw) return { ...DEFAULT_UI_PREFS };
    return { ...DEFAULT_UI_PREFS, ...(JSON.parse(raw) as Partial<UiPrefs>) };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function saveUiPrefs(prefs: UiPrefs): void {
  try {
    localStorage.setItem(LS_UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Non-fatal for UI preferences
  }
}

export async function loadVaultHeader(ownerScope: string): Promise<VaultHeader | null> {
  const db = await openVaultDb(ownerScope);
  return new Promise<VaultHeader | null>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(KEY_HEADER);
    req.onsuccess = () => resolve((req.result as VaultHeader | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultHeader(ownerScope: string, header: VaultHeader): Promise<void> {
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put(header, KEY_HEADER);
    tx.objectStore(STORE_META).put(loadUiPrefs(), KEY_UI_PREFS);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Storage transaction aborted.'));
  });
}

export function recordFailedUnlock(header: VaultHeader, nowMs = Date.now()): VaultHeader {
  const nextFailures = (header.failedAttempts || 0) + 1;
  let lockoutMs = 0;
  if (nextFailures >= 9) {
    lockoutMs = 5 * 60_000;
  } else if (nextFailures >= 7) {
    lockoutMs = 60_000;
  } else if (nextFailures >= 5) {
    lockoutMs = 15_000;
  }
  return {
    ...header,
    failedAttempts: nextFailures,
    lockoutUntilMs: lockoutMs > 0 ? nowMs + lockoutMs : 0,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export function resetFailedUnlock(header: VaultHeader): VaultHeader {
  if (header.failedAttempts === 0 && header.lockoutUntilMs === 0) return header;
  return {
    ...header,
    failedAttempts: 0,
    lockoutUntilMs: 0,
    updatedAt: new Date().toISOString(),
  };
}

/** Damaged records are skipped and counted, so one bad record never blocks the whole vault. */
export async function loadAllDecryptedDocuments(
  ownerScope: string,
  dek: CryptoKey,
): Promise<{ documents: MahderDocument[]; damagedCount: number }> {
  const db = await openVaultDb(ownerScope);
  const envelopes = await new Promise<EncryptedRecordEnvelope[]>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readonly');
    const req = tx.objectStore(STORE_DOCS).getAll();
    req.onsuccess = () => resolve((req.result as EncryptedRecordEnvelope[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  const documents: MahderDocument[] = [];
  let damagedCount = 0;
  for (const env of envelopes) {
    try {
      documents.push(await decryptDocument(dek, env));
    } catch {
      damagedCount++;
    }
  }
  return { documents, damagedCount };
}

export interface VaultChange {
  putDocs?: MahderDocument[];
  putFiles?: Record<string, Uint8Array>;
  deleteDocIds?: string[];
  deleteFileIds?: string[];
  /** Erase every paper and file first (restore with "replace"). */
  clearFirst?: boolean;
}

/** Encrypts and applies a change in one transaction: either all of it is stored, or none. */
export async function applyVaultChange(
  ownerScope: string,
  dek: CryptoKey,
  change: VaultChange,
): Promise<void> {
  const docEnvelopes: EncryptedRecordEnvelope[] = [];
  for (const doc of change.putDocs ?? []) {
    docEnvelopes.push(await encryptDocument(dek, doc));
  }
  const fileEnvelopes: EncryptedFileEnvelope[] = [];
  for (const [id, bytes] of Object.entries(change.putFiles ?? {})) {
    fileEnvelopes.push(await encryptFileBytes(dek, id, bytes));
  }
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_DOCS, STORE_FILES], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Storage transaction aborted.'));
    const docs = tx.objectStore(STORE_DOCS);
    const files = tx.objectStore(STORE_FILES);
    if (change.clearFirst) {
      docs.clear();
      files.clear();
    }
    change.deleteDocIds?.forEach((id) => docs.delete(id));
    change.deleteFileIds?.forEach((id) => files.delete(id));
    docEnvelopes.forEach((env) => docs.put(env));
    fileEnvelopes.forEach((env) => files.put(env));
  });
}

export async function loadDecryptedFile(
  ownerScope: string,
  dek: CryptoKey,
  fileId: string,
): Promise<Uint8Array | null> {
  const db = await openVaultDb(ownerScope);
  const envelope = await new Promise<EncryptedFileEnvelope | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readonly');
    const req = tx.objectStore(STORE_FILES).get(fileId);
    req.onsuccess = () => resolve(req.result as EncryptedFileEnvelope | undefined);
    req.onerror = () => reject(req.error);
  });
  if (!envelope) return null;
  return decryptFileBytes(dek, envelope);
}

export async function loadAllDecryptedFiles(
  ownerScope: string,
  dek: CryptoKey,
  fileIds: string[],
): Promise<Record<string, Uint8Array>> {
  const out: Record<string, Uint8Array> = {};
  for (const id of fileIds) {
    try {
      const bytes = await loadDecryptedFile(ownerScope, dek, id);
      if (bytes) out[id] = bytes;
    } catch {
      // A damaged file is left out; callers compare against fileIds to report it.
    }
  }
  return out;
}

export async function wipeVault(ownerScope: string): Promise<void> {
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_DOCS, STORE_FILES], 'readwrite');
    tx.objectStore(STORE_META).clear();
    tx.objectStore(STORE_DOCS).clear();
    tx.objectStore(STORE_FILES).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Storage transaction aborted.'));
  });
  try {
    // Clean any legacy v1 plaintext keys if present from earlier sessions
    localStorage.removeItem('mahder_vault_v1_docs');
    localStorage.removeItem('mahder_vault_v1_settings');
    indexedDB.deleteDatabase('mahder_vault_v1');
  } catch {
    // ignore
  }
}
