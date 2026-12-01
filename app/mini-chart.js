import { translations } from './i18n.js';
import { formatPrice, isLevelSupport } from './levels.js';

const chartStates = new Map();

function getChartTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  return {
    bg: dark ? '#131722' : '#ffffff',
    text: dark ? '#d1d4dc' : '#131722',
    grid: dark ? '#242936' : '#edf0f3',
    border: dark ? '#363a45' : '#e0e3eb',
    green: '#089981',
    red: '#f23645',
  };
}

function chartColors(theme) {
  return {
    layout: { background: { type: 'solid', color: theme.bg }, textColor: theme.text },
    grid: { vertLines: { color: theme.grid }, horzLines: { color: theme.grid } },
    rightPriceScale: { borderColor: theme.border },
    timeScale: { borderColor: theme.border },
  };
}

export function updateMiniChartTheme() {
  const colors = chartColors(getChartTheme());
  for (const { chart } of chartStates.values()) chart.applyOptions(colors);
}

export function destroyMiniChart(symbol) {
  const st = chartStates.get(symbol);
  if (!st) return;
  if (st.ws) { try { st.ws.close(); } catch (e) {} }
  if (st.chart) { try { st.chart.remove(); } catch (e) {} }
  chartStates.delete(symbol);
}

export function destroyAllCharts() {
  for (const symbol of [...chartStates.keys()]) {
    destroyMiniChart(symbol);
  }
}

function readPrice(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined;
  const price = Number(value);
  return Number.isFinite(price) ? price : undefined;
}

function pricePrecision(prices) {
  return prices.reduce((precision, price) => {
    const [coefficient, exponent = '0'] = String(price).split('e');
    const decimals = coefficient.split('.')[1]?.length ?? 0;
    return Math.min(12, Math.max(precision, decimals - Number(exponent)));
  }, 2);
}

function priceFormat(precision) {
  return {
    type: 'custom',
    minMove: Number('1e-' + precision),
    formatter: formatPrice,
  };
}

export function updateMiniChartLabels() {
  for (const { levelLines } of chartStates.values()) {
    for (const { line, labelKey } of levelLines) {
      line.applyOptions({ title: translations[labelKey] });
    }
  }
}

function drawMiniLevels(series, ticker, theme) {
  const levelLines = [];
  const zoneColor = 'rgba(240, 165, 0, 0.7)';

  (ticker.levels || []).forEach(level => {
    const isSupport = isLevelSupport(level, ticker.current_price);
    const mainColor = isSupport ? theme.green : theme.red;
    const labelKey = isSupport ? 'support' : 'resistance';

    const center = readPrice(level.center) ?? readPrice(level.price);
    if (center !== undefined) {
      const line = series.createPriceLine({
        price: center,
        color: mainColor,
        lineWidth: 2,
        lineStyle: LightweightCharts.LineStyle.Solid,
        axisLabelVisible: true,
        title: translations[labelKey],
      });
      levelLines.push({ line, labelKey });
    }
    [level.zone_low, level.zone_high].map(readPrice).forEach(zp => {
      if (zp === undefined) return;
      series.createPriceLine({
        price: zp,
        color: zoneColor,
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dashed,
        axisLabelVisible: false,
        title: '',
      });
    });
  });
  return levelLines;
}

export function initMiniChart(ticker, timeframe = '1h') {
  if (!ticker) return;
  const { symbol } = ticker;

  const wrapper = document.querySelector(`.mini-chart__plot[data-chart-for="${symbol}"]`);
  if (!wrapper) return;

  const container = wrapper.querySelector('.mini-chart__canvas');

  if (container.clientWidth === 0) {
    setTimeout(() => initMiniChart(ticker, timeframe), 50);
    return;
  }

  destroyMiniChart(symbol);

  wrapper.querySelectorAll('.mini-chart__timeframe').forEach(b => {
    b.classList.toggle('mini-chart__timeframe--active', b.dataset.tf === timeframe);
  });

  const theme = getChartTheme();
  const width  = container.clientWidth  || 320;
  const height = container.clientHeight || 400;

  const colors = chartColors(theme);
  const chart = LightweightCharts.createChart(container, {
    width, height,
    ...colors,
    layout: {
      ...colors.layout,
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: 11,
    },
    crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
    rightPriceScale: { borderColor: theme.border, scaleMargins: { top: 0.1, bottom: 0.1 } },
    timeScale: { borderColor: theme.border, timeVisible: true, secondsVisible: false },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
  });

  const levelPrices = (ticker.levels || []).flatMap(level => [
    readPrice(level.center) ?? readPrice(level.price),
    readPrice(level.zone_low),
    readPrice(level.zone_high),
  ]).filter(price => price !== undefined);
  const precision = pricePrecision(levelPrices.map(price => Number(formatPrice(price))));
  const series = chart.addSeries(LightweightCharts.CandlestickSeries, {
    priceFormat: priceFormat(precision),
    upColor: theme.green,
    downColor: theme.red,
    borderVisible: false,
    wickUpColor: theme.green,
    wickDownColor: theme.red,
  });

  const levelLines = drawMiniLevels(series, ticker, theme);

  chartStates.set(symbol, { chart, series, ws: null, timeframe, loadToken: 0, precision, levelLines });

  loadMiniCandles(symbol, timeframe);
}

