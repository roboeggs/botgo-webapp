const params = new URLSearchParams(location.search);
export const GIST_URL = 'https://gist.githubusercontent.com/raw/48a088b813f9ffa9a26b05250231d0e2/coin_list.json';

export const LANG = (params.get('lang') || 'en').toLowerCase();
export const THEME = (params.get('theme') || 'auto').toLowerCase();
const FAV_PARAM = params.get('fav') || '';

export const favorites = new Set(
  FAV_PARAM.split(',')
    .map(s => s.trim().toUpperCase())
    .filter(Boolean)
    .map(s => s.endsWith('USDT') ? s : s + 'USDT')
);
