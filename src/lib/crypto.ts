import type {
  BackupPayload,
  EncryptedBackupEnvelope,
  EncryptedFileEnvelope,
  EncryptedRecordEnvelope,
  MahderDocument,
  PasscodeKind,
  VaultHeader,
  WrappedKeyRecord,
} from '../types/document';

export const DEFAULT_PBKDF2_ITERATIONS = 310_000;

const AAD_DEK_PASSCODE = 'mahder:dek:passcode:v2';
const AAD_DEK_RECOVERY = 'mahder:dek:recovery:v2';
const AAD_BACKUP_V2 = 'mahder:backup:v2';

// Crockford Base32 alphabet without ambiguous I, L, O, U
const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function getSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto?.subtle === 'undefined') {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  return globalThis.crypto.subtle;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Generates a 120-bit entropy recovery key in Crockford Base32 grouped for easy writing:
 * MHDR-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
 */
export function generateRecoveryKey(): string {
  const randomBytes = globalThis.crypto.getRandomValues(new Uint8Array(15));
  let bits = 0;
  let value = 0;
  let encoded = '';

  for (const byte of randomBytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      encoded += CROCKFORD_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    encoded += CROCKFORD_ALPHABET[(value << (5 - bits)) & 31];
  }

  const groups: string[] = [];
  for (let i = 0; i < encoded.length; i += 4) {
    groups.push(encoded.slice(i, i + 4));
  }
  return `MHDR-${groups.join('-')}`;
}

export function normalizeRecoveryKey(input: string): string {
  const cleaned = input
    .toUpperCase()
    .replace(/[\s\-_]/g, '')
    .replace(/^MHDR/, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  return `MHDR:${cleaned}`;
}

async function deriveKek(
  secret: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const keyMaterial = await subtle.importKey(
    'raw',
    toArrayBuffer(encodeUtf8(secret)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      iterations,
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function wrapDek(
  rawDek: Uint8Array,
  secret: string,
  aad: string,
  iterations: number,
): Promise<WrappedKeyRecord> {
  const subtle = getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const kek = await deriveKek(secret, salt, iterations);
  const wrapped = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    kek,
    toArrayBuffer(rawDek),
  );
  return {
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    wrappedKeyB64: bytesToBase64(new Uint8Array(wrapped)),
    iterations,
  };
}

async function unwrapDekBytes(
  record: WrappedKeyRecord,
  secret: string,
  aad: string,
): Promise<Uint8Array> {
  const subtle = getSubtle();
  const salt = base64ToBytes(record.saltB64);
  const iv = base64ToBytes(record.ivB64);
  const wrapped = base64ToBytes(record.wrappedKeyB64);
  const kek = await deriveKek(secret, salt, record.iterations || DEFAULT_PBKDF2_ITERATIONS);
  const rawBuf = await subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    kek,
    toArrayBuffer(wrapped),
  );
  return new Uint8Array(rawBuf);
}

async function importDek(rawDek: Uint8Array): Promise<CryptoKey> {
  const subtle = getSubtle();
  return subtle.importKey(
    'raw',
    toArrayBuffer(rawDek),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function createVaultHeader(
  passcode: string,
  passcodeKind: PasscodeKind,
  ownerScope: string,
  options?: { iterations?: number },
): Promise<{ header: VaultHeader; dek: CryptoKey; recoveryKey: string }> {
  const iterations = options?.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const rawDek = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const recoveryKey = generateRecoveryKey();
  const now = new Date().toISOString();

  try {
    const wrappedDekByPasscode = await wrapDek(rawDek, passcode, AAD_DEK_PASSCODE, iterations);
    const wrappedDekByRecovery = await wrapDek(
      rawDek,
      normalizeRecoveryKey(recoveryKey),
      AAD_DEK_RECOVERY,
      iterations,
    );
    const dek = await importDek(rawDek);
    const header: VaultHeader = {
      version: 2,
      ownerScope,
      passcodeKind,
      wrappedDekByPasscode,
      wrappedDekByRecovery,
      autoLockMinutes: 3,
      lockOnHide: true,
      clipboardClearSeconds: 30,
      failedAttempts: 0,
      lockoutUntilMs: 0,
      createdAt: now,
      updatedAt: now,
    };
    return { header, dek, recoveryKey };
  } finally {
    rawDek.fill(0);
  }
}

export async function unlockWithPasscode(
  header: VaultHeader,
  passcode: string,
): Promise<CryptoKey> {
  const rawDek = await unwrapDekBytes(header.wrappedDekByPasscode, passcode, AAD_DEK_PASSCODE);
  try {
    return await importDek(rawDek);
  } finally {
    rawDek.fill(0);
  }
}

export async function unlockWithRecoveryKey(
  header: VaultHeader,
  recoveryKey: string,
): Promise<CryptoKey> {
  const rawDek = await unwrapDekBytes(
    header.wrappedDekByRecovery,
    normalizeRecoveryKey(recoveryKey),
    AAD_DEK_RECOVERY,
  );
  try {
    return await importDek(rawDek);
  } finally {
    rawDek.fill(0);
  }
}

export async function rotatePasscode(
  header: VaultHeader,
  currentPasscode: string,
  newPasscode: string,
  newKind: PasscodeKind,
  options?: { iterations?: number },
): Promise<{ header: VaultHeader; dek: CryptoKey }> {
  const iterations = options?.iterations ?? header.wrappedDekByPasscode.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const rawDek = await unwrapDekBytes(header.wrappedDekByPasscode, currentPasscode, AAD_DEK_PASSCODE);
  try {
    const wrappedDekByPasscode = await wrapDek(rawDek, newPasscode, AAD_DEK_PASSCODE, iterations);
    const dek = await importDek(rawDek);
    return {
      header: {
        ...header,
        passcodeKind: newKind,
        wrappedDekByPasscode,
        failedAttempts: 0,
        lockoutUntilMs: 0,
        updatedAt: new Date().toISOString(),
      },
      dek,
    };
  } finally {
    rawDek.fill(0);
  }
}

export async function resetPasscodeWithRecoveryKey(
  header: VaultHeader,
  recoveryKey: string,
  newPasscode: string,
  newKind: PasscodeKind,
  options?: { iterations?: number },
): Promise<{ header: VaultHeader; dek: CryptoKey }> {
  const iterations = options?.iterations ?? header.wrappedDekByPasscode.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const rawDek = await unwrapDekBytes(
    header.wrappedDekByRecovery,
    normalizeRecoveryKey(recoveryKey),
    AAD_DEK_RECOVERY,
  );
  try {
    const wrappedDekByPasscode = await wrapDek(rawDek, newPasscode, AAD_DEK_PASSCODE, iterations);
    const dek = await importDek(rawDek);
    return {
      header: {
        ...header,
        passcodeKind: newKind,
        wrappedDekByPasscode,
        failedAttempts: 0,
        lockoutUntilMs: 0,
        updatedAt: new Date().toISOString(),
      },
      dek,
    };
  } finally {
    rawDek.fill(0);
  }
}

export async function encryptDocument(
  dek: CryptoKey,
  doc: MahderDocument,
): Promise<EncryptedRecordEnvelope> {
  const subtle = getSubtle();
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const aad = `mahder:doc:v2:${doc.id}`;
  const plaintext = encodeUtf8(JSON.stringify(doc));
  const ciphertext = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    dek,
    toArrayBuffer(plaintext),
  );
  return {
    id: doc.id,
    v: 2,
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(ciphertext)),
    updatedAt: doc.updatedAt,
  };
}

export async function decryptDocument(
  dek: CryptoKey,
  envelope: EncryptedRecordEnvelope,
): Promise<MahderDocument> {
  if (!envelope || envelope.v !== 2 || !envelope.id || !envelope.ivB64 || !envelope.ciphertextB64) {
    throw new Error('Invalid encrypted document envelope.');
  }
  const subtle = getSubtle();
  const iv = base64ToBytes(envelope.ivB64);
  const ciphertext = base64ToBytes(envelope.ciphertextB64);
  const aad = `mahder:doc:v2:${envelope.id}`;
  const plaintext = await subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    dek,
    toArrayBuffer(ciphertext),
  );
  const parsed = JSON.parse(new TextDecoder().decode(plaintext)) as Partial<MahderDocument>;
  return {
    ...(parsed as MahderDocument),
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    customFields: Array.isArray(parsed.customFields) ? parsed.customFields : [],
    payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
  };
}

export async function encryptFileBytes(
  dek: CryptoKey,
  fileId: string,
  bytes: Uint8Array,
): Promise<EncryptedFileEnvelope> {
  const subtle = getSubtle();
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const aad = `mahder:file:v2:${fileId}`;
  const ciphertext = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    dek,
    toArrayBuffer(bytes),
  );
  return {
    id: fileId,
    v: 2,
    ivB64: bytesToBase64(iv),
    ciphertext,
    updatedAt: new Date().toISOString(),
  };
}

export async function decryptFileBytes(
  dek: CryptoKey,
  envelope: EncryptedFileEnvelope,
): Promise<Uint8Array> {
  if (!envelope || envelope.v !== 2 || !envelope.id || !envelope.ivB64 || !envelope.ciphertext) {
    throw new Error('Invalid encrypted file envelope.');
  }
  const subtle = getSubtle();
  const iv = base64ToBytes(envelope.ivB64);
  const aad = `mahder:file:v2:${envelope.id}`;
  const plainBuf = await subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(aad)),
    },
    dek,
    envelope.ciphertext,
  );
  return new Uint8Array(plainBuf);
}

