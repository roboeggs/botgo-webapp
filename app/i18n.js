import { LANG } from './settings.js';

const I18N = {
  ru: {
    title: '📊 Активные уровни',
    dark_theme: 'Тёмная тема',
    search_ph: 'Поиск тикера...',
    sort_fresh: '🕐 Обновлено',
    sort_touches: '👆 Касания',
    sort_breakout: '🎯 Пробой',
    sort_volume: '📊 Объём',
    sort_az: '🔤 A→Z',
    filter_fav: '❤️ Избранные',
    filter_touched_recent: '📅 Касались ≤2д',
    min_touches: 'Мин. касаний:',
    loading: 'Загрузка...',
    footer_hint: 'Нажми на карточку, чтобы открыть график и уровни',
    total: 'монет',
    nothing: 'Ничего не найдено',
    nothing_sub: 'Попробуй изменить фильтры',
    load_error: 'Не удалось загрузить данные',
    col_ticker: 'Тикер',
    col_touches: 'Касаний',
    col_prob: 'Пробой',
    col_levels: 'Уровни',
    fav_label: '❤️ Избранное',
    levels_title: 'Уровни',
    levels_scroll_hint: '← прокрути →',
    first_touch_short: '1-е:',
    last_touch_short: 'Посл:',
    age_short: 'Возраст:',
    support: 'Support',
    resistance: 'Resistance',
    support_full: '🟢 Поддержка',
    resistance_full: '🔴 Сопротивление',
    open_chart: '📈 TradingView',
    back_chat: '💬 В чат',
    chart_loading: 'Загрузка свечей…',
    chart_error: 'Ошибка загрузки Binance',
    days_short: 'д',
    hours_short: 'ч',
    just_created: 'только создан',
  },
  en: {
    title: '📊 Active Levels',
    dark_theme: 'Dark theme',
    search_ph: 'Search ticker...',
    sort_fresh: '🕐 Updated',
    sort_touches: '👆 Touches',
    sort_breakout: '🎯 Breakout',
    sort_volume: '📊 Volume',
    sort_az: '🔤 A→Z',
    filter_fav: '❤️ Favorites',
    filter_touched_recent: '📅 Touched ≤2d',
    min_touches: 'Min touches:',
    loading: 'Loading...',
    footer_hint: 'Tap card to open chart & levels',
    total: 'coins',
    nothing: 'Nothing found',
    nothing_sub: 'Try adjusting filters',
    load_error: 'Failed to load data',
    col_ticker: 'Ticker',
    col_touches: 'Touches',
    col_prob: 'Breakout',
    col_levels: 'Levels',
    fav_label: '❤️ Favorite',
    levels_title: 'Levels',
    levels_scroll_hint: '← scroll →',
    first_touch_short: '1st:',
    last_touch_short: 'Last:',
    age_short: 'Age:',
    support: 'Support',
    resistance: 'Resistance',
    support_full: '🟢 Support',
    resistance_full: '🔴 Resistance',
    open_chart: '📈 TradingView',
    back_chat: '💬 Back to Chat',
    chart_loading: 'Loading candles…',
    chart_error: 'Binance load error',
    days_short: 'd',
    hours_short: 'h',
    just_created: 'just created',
  }
};
export const translations = I18N[LANG] || I18N.ru;

export function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (translations[k]) el.textContent = translations[k];
  });
  document.getElementById('title').textContent = translations.title;
  const search = document.getElementById('searchInput');
  search.placeholder = translations.search_ph;
  search.setAttribute('aria-label', translations.search_ph);
  document.querySelector('.ticker-page__hint').textContent = translations.footer_hint;
}
