import type { AttachmentMeta } from '../types/document';

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

function makeId(): string {
  return `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export interface PreparedAttachment {
  meta: AttachmentMeta;
  bytes: Uint8Array;
}

/**
 * Prepares an uploaded image (auto-compressed via Canvas to JPEG bytes)
 * or PDF document (raw bytes, max 5 MB) for encrypted storage.
 */
export async function prepareAttachmentFile(
  file: File,
  label: AttachmentMeta['label'],
  maxDim = 1600,
  quality = 0.82,
): Promise<PreparedAttachment> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new Error('FILE_TOO_LARGE');
    }
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    return {
      meta: {
        id: makeId(),
        name: file.name || 'document.pdf',
        label: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: bytes.byteLength,
        addedAt: new Date().toISOString(),
      },
      bytes,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      el.src = objectUrl;
    });

    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const bytes = dataUrlToBytes(dataUrl);

    if (bytes.byteLength > MAX_ATTACHMENT_BYTES) {
      throw new Error('FILE_TOO_LARGE');
    }

    return {
      meta: {
        id: makeId(),
        name: file.name || `${label}.jpg`,
        label,
        mimeType,
        sizeBytes: bytes.byteLength,
        width,
        height,
        addedAt: new Date().toISOString(),
      },
      bytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function bytesToObjectUrl(bytes: Uint8Array, mimeType: string): string {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  return URL.createObjectURL(blob);
}