export async function encryptBackup(
  payload: BackupPayload,
  passphrase: string,
  options?: { iterations?: number },
): Promise<EncryptedBackupEnvelope> {
  const subtle = getSubtle();
  const iterations = options?.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKek(passphrase, salt, iterations);
  const plaintext = encodeUtf8(JSON.stringify(payload));
  const ciphertext = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encodeUtf8(AAD_BACKUP_V2)),
    },
    key,
    toArrayBuffer(plaintext),
  );
  return {
    format: 'mahder-encrypted-backup',
    version: 2,
    kdf: 'PBKDF2-SHA256',
    cipher: 'AES-256-GCM',
    iterations,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(ciphertext)),
    aad: AAD_BACKUP_V2,
    exportedAt: payload.exportedAt,
  };
}

export async function decryptBackup(
  envelope: EncryptedBackupEnvelope,
  passphrase: string,
): Promise<BackupPayload> {
  if (
    !envelope ||
    envelope.format !== 'mahder-encrypted-backup' ||
    (envelope.version !== 1 && envelope.version !== 2) ||
    envelope.cipher !== 'AES-256-GCM' ||
    !envelope.saltB64 ||
    !envelope.ivB64 ||
    !envelope.ciphertextB64
  ) {
    throw new Error('Invalid Mahder backup file.');
  }
  const subtle = getSubtle();
  const salt = base64ToBytes(envelope.saltB64);
  const iv = base64ToBytes(envelope.ivB64);
  const ciphertext = base64ToBytes(envelope.ciphertextB64);
  const iterations = envelope.iterations || (envelope.version === 2 ? DEFAULT_PBKDF2_ITERATIONS : 100_000);
  const key = await deriveKek(passphrase, salt, iterations);

  const decryptParams: AesGcmParams = {
    name: 'AES-GCM',
    iv: toArrayBuffer(iv),
    ...(envelope.version === 2
      ? { additionalData: toArrayBuffer(encodeUtf8(envelope.aad || AAD_BACKUP_V2)) }
      : {}),
  };

  const plaintext = await subtle.decrypt(decryptParams, key, toArrayBuffer(ciphertext));
  const parsed = JSON.parse(new TextDecoder().decode(plaintext)) as BackupPayload;
  if (!parsed || parsed.format !== 'mahder-backup' || !Array.isArray(parsed.documents)) {
    throw new Error('Backup contents are corrupted.');
  }
  return parsed;
}
