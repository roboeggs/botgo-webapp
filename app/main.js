import { favorites, GIST_URL } from './settings.js';
import { initI18n, translations } from './i18n.js';
import { maxBreakout4h, maxTouches } from './levels.js';
import { destroyAllCharts, destroyMiniChart, initMiniChart, loadMiniCandles, updateMiniChartLabels, updateMiniChartTheme } from './mini-chart.js';
import { backToChat, initTheme, openChart } from './telegram.js';
import { renderTickerCard } from './ticker-card.js';

let allTickers = [];
let tickerLoadState = 'loading';
const state = {
  search: '',
  sort: 'fresh',
  filters: new Set(),
  minTouches: 3,
};

const expandedTickers = new Set();

async function loadTickers() {
  const list = document.getElementById('tickerList');
  try {
    const resp = await fetch(GIST_URL, { cache: 'no-store' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    allTickers = data.tickers || [];
    tickerLoadState = 'loaded';
    updateTotalBadge();
  } catch (e) {
    tickerLoadState = 'error';
    list.innerHTML = `<div class="ticker-page__error"><b>${translations.load_error}</b></div>`;
    return;
  }
  render();
}

function updateTotalBadge() {
  document.getElementById('totalBadge').textContent = allTickers.length + ' ' + translations.total;
}

function translateTickerList() {
  const list = document.getElementById('tickerList');
  if (tickerLoadState === 'loading') return;
  if (tickerLoadState === 'error') {
    list.querySelector('.ticker-page__error b').textContent = translations.load_error;
    return;
  }

  updateTotalBadge();
  const cards = list.querySelectorAll('.ticker-card');
  if (!cards.length) {
    render();
    return;
  }

  const tickers = new Map(allTickers.map(ticker => [ticker.symbol, ticker]));
  const template = document.createElement('template');
  for (const card of cards) {
    template.innerHTML = renderTickerCard(tickers.get(card.dataset.ticker));
    for (const selector of ['.ticker-card__summary', '.level-list__title', '.level-list__items']) {
      const section = card.querySelector(selector);
      if (!section) continue;
      const scrollLeft = section.scrollLeft;
      section.innerHTML = template.content.querySelector(selector).innerHTML;
      section.scrollLeft = scrollLeft;
    }
  }
}

function render() {
  if (tickerLoadState !== 'loaded') return;
  destroyAllCharts();

  const list = document.getElementById('tickerList');
  let items = [...allTickers];

  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter(t => t.symbol.toLowerCase().includes(q));
  }
  if (state.filters.has('favorites')) {
    items = items.filter(t => favorites.has(t.symbol));
  }
  if (state.filters.has('touched_recent')) {
    const limit = Date.now() - 2 * 24 * 3600_000;
    items = items.filter(t =>
      (t.levels || []).some(l => new Date(l.last_touch_time).getTime() >= limit)
    );
  }
  if (state.minTouches > 0) {
    items = items.filter(t => maxTouches(t) >= state.minTouches);
  }

  switch (state.sort) {
    case 'fresh':    items.sort((a,b) => new Date(b.updated_at) - new Date(a.updated_at)); break;
    case 'touches':  items.sort((a,b) => maxTouches(b) - maxTouches(a)); break;
    case 'breakout': items.sort((a,b) => maxBreakout4h(b) - maxBreakout4h(a)); break;
    case 'volume':   items.sort((a,b) => (b.quote_volume_24h||0) - (a.quote_volume_24h||0)); break;
    case 'az':       items.sort((a,b) => a.symbol.localeCompare(b.symbol)); break;
  }

  if (!items.length) {
    list.innerHTML = `<div class="ticker-page__empty">${translations.nothing}<br><small>${translations.nothing_sub}</small></div>`;
    return;
  }

  list.innerHTML = items.map(renderTickerCard).join('');

  list.querySelectorAll('.ticker-card').forEach(el => {
    const symbol = el.dataset.ticker;
    const ticker = items.find(item => item.symbol === symbol);

    let downX = 0, downY = 0;

    el.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    el.addEventListener('click', (e) => {
      if (e.target.closest('.ticker-card__action')) return;
      if (e.target.closest('.mini-chart__canvas')) return;
      if (e.target.closest('.mini-chart__timeframe')) return;
      if (e.target.closest('.level-list__items')) return;  // скролл уровней не сворачивает

      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) return;

      const movedX = Math.abs(e.clientX - downX);
      const movedY = Math.abs(e.clientY - downY);
      if (movedX > 8 || movedY > 8) return;

      const nowExpanded = el.classList.toggle('ticker-card--expanded');

      if (nowExpanded) {
        expandedTickers.add(symbol);
        requestAnimationFrame(() => initMiniChart(ticker));
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        expandedTickers.delete(symbol);
        destroyMiniChart(symbol);
      }
    });

    el.querySelectorAll('.mini-chart__timeframe').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tf = btn.dataset.tf;
        el.querySelectorAll('.mini-chart__timeframe').forEach(b => b.classList.toggle('mini-chart__timeframe--active', b === btn));
        loadMiniCandles(symbol, tf);
      });
    });

    const chartBtn = el.querySelector('.ticker-card__action--open-chart');
    if (chartBtn) {
      chartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openChart(chartBtn.dataset.ticker);
      });
    }

    const backBtn = el.querySelector('.ticker-card__action--back-chat');
    if (backBtn) {
      backBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        backToChat();
      });
    }

    if (expandedTickers.has(symbol)) {
      el.classList.add('ticker-card--expanded');
      requestAnimationFrame(() => initMiniChart(ticker));
    }
  });
}

document.getElementById('searchInput').addEventListener('input', e => {
  state.search = e.target.value.trim();
  render();
});

document.getElementById('sortRow').addEventListener('click', e => {
  const btn = e.target.closest('.filter-chip');
  if (!btn) return;
  document.querySelectorAll('#sortRow .filter-chip').forEach(b => b.classList.remove('filter-chip--active'));
  btn.classList.add('filter-chip--active');
  state.sort = btn.dataset.sort;
  render();
});

document.getElementById('filtersRow').addEventListener('click', e => {
  const chip = e.target.closest('.filter-chip');
  if (!chip) return;
  const filter = chip.dataset.filter;
  const isActive = !state.filters.delete(filter);
  if (isActive) state.filters.add(filter);
  chip.classList.toggle('filter-chip--active', isActive);
  render();
});

const touchInput = document.getElementById('touchMin');
touchInput.addEventListener('input', () => {
  let v = parseInt(touchInput.value, 10);
  if (isNaN(v) || v < 3) v = 3;
  state.minTouches = v;
  render();
});

initI18n(() => {
  translateTickerList();
  updateMiniChartLabels();
});
initTheme(updateMiniChartTheme);
loadTickers();
