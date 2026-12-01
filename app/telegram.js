import { THEME } from './settings.js';
import { translations } from './i18n.js';

const telegramColors = {
  bg_color: '--bg',
  text_color: '--text',
  hint_color: '--hint',
  button_color: '--button',
  button_text_color: '--button-text',
  secondary_bg_color: '--secondary-bg',
};

export function initTheme(onChange) {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'botgo.theme';
  const isTheme = value => value === 'light' || value === 'dark';
  let preference = isTheme(THEME) ? THEME : 'auto';
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (isTheme(saved)) preference = saved;
  } catch {}

  function applyTheme() {
    const telegram = window.Telegram?.WebApp;
    const automatic = preference === 'auto';
    const dark = automatic ? (telegram?.colorScheme ?? (systemTheme.matches ? 'dark' : 'light')) === 'dark' : preference === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    for (const [key, variable] of Object.entries(telegramColors)) {
      const value = automatic && telegram?.themeParams?.[key];
      if (value) root.style.setProperty(variable, value);
      else root.style.removeProperty(variable);
    }
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.textContent = dark ? '\u2600' : '\u263e';
    onChange();
  }

  toggle.setAttribute('aria-label', translations.dark_theme);
  toggle.title = translations.dark_theme;
  toggle.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { window.localStorage.setItem(storageKey, preference); } catch {}
    applyTheme();
  });
  systemTheme.addEventListener('change', applyTheme);
  window.Telegram?.WebApp?.onEvent?.('themeChanged', applyTheme);
  applyTheme();
}

window.addEventListener('DOMContentLoaded', () => {
  const telegram = window.Telegram?.WebApp;
  if (!telegram) return;
  try {
    telegram.ready();
    telegram.expand();
  } catch {}
});

export function backToChat() {
  const tg = window.Telegram?.WebApp;
  if (tg && typeof tg.close === 'function') {
    try { tg.close(); return; } catch (e) {}
  }
  window.close();
}

export function openChart(ticker) {
  const url = `https://www.tradingview.com/chart/?symbol=BINANCE:${ticker}`;
  const tg = window.Telegram?.WebApp;
  if (tg && typeof tg.openLink === 'function') {
    try { tg.openLink(url); return; } catch (e) {}
  }
  window.open(url, '_blank');
}
