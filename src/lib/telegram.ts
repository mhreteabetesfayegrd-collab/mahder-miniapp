export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: {
    user?: TelegramUser;
    start_param?: string;
  };
  colorScheme?: 'light' | 'dark';
  viewportStableHeight?: number;
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  disableVerticalSwipes?: () => void;
  enableVerticalSwipes?: () => void;
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  onEvent?: (eventType: string, cb: () => void) => void;
  offEvent?: (eventType: string, cb: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function isInsideTelegram(): boolean {
  const wa = getWebApp();
  return Boolean(wa && wa.initData && wa.initData.length > 0);
}

function syncViewportVar(): void {
  const wa = getWebApp();
  if (wa?.viewportStableHeight && typeof document !== 'undefined') {
    document.documentElement.style.setProperty(
      '--tg-viewport-stable-height',
      `${wa.viewportStableHeight}px`,
    );
  }
}

export function initTelegram(): () => void {
  const wa = getWebApp();
  if (!wa) return () => {};
  try {
    wa.ready();
    wa.expand();
    syncViewportVar();
    wa.onEvent?.('viewportChanged', syncViewportVar);
    return () => {
      wa.offEvent?.('viewportChanged', syncViewportVar);
    };
  } catch {
    return () => {};
  }
}

/**
 * Reads the user straight from the launch URL. Needed when telegram.org is blocked and the
 * SDK script never loads: without it the app would open a different, empty vault.
 */
export function parseLaunchUser(hash: string): TelegramUser | null {
  try {
    const initData = new URLSearchParams(hash.replace(/^#/, '')).get('tgWebAppData');
    const user = initData && new URLSearchParams(initData).get('user');
    if (!user) return null;
    const parsed = JSON.parse(user) as TelegramUser;
    return typeof parsed.id === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export function getTelegramUser(): TelegramUser | null {
  return getWebApp()?.initDataUnsafe?.user ?? parseLaunchUser(window.location.hash);
}

export function getTelegramUserId(): number | null {
  const id = getTelegramUser()?.id;
  return typeof id === 'number' && Number.isFinite(id) ? id : null;
}

export function getTelegramStartParam(): string | null {
  const wa = getWebApp();
  if (wa?.initDataUnsafe?.start_param) {
    return wa.initDataUnsafe.start_param.trim().toLowerCase();
  }
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const startApp = params.get('startapp') || params.get('tgWebAppStartParam');
    if (startApp) return startApp.trim().toLowerCase();
  }
  return null;
}

export function setTelegramClosingConfirmation(enabled: boolean): void {
  const wa = getWebApp();
  if (!wa) return;
  try {
    if (enabled) {
      wa.enableClosingConfirmation?.();
    } else {
      wa.disableClosingConfirmation?.();
    }
  } catch {
    // Older Telegram clients ignore this
  }
}

export function setTelegramVerticalSwipes(enabled: boolean): void {
  const wa = getWebApp();
  if (!wa) return;
  try {
    if (enabled) {
      wa.enableVerticalSwipes?.();
    } else {
      wa.disableVerticalSwipes?.();
    }
  } catch {
    // Older Telegram clients ignore this
  }
}

export function getTelegramColorScheme(): 'light' | 'dark' | null {
  const wa = getWebApp();
  if (wa?.colorScheme === 'light' || wa?.colorScheme === 'dark') {
    return wa.colorScheme;
  }
  return null;
}

export function syncTelegramTheme(isDark: boolean): void {
  const wa = getWebApp();
  if (!wa) return;
  const bg = isDark ? '#1A1614' : '#F8F5EF';
  try {
    wa.setHeaderColor?.(bg);
    wa.setBackgroundColor?.(bg);
  } catch {
    // Older Telegram clients may ignore custom hex colors
  }
}

export function subscribeTelegramTheme(onChange: () => void): () => void {
  const wa = getWebApp();
  if (!wa?.onEvent || !wa?.offEvent) return () => {};
  wa.onEvent('themeChanged', onChange);
  return () => wa.offEvent?.('themeChanged', onChange);
}

export function triggerHaptic(
  kind: 'light' | 'medium' | 'success' | 'warning' | 'error' | 'selection',
): void {
  const h = getWebApp()?.HapticFeedback;
  if (!h) return;
  try {
    if (kind === 'selection') {
      h.selectionChanged();
    } else if (kind === 'success' || kind === 'warning' || kind === 'error') {
      h.notificationOccurred(kind);
    } else {
      h.impactOccurred(kind);
    }
  } catch {
    // ignore
  }
}

export function bindTelegramBackButton(visible: boolean, handler: () => void): () => void {
  const bb = getWebApp()?.BackButton;
  if (!bb) return () => {};
  try {
    if (visible) {
      bb.show();
      bb.onClick(handler);
      return () => {
        bb.offClick(handler);
      };
    }
    bb.hide();
    return () => {};
  } catch {
    return () => {};
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function shareText(text: string, title?: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }
  const wa = getWebApp();
  if (isInsideTelegram() && wa?.openTelegramLink) {
    try {
      const encoded = encodeURIComponent(text);
      wa.openTelegramLink(`https://t.me/share/url?url=${encoded}`);
      return 'shared';
    } catch {
      // fall through
    }
  }
  const copied = await copyToClipboard(text);
  return copied ? 'copied' : 'failed';
}