export async function loadMiniCandles(symbol, interval) {
  const st = chartStates.get(symbol);
  if (!st) return;

  if (st.ws) { try { st.ws.close(); } catch (e) {} st.ws = null; }

  st.timeframe = interval;
  const myToken = ++st.loadToken;

  const wrapper = document.querySelector(`.mini-chart__plot[data-chart-for="${symbol}"]`);
  const statusEl = wrapper?.querySelector('.mini-chart__status');

  if (statusEl) {
    statusEl.dataset.i18n = 'chart_loading';
    statusEl.textContent = translations.chart_loading;
    statusEl.className = 'mini-chart__status';
  }

  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=500`;

  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const raw = await resp.json();

    const cur = chartStates.get(symbol);
    if (!cur || cur !== st || cur.loadToken !== myToken) return;

    const candles = raw.map(k => ({
      time:  Math.floor(k[0] / 1000),
      open:  parseFloat(k[1]),
      high:  parseFloat(k[2]),
      low:   parseFloat(k[3]),
      close: parseFloat(k[4]),
    }));

    const candlePrices = candles.flatMap(({ open, high, low, close }) => [open, high, low, close]);
    const precision = pricePrecision(candlePrices);
    if (precision > st.precision) {
      st.series.applyOptions({ priceFormat: priceFormat(precision) });
      st.precision = precision;
    }
    st.series.setData(candles);
    st.chart.timeScale().fitContent();

    if (statusEl) {
      delete statusEl.dataset.i18n;
      statusEl.textContent = `Live · ${interval}`;
      statusEl.className = 'mini-chart__status mini-chart__status--connected';
      setTimeout(() => {
        if (statusEl && chartStates.get(symbol) === st) statusEl.classList.add('mini-chart__status--hidden');
      }, 2000);
    }

    connectMiniWs(symbol, interval, st);
  } catch (e) {
    console.error('Mini chart load error:', e);
    const cur = chartStates.get(symbol);
    if (!cur || cur !== st || cur.loadToken !== myToken) return;
    if (statusEl) {
      statusEl.dataset.i18n = 'chart_error';
      statusEl.textContent = translations.chart_error;
      statusEl.className = 'mini-chart__status mini-chart__status--error';
    }
  }
}

function connectMiniWs(symbol, interval, st) {
  const stream = `${symbol.toLowerCase()}@kline_${interval}`;
  const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${stream}`);
  st.ws = ws;

  ws.onmessage = (event) => {
    const cur = chartStates.get(symbol);
    if (!cur || cur !== st) return;
    try {
      const msg = JSON.parse(event.data);
      if (msg.e === 'kline') {
        const k = msg.k;
        cur.series.update({
          time:  Math.floor(k.t / 1000),
          open:  parseFloat(k.o),
          high:  parseFloat(k.h),
          low:   parseFloat(k.l),
          close: parseFloat(k.c),
        });
      }
    } catch (e) {}
  };

  ws.onerror = () => {};

  ws.onclose = () => {
    const cur = chartStates.get(symbol);
    if (cur === st) {
      setTimeout(() => {
        if (chartStates.get(symbol) === st) connectMiniWs(symbol, interval, st);
      }, 3000);
    }
  };
}

window.addEventListener('resize', () => {
  for (const [symbol, st] of chartStates) {
    const wrapper = document.querySelector(`.mini-chart__plot[data-chart-for="${symbol}"]`);
    const container = wrapper?.querySelector('.mini-chart__canvas');
    if (container && st.chart) {
      const w = container.clientWidth;
      if (w > 0) st.chart.applyOptions({ width: w });
    }
  }
});
