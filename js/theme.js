import { S, save } from './store.js';

// Dark is the default. Theme is kept in settings (so it is part of JSON backups)
// and mirrored to a small localStorage key that the inline script in index.html reads before first paint.
export const THEME_KEY = 'camfit.theme';
export const THEME_COLORS = { dark: '#16181c', light: '#f2f1ed' };

export function currentTheme() {
  return S.settings?.theme === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme = currentTheme()) {
  const t = theme === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  root.setAttribute('data-theme', t);
  root.style.colorScheme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[t]);
  // Light mode needs dark status-bar text on iPhone Home Screen apps.
  const sb = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (sb) sb.setAttribute('content', t === 'light' ? 'default' : 'black-translucent');
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  return t;
}

export function setTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  if (S.settings) S.settings.theme = t;
  save();
  return applyTheme(t);
}

const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';

// Header pill: shows the icon and name of the mode you will switch to.
export function themeToggleHtml() {
  const t = currentTheme();
  const next = t === 'dark' ? 'light' : 'dark';
  return '<button type="button" class="theme-toggle" data-act="theme.toggle" aria-label="Switch to ' + next + ' mode" title="Switch to ' + next + ' mode">' + (t === 'dark' ? SUN : MOON) + '<span>' + (t === 'dark' ? 'Light' : 'Dark') + '</span></button>';
}

export function themeSegmentHtml() {
  const t = currentTheme();
  return '<div class="seg theme-seg" role="radiogroup" aria-label="Appearance">' +
    '<button type="button" role="radio" aria-checked="' + (t === 'dark') + '" class="' + (t === 'dark' ? 'on' : '') + '" data-act="theme.set" data-v="dark">Dark</button>' +
    '<button type="button" role="radio" aria-checked="' + (t === 'light') + '" class="' + (t === 'light' ? 'on' : '') + '" data-act="theme.set" data-v="light">Light</button>' +
    '</div>';
}

export const actions = {
  'theme.toggle'() { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); window.__rerender?.(); },
  'theme.set'(el) { setTheme(el.dataset.v); window.__rerender?.(); }
};
