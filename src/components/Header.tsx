import { Lock } from 'lucide-react';
import type { Language } from '../types/document';
import type { Translations } from '../lib/i18n';
import type { TelegramUser } from '../lib/telegram';
import { TibebRule } from './TibebRule';

interface HeaderProps {
  t: Translations;
  language: Language;
  telegramUser: TelegramUser | null;
  hasPin: boolean;
  onToggleLanguage: () => void;
  onLockNow: () => void;
}

export function MahderLogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4.2l1.8 2h7A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z"
        fill="currentColor"
        fillOpacity="0.95"
      />
      <rect x="7" y="11" width="10" height="1.8" rx="0.9" fill="var(--accent-primary)" />
      <rect x="7" y="14.4" width="6.2" height="1.8" rx="0.9" fill="var(--accent-ochre)" />
    </svg>
  );
}

export function Header({
  t,
  language,
  telegramUser,
  hasPin,
  onToggleLanguage,
  onLockNow,
}: HeaderProps) {
  const firstName = telegramUser?.first_name?.trim();
  const subtitle = firstName ? `${t.greetingPrefix}, ${firstName}` : t.tagline;

  return (
    <header className="app-header">
      <div className="app-header-row">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <MahderLogoMark size={22} />
          </div>
          <div className="brand-text">
            <h1 className="brand-title">
              <span>{t.appName}</span>
              <span className="brand-title-alt">{t.appNameAlt}</span>
            </h1>
            <p className="brand-subtitle">{subtitle}</p>
          </div>
        </div>

        <div className="header-actions">
          {hasPin && (
            <button
              id="btn-lock-header"
              type="button"
              className="icon-btn"
              onClick={onLockNow}
              aria-label={t.lockNowBtn}
              title={t.lockNowBtn}
            >
              <Lock size={18} strokeWidth={1.9} />
            </button>
          )}
          <button
            id="btn-lang-toggle"
            type="button"
            className="lang-toggle"
            onClick={onToggleLanguage}
            aria-label="Switch language between Amharic and English"
          >
            <span>{language === 'en' ? 'አማ' : 'EN'}</span>
          </button>
        </div>
      </div>
      <TibebRule />
    </header>
  );
}
