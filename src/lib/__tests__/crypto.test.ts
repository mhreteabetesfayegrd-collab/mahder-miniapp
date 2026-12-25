import { describe, expect, it } from 'vitest';
import type { BackupPayload, MahderDocument } from '../../types/document';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  base64ToBytes,
  bytesToBase64,
  createVaultHeader,
  decryptBackup,
  decryptDocument,
  decryptFileBytes,
  encryptBackup,
  encryptDocument,
  encryptFileBytes,
  resetPasscodeWithRecoveryKey,
  rotatePasscode,
  unlockWithPasscode,
  unlockWithRecoveryKey,
} from '../crypto';

const SAMPLE_DOC: MahderDocument = {
  id: 'doc_secret_1',
  category: 'bank',
  title: 'Private Savings Account',
  primaryNumberLabel: 'Account No.',
  primaryNumber: '1000999888777',
  holderName: 'Selamawit Tesfaye',
  issuer: 'Local Bank',
  tags: ['bank', 'personal'],
  notes: 'Secret branch reminder 42',
  customFields: [],
  payments: [],
  attachments: [],
  createdAt: '2026-12-25T08:00:00.000Z',
  updatedAt: '2026-12-25T08:00:00.000Z',
};

describe('v2 always-encrypted vault crypto', () => {
  it('defaults to 310,000 PBKDF2-SHA256 iterations', async () => {
    expect(DEFAULT_PBKDF2_ITERATIONS).toBe(310_000);
    const { header, dek, recoveryKey } = await createVaultHeader('246810', 'pin6', 'local');
    expect(header.wrappedDekByPasscode.iterations).toBe(310_000);
    expect(header.wrappedDekByRecovery.iterations).toBe(310_000);
    expect(recoveryKey.startsWith('MHDR-')).toBe(true);

    const unlocked = await unlockWithPasscode(header, '246810');
    const env = await encryptDocument(dek, SAMPLE_DOC);
    expect(await decryptDocument(unlocked, env)).toEqual(SAMPLE_DOC);
  });

  it('wraps/unwraps DEK with passcode & recovery key and rotates credentials without losing data', async () => {
    const fast = { iterations: 1000 };
    const { header, dek, recoveryKey } = await createVaultHeader('123456', 'pin6', 'tg_42', fast);
    const env = await encryptDocument(dek, SAMPLE_DOC);

    // Ciphertext must contain zero plaintext
    expect(env.ciphertextB64).not.toContain('Private Savings');
    expect(env.ciphertextB64).not.toContain('1000999888777');
    expect(env.ciphertextB64).not.toContain('Selamawit');

    // Wrong passcode fails
    await expect(unlockWithPasscode(header, '654321')).rejects.toThrow();

    // Recovery key (even with lowercase / stripped dashes) unlocks cleanly
    const viaRecovery = await unlockWithRecoveryKey(header, recoveryKey.toLowerCase().replace(/-/g, ' '));
    expect(await decryptDocument(viaRecovery, env)).toEqual(SAMPLE_DOC);

    // Rotate passcode keeps existing encrypted document readable
    const rotated = await rotatePasscode(header, '123456', 'new-strong-phrase', 'passphrase', fast);
    await expect(unlockWithPasscode(rotated.header, '123456')).rejects.toThrow();
    expect(await decryptDocument(rotated.dek, env)).toEqual(SAMPLE_DOC);

    // Reset with recovery key works after rotation too
    const reset = await resetPasscodeWithRecoveryKey(rotated.header, recoveryKey, '998877', 'pin6', fast);
    expect(await decryptDocument(reset.dek, env)).toEqual(SAMPLE_DOC);
  });

  it('rejects tampered ciphertext and mismatched record AAD', async () => {
    const { dek } = await createVaultHeader('112233', 'pin6', 'local', { iterations: 1000 });
    const env = await encryptDocument(dek, SAMPLE_DOC);

    // Wrong document ID breaks AAD verification
    await expect(decryptDocument(dek, { ...env, id: 'doc_tampered' })).rejects.toThrow();

    // Mutated ciphertext byte fails GCM authentication tag
    const bytes = base64ToBytes(env.ciphertextB64);
    bytes[0] ^= 0xff;
    await expect(
      decryptDocument(dek, { ...env, ciphertextB64: bytesToBase64(bytes) }),
    ).rejects.toThrow();
  });

  it('encrypts and decrypts binary attachment bytes (images/PDFs)', async () => {
    const { dek } = await createVaultHeader('445566', 'pin6', 'local', { iterations: 1000 });
    const fakePdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 99, 100]);
    const fileEnv = await encryptFileBytes(dek, 'att_pdf_1', fakePdf);
    const decrypted = await decryptFileBytes(dek, fileEnv);
    expect(decrypted).toEqual(fakePdf);
    await expect(decryptFileBytes(dek, { ...fileEnv, id: 'att_other' })).rejects.toThrow();
  });

  it('encrypts and decrypts v2 .mahder.enc backup payloads including files', async () => {
    const payload: BackupPayload = {
      format: 'mahder-backup',
      version: 2,
      exportedAt: '2026-12-25T08:00:00.000Z',
      documents: [SAMPLE_DOC],
      files: { att_1: bytesToBase64(new Uint8Array([1, 2, 3, 4, 5])) },
    };

    const envelope = await encryptBackup(payload, 'backup-pass-1234', { iterations: 1000 });
    expect(envelope.version).toBe(2);
    expect(envelope.cipher).toBe('AES-256-GCM');
    expect(envelope.ciphertextB64).not.toContain('1000999888777');

    const restored = await decryptBackup(envelope, 'backup-pass-1234');
    expect(restored).toEqual(payload);
    await expect(decryptBackup(envelope, 'wrong-pass-9999')).rejects.toThrow();
  });
});
