import { LANGUAGE_CODES } from './i18n.js';

const LANG_SET = new Set(LANGUAGE_CODES);

export const TOP_25_PRO_POSTER_SLUGS = new Set([
  'donk', 'zywoo', 'm0nesy', 'niko', 's1mple',
  'xantares', 'ropz', 'molodoy', 'techno4k', 'rain',
  'fallen', 'kscerato', 'b1t', 'sh1ro', 'jl',
  'device', 'karrigan', 'frozen', 'elige', 'twistzz',
  'woxic', 'wicadia', 'calyx', 'blamef', 'electronic',
]);

export function normalizePosterLang(lang = 'en') {
  return LANG_SET.has(lang) ? lang : 'en';
}

export function getCorePosterPath(lang = 'en', pageKey = 'home', subSlug = '') {
  const safeLang = normalizePosterLang(lang);
  if (pageKey === 'crosshair') {
    if (subSlug === 'compare') return `/assets/posters/${safeLang}/core-crosshair-compare.webp`;
    if (subSlug && subSlug.startsWith('players')) return `/assets/posters/${safeLang}/core-crosshair-players.webp`;
  }
  return `/assets/posters/${safeLang}/core-${pageKey}.webp`;
}

export function getArticlePosterPath(lang = 'en', slug) {
  const safeLang = normalizePosterLang(lang);
  return `/assets/posters/${safeLang}/art-${slug}.webp`;
}

export function getTournamentPosterPath(lang = 'en', slug) {
  const safeLang = normalizePosterLang(lang);
  if (slug === 'pgl-major-singapore-2026') {
    return `/assets/posters/${safeLang}/core-singapore-major.webp`;
  }
  return `/assets/posters/${safeLang}/tourn-${slug}.webp`;
}

export function getProPosterPath(lang = 'en', playerSlug, fallbackImage = '') {
  const safeLang = normalizePosterLang(lang);
  if (TOP_25_PRO_POSTER_SLUGS.has(playerSlug)) {
    return `/assets/posters/${safeLang}/pro-${playerSlug}.webp`;
  }
  return fallbackImage || `/assets/editorial/players/${playerSlug}-og.webp`;
}
