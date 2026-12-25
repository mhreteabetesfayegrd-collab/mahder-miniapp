import { Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Translations } from '../lib/i18n';

interface QrModalProps {
  title: string;
  value: string;
  t: Translations;
  onCopy: (text: string) => void;
  onClose: () => void;
}

export function QrModal({ title, value, t, onCopy, onClose }: QrModalProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!value.trim()) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(value.trim(), {
      width: 420,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#29201A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value]);

  return (
    <div
      className="sheet-backdrop centered"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel modal-card">
        <div className="sheet-header">
          <div>
            <h2 id="qr-modal-title" className="sheet-title">
              {t.qrTitle}
            </h2>
            <p className="field-hint">{title}</p>
          </div>
          <button
            id="btn-close-qr"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="qr-container">
            {value.trim() ? (
              <>
                <div className="qr-frame">
                  {dataUrl ? (
                    <img id="qr-code-image" src={dataUrl} alt={`QR code for ${title}`} />
                  ) : (
                    <div style={{ width: 210, height: 210, display: 'grid', placeItems: 'center' }}>
                      …
                    </div>
                  )}
                </div>
                <p className="field-hint">{t.qrSubtitle}</p>
                <div className="qr-value-box" id="qr-encoded-value">
                  {value}
                </div>
                <p className="field-hint">{t.qrLocalNote}</p>
                <button
                  id="btn-copy-qr-value"
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => onCopy(value)}
                >
                  <Copy size={17} />
                  <span>{t.qrCopyValue}</span>
                </button>
              </>
            ) : (
              <p className="field-hint">{t.qrEmpty}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
