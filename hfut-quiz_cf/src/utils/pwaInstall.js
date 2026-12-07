// Capture the browser's one-use installation event before the asynchronous app startup.
const DISMISS_KEY = 'qbank:pwa-install-dismissed';
const INSTALLED_KEY = 'qbank:pwa-installed';
export const INSTALL_REMINDER_INTERVAL = 7 * 24 * 60 * 60 * 1000;
const DISPLAY_MODE = '(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)';
const listeners = new Set();
let enabled = false;
let initialized = false;
let deferredPrompt = null;
let snapshot = 'none';
let dismissedAt = 0;
let installed = false;

function read(key) { try { return window.localStorage.getItem(key); } catch { return null; } }
function write(key, value) { try { window.localStorage.setItem(key, value); } catch { /* private browsing */ } }
function remove(key) { try { window.localStorage.removeItem(key); } catch { /* private browsing */ } }

export function isStandalone(win = window) {
  return win.matchMedia(DISPLAY_MODE).matches || win.navigator.standalone === true ||
    String(win.document.referrer || '').startsWith('android-app://');
}

export function installMode({ enabled, standalone, installed, native, ua, platform, touchPoints }) {
  if (!enabled || standalone || installed) return 'none';
  if (native) return 'native';
  if (/MicroMessenger/i.test(ua)) return 'wechat';
  if (/iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1)) return 'ios';
  if (/Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/i.test(ua)) return 'mac';
  return 'manual';
}
function refresh() {
  const nav = window.navigator;
  const next = installMode({
    enabled, standalone: isStandalone(), installed, native: Boolean(deferredPrompt),
    ua: nav.userAgent, platform: nav.platform, touchPoints: nav.maxTouchPoints,
  });
  if (next === snapshot) return;
  snapshot = next;
  listeners.forEach(listener => listener());
}
export const getInstallMode = () => snapshot;
export function subscribeInstallMode(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function initializePwaInstall(allow) {
  if (initialized) return;
  initialized = true;
  enabled = allow;
  if (!enabled) return;
  dismissedAt = Number(read(DISMISS_KEY)) || 0;
  installed = read(INSTALLED_KEY) === '1';
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    // A new eligible event is evidence that the application is installable again.
    installed = false;
    remove(INSTALLED_KEY);
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    write(INSTALLED_KEY, '1');
    refresh();
  });
  const media = window.matchMedia(DISPLAY_MODE);
  if (media.addEventListener) media.addEventListener('change', refresh);
  else media.addListener?.(refresh);
  window.addEventListener('storage', event => {
    if (event.key === DISMISS_KEY) dismissedAt = Number(event.newValue) || 0;
    if (event.key === INSTALLED_KEY) { installed = event.newValue === '1'; refresh(); }
  });
  refresh();
}
export function shouldAutoOffer(mode, now = Date.now()) {
  return ['native', 'ios', 'mac', 'wechat'].includes(mode) && now - dismissedAt >= INSTALL_REMINDER_INTERVAL;
}
export function dismissPwaInstall() {
  dismissedAt = Date.now();
  write(DISMISS_KEY, String(dismissedAt));
}
export function openPwaInstall() {
  if (snapshot !== 'none') window.dispatchEvent(new Event('qbank:open-pwa-install'));
}
export async function promptPwaInstall() {
  const event = deferredPrompt;
  if (!event) return 'unavailable';
  deferredPrompt = null;
  try {
    // Call synchronously from the button click, before any await, to preserve user activation.
    await event.prompt();
    const choice = await event.userChoice;
    dismissPwaInstall();
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    return 'unavailable';
  } finally {
    refresh();
  }
}
