import { BellRing, FolderOpen, Settings } from 'lucide-react';
import type { ActiveTab } from '../types/document';
import type { Translations } from '../lib/i18n';

interface BottomNavProps {
  t: Translations;
  activeTab: ActiveTab;
  actionCount: number;
  onSelect: (tab: ActiveTab) => void;
}

export function BottomNav({ t, activeTab, actionCount, onSelect }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        id="nav-folder"
        type="button"
        className={`nav-item ${activeTab === 'folder' ? 'active' : ''}`}
        onClick={() => onSelect('folder')}
        aria-current={activeTab === 'folder' ? 'page' : undefined}
      >
        <FolderOpen size={20} strokeWidth={activeTab === 'folder' ? 2.1 : 1.75} />
        <span>{t.navFolder}</span>
      </button>

      <button
        id="nav-alerts"
        type="button"
        className={`nav-item ${activeTab === 'alerts' ? 'active' : ''}`}
        onClick={() => onSelect('alerts')}
        aria-current={activeTab === 'alerts' ? 'page' : undefined}
      >
        <BellRing size={20} strokeWidth={activeTab === 'alerts' ? 2.1 : 1.75} />
        <span>{t.navAlerts}</span>
        {actionCount > 0 && (
          <span className="nav-badge" aria-label={`${actionCount} alerts`}>
            {actionCount > 9 ? '9+' : actionCount}
          </span>
        )}
      </button>

      <button
        id="nav-settings"
        type="button"
        className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
        onClick={() => onSelect('settings')}
        aria-current={activeTab === 'settings' ? 'page' : undefined}
      >
        <Settings size={20} strokeWidth={activeTab === 'settings' ? 2.1 : 1.75} />
        <span>{t.navSettings}</span>
      </button>
    </nav>
  );
}
