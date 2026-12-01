import { favorites } from './settings.js';
import { formatLevelCount, translations } from './i18n.js';
import {
  calculateLevelAge, formatPrice, formatShortDate, isLevelSupport,
  maxBreakout4h, maxTouches, mlBadgeClass,
} from './levels.js';

export function renderTickerCard(ticker) {
  const isFav = favorites.has(ticker.symbol);
  const touches = maxTouches(ticker);
  const prob = maxBreakout4h(ticker);
  const probText = prob ? Math.round(prob * 100) + '%' : '—';
  const levels = ticker.levels || [];
  const hasLevels = levels.length > 0;

  // Компактные карточки уровней (горизонтальный скролл)
  const levelMiniCards = levels.map((lvl, idx) => {
    const isSup = isLevelSupport(lvl, ticker.current_price);
    const lvlTouches = lvl.touch_count || 0;
    const lvlProb = lvl.ml && lvl.ml.breakout_4h != null ? lvl.ml.breakout_4h : null;
    const lvlProbText = lvlProb != null ? Math.round(lvlProb * 100) + '%' : '—';
    const priceText = formatPrice(lvl.center ?? lvl.price);
    const age = calculateLevelAge(lvl.first_touch_time, lvl.last_touch_time);
    const typeLabel = isSup ? translations.support : translations.resistance;

    return `
      <div class="level-card">
        <div class="level-card__header">
          <span class="level-card__type ${isSup ? 'level-card__type--support' : 'level-card__type--resistance'}">${typeLabel}</span>
          <span class="level-card__index">#${idx + 1}</span>
        </div>
        <div class="level-card__price">${priceText}</div>
        <div class="level-card__meta">
          <span class="level-card__touches">${lvlTouches}t</span>
          <span class="probability-badge ${mlBadgeClass(lvlProb)}">${lvlProbText}</span>
        </div>
        <div class="level-card__times">
          <div class="level-card__time">
            <span>${translations.first_touch_short}</span>
            <span>${formatShortDate(lvl.first_touch_time)}</span>
          </div>
          <div class="level-card__time">
            <span>${translations.last_touch_short}</span>
            <span>${formatShortDate(lvl.last_touch_time)}</span>
          </div>
          <div class="level-card__time">
            <span>${translations.age_short}</span>
            <span>${age}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="ticker-card" data-ticker="${ticker.symbol}">
      <div class="ticker-card__summary">
        <div class="ticker-card__identity">
          <span class="ticker-card__symbol">${ticker.symbol}</span>
          ${isFav ? `<span class="ticker-card__favorite">${translations.fav_label}</span>` : ''}
        </div>
        <div class="ticker-card__value">${touches}</div>
        <div>
          <span class="probability-badge ${mlBadgeClass(prob)}">${probText}</span>
        </div>
        <div class="ticker-card__levels-info">
          <div class="ticker-card__levels-count">
            <span class="ticker-card__indicator ${hasLevels ? 'ticker-card__indicator--green' : 'ticker-card__indicator--gray'}"></span>
            <span class="ticker-card__value">${formatLevelCount(levels.length)}</span>
          </div>
          <span class="ticker-card__chevron">▼</span>
        </div>
      </div>

      ${hasLevels ? `
        <div class="ticker-card__details">

          <!-- 1. ГРАФИК (первым) -->
          <div class="mini-chart">
            <div class="mini-chart__timeframes">
              <button class="mini-chart__timeframe" data-tf="5m">5m</button>
              <button class="mini-chart__timeframe" data-tf="15m">15m</button>
              <button class="mini-chart__timeframe mini-chart__timeframe--active" data-tf="1h">1h</button>
              <button class="mini-chart__timeframe" data-tf="4h">4h</button>
              <button class="mini-chart__timeframe" data-tf="1d">1d</button>
            </div>
            <div class="mini-chart__plot" data-chart-for="${ticker.symbol}">
              <div class="mini-chart__canvas"></div>
              <div class="mini-chart__status" data-i18n="chart_loading">${translations.chart_loading}</div>
            </div>
          </div>

          <!-- 2. УРОВНИ (горизонтальный скролл) -->
          <div class="level-list">
            <div class="level-list__title">
              <span>${translations.levels_title} (${levels.length})</span>
              <span class="level-list__hint">${translations.levels_scroll_hint}</span>
            </div>
            <div class="level-list__items">
              ${levelMiniCards}
            </div>
          </div>

          <!-- 3. КНОПКИ -->
          <div class="ticker-card__actions">
            <button class="ticker-card__action ticker-card__action--open-chart" data-i18n="open_chart" data-ticker="${ticker.symbol}">
              ${translations.open_chart}
            </button>
            <button class="ticker-card__action ticker-card__action--back-chat" data-i18n="back_chat" data-ticker="${ticker.symbol}">
              ${translations.back_chat}
            </button>
          </div>

        </div>
      ` : ''}
    </div>`;
}
