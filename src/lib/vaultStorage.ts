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
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbCache.delete(ownerScope);
      reject(req.error ?? new Error('Failed to open encrypted vault database.'));
    };
  });

  dbCache.set(ownerScope, promise);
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

export async function loadAllDecryptedDocuments(
  ownerScope: string,
  dek: CryptoKey,
): Promise<MahderDocument[]> {
  const db = await openVaultDb(ownerScope);
  const envelopes = await new Promise<EncryptedRecordEnvelope[]>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readonly');
    const req = tx.objectStore(STORE_DOCS).getAll();
    req.onsuccess = () => resolve((req.result as EncryptedRecordEnvelope[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  const results: MahderDocument[] = [];
  for (const env of envelopes) {
    results.push(await decryptDocument(dek, env));
  }
  return results;
}

export async function saveEncryptedDocument(
  ownerScope: string,
  dek: CryptoKey,
  doc: MahderDocument,
): Promise<void> {
  const envelope = await encryptDocument(dek, doc);
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    tx.objectStore(STORE_DOCS).put(envelope);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteEncryptedDocument(
  ownerScope: string,
  docId: string,
  attachmentIds: string[] = [],
): Promise<void> {
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const stores = attachmentIds.length > 0 ? [STORE_DOCS, STORE_FILES] : [STORE_DOCS];
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore(STORE_DOCS).delete(docId);
    if (attachmentIds.length > 0) {
      const fileStore = tx.objectStore(STORE_FILES);
      for (const fileId of attachmentIds) {
        fileStore.delete(fileId);
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function replaceAllEncryptedDocuments(
  ownerScope: string,
  dek: CryptoKey,
  docs: MahderDocument[],
): Promise<void> {
  const envelopes: EncryptedRecordEnvelope[] = [];
  for (const doc of docs) {
    envelopes.push(await encryptDocument(dek, doc));
  }
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    store.clear();
    for (const env of envelopes) {
      store.put(env);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveEncryptedFile(
  ownerScope: string,
  dek: CryptoKey,
  fileId: string,
  bytes: Uint8Array,
): Promise<void> {
  const envelope = await encryptFileBytes(dek, fileId, bytes);
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readwrite');
    tx.objectStore(STORE_FILES).put(envelope);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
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
    const bytes = await loadDecryptedFile(ownerScope, dek, id);
    if (bytes) {
      out[id] = bytes;
    }
  }
  return out;
}

export async function deleteEncryptedFile(ownerScope: string, fileId: string): Promise<void> {
  const db = await openVaultDb(ownerScope);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readwrite');
    tx.objectStore(STORE_FILES).delete(fileId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function wipeVault(ownerScope: string): Promise<void> {
  try {
    const db = await openVaultDb(ownerScope);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_DOCS, STORE_FILES], 'readwrite');
      tx.objectStore(STORE_META).clear();
      tx.objectStore(STORE_DOCS).clear();
      tx.objectStore(STORE_FILES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore if already empty
  }
  try {
    // Clean any legacy v1 plaintext keys if present from earlier sessions
    localStorage.removeItem('mahder_vault_v1_docs');
    localStorage.removeItem('mahder_vault_v1_settings');
    indexedDB.deleteDatabase('mahder_vault_v1');
  } catch {
    // ignore
  }
}
