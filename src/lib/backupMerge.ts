import type { AttachmentMeta, MahderDocument } from '../types/document';
import { base64ToBytes } from './crypto';
import type { VaultChange } from './vaultStorage';

const list = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);

/** Fills in fields older backups lack and turns v1 embedded photos into normal attachments. */
export function normalizeBackupDocument(doc: MahderDocument): {
  doc: MahderDocument;
  files: Record<string, Uint8Array>;
} {
  const files: Record<string, Uint8Array> = {};
  const attachments: AttachmentMeta[] = [...list(doc.attachments)];
  for (const photo of list(doc.photos)) {
    const comma = photo.dataUrl.indexOf(',');
    const bytes = base64ToBytes(photo.dataUrl.slice(comma + 1));
    files[photo.id] = bytes;
    attachments.push({
      id: photo.id,
      name: `${photo.label}.jpg`,
      label: photo.label,
      mimeType: photo.mimeType,
      sizeBytes: bytes.byteLength,
      width: photo.width,
      height: photo.height,
      addedAt: doc.updatedAt,
    });
  }
  const { photos: _photos, ...rest } = doc;
  return {
    doc: {
      ...rest,
      primaryNumber: doc.primaryNumber ?? '',
      primaryNumberLabel: doc.primaryNumberLabel ?? '',
      holderName: doc.holderName ?? '',
      issuer: doc.issuer ?? '',
      notes: doc.notes ?? '',
      tags: list(doc.tags),
      customFields: list(doc.customFields),
      payments: list(doc.payments),
      attachments,
    },
    files,
  };
}

/**
 * Works out what a restore should write. When merging, the most recently
 * edited copy of each paper wins, so an old backup never undoes newer edits.
 */
export function planRestore(
  current: MahderDocument[],
  incoming: MahderDocument[],
  incomingFiles: Record<string, Uint8Array>,
  replace: boolean,
): { documents: MahderDocument[]; change: VaultChange } {
  const byId = new Map(replace ? [] : current.map((d) => [d.id, d]));
  const putDocs: MahderDocument[] = [];
  const putFiles: Record<string, Uint8Array> = {};
  const deleteFileIds: string[] = [];

  for (const raw of incoming) {
    const { doc, files } = normalizeBackupDocument(raw);
    const existing = byId.get(doc.id);
    if (existing && existing.updatedAt > doc.updatedAt) continue;
    byId.set(doc.id, doc);
    putDocs.push(doc);
    const keep = new Set(doc.attachments.map((a) => a.id));
    for (const id of keep) {
      const bytes = files[id] ?? incomingFiles[id];
      if (bytes) putFiles[id] = bytes;
    }
    for (const old of existing?.attachments ?? []) {
      if (!keep.has(old.id)) deleteFileIds.push(old.id);
    }
  }

  return {
    documents: [...byId.values()],
    change: { putDocs, putFiles, deleteFileIds, clearFirst: replace },
  };
}
