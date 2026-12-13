/**
 * Static data loader & formatting utilities for CS2Studio Tournaments Archive.
 * All 26 events (25 Valve Majors 2013–2026 + 2020 RMR) are statically bundled from
 * src/data/tournaments/ — zero runtime external API requests.
 */

import indexData from '../data/tournaments/index.json';
import { getLocalizedPath } from './i18n.js';

const EVENT_MODULES = import.meta.glob('../data/tournaments/*.json', { eager: true });

const EVENT_BY_SLUG = new Map();
for (const [filePath, mod] of Object.entries(EVENT_MODULES)) {
  const base = filePath.split('/').pop().replace(/\.json$/i, '');
  if (base === 'index') continue;
  EVENT_BY_SLUG.set(base, mod.default || mod);
}

export const SINGAPORE_MAJOR_SLUG = 'pgl-major-singapore-2026';

export function getAllTournaments() {
  return Array.isArray(indexData) ? indexData : [];
}

export function getTournamentBySlug(slug) {
  return EVENT_BY_SLUG.get(slug) || null;
}

/**
 * Slugs rendered under /tournaments/[slug]/ and /[lang]/tournaments/[slug]/.
 * PGL Major Singapore 2026 keeps its established canonical URL at /singapore-major/ and /[lang]/singapore-major/.
 */
export function getTournamentDetailSlugs() {
  return getAllTournaments()
    .map((ev) => ev.slug)
    .filter((slug) => slug !== SINGAPORE_MAJOR_SLUG);
}

export function getTournamentHref(slug, lang = 'en', isPrefixed = false) {
  if (slug === SINGAPORE_MAJOR_SLUG) {
    return getLocalizedPath(lang, 'singapore-major', isPrefixed);
  }
  const hub = getLocalizedPath(lang, 'tournaments', isPrefixed);
  return `${hub}${slug}/`;
}

export function getTournamentsHubHref(lang = 'en', isPrefixed = false) {
  return getLocalizedPath(lang, 'tournaments', isPrefixed);
}

/**
 * Generates filter definitions strictly from verified dataset counts; filters with 0 matching events are excluded.
 */
export function getAvailableFilters(events = getAllTournaments()) {
  const defs = [
    { id: 'all', labelKey: 'filterAll', count: events.length },
    { id: 'major', labelKey: 'filterMajor', count: events.filter((e) => e.isMajor).length },
    {
      id: 'sticker_capsule',
      labelKey: 'filterStickerCapsule',
      count: events.filter((e) => Boolean(e.inGameFlags?.stickerCapsule)).length,
    },
    {
      id: 'pickem',
      labelKey: 'filterPickEm',
      count: events.filter((e) => Boolean(e.inGameFlags?.pickEm)).length,
    },
    {
      id: 'viewer_pass',
      labelKey: 'filterViewerPass',
      count: events.filter((e) => Boolean(e.inGameFlags?.viewerPass)).length,
    },
  ];
  return defs.filter((d) => d.count > 0);
}

export function getAvailableYears(events = getAllTournaments()) {
  return [...new Set(events.map((e) => e.year).filter(Boolean))].sort((a, b) => b - a);
}

export function getArchiveStats(events = getAllTournaments()) {
  const totalEvents = events.length;
  const totalMajors = events.filter((e) => e.isMajor).length;
  const totalMatches = events.reduce((acc, e) => acc + (e.matchCount || 0), 0);
  const years = getAvailableYears(events);
  const minYear = years.length ? years[years.length - 1] : 2013;
  const maxYear = years.length ? years[0] : 2026;
  return { totalEvents, totalMajors, totalMatches, span: `${minYear}–${maxYear}` };
}

const INTL_LOCALE_MAP = {
  en: 'en-US',
  tr: 'tr-TR',
  ru: 'ru-RU',
  de: 'de-DE',
  pt: 'pt-BR',
  es: 'es-ES',
  pl: 'pl-PL',
  fr: 'fr-FR',
  zh: 'zh-CN',
  uk: 'uk-UA',
  sv: 'sv-SE',
  da: 'da-DK',
  fi: 'fi-FI',
  nl: 'nl-NL',
  it: 'it-IT',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-EG',
  cs: 'cs-CZ',
  ro: 'ro-RO',
};

function toUtcDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
}

export function formatSingleDate(iso, lang = 'en') {
  const d = toUtcDate(iso);
  if (!d) return String(iso || '');
  const locale = INTL_LOCALE_MAP[lang] || 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    return String(iso || '');
  }
}

export function formatDateRange(startIso, endIso, lang = 'en') {
  const ds = toUtcDate(startIso);
  const de = toUtcDate(endIso);
  if (!ds && !de) return '';
  if (!de || startIso === endIso) return formatSingleDate(startIso, lang);
  const locale = INTL_LOCALE_MAP[lang] || 'en-US';
  try {
    const sameYear = ds.getUTCFullYear() === de.getUTCFullYear();
    const startFmt = new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      ...(sameYear ? {} : { year: 'numeric' }),
      timeZone: 'UTC',
    }).format(ds);
    const endFmt = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(de);
    return `${startFmt} – ${endFmt}`;
  } catch {
    return `${startIso} – ${endIso}`;
  }
}

export function formatStageDates(rawDates, lang = 'en') {
  const s = String(rawDates || '').trim();
  const rangeM = s.match(/^(\d{4}-\d{2}-\d{2})\s*[–-]\s*(\d{4}-\d{2}-\d{2})$/);
  if (rangeM) return formatDateRange(rangeM[1], rangeM[2], lang);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatSingleDate(s, lang);
  return s;
}

export function formatPrizePool(usd, lang = 'en') {
  if (!usd || typeof usd !== 'number') return '—';
  const locale = INTL_LOCALE_MAP[lang] || 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(usd);
  } catch {
    return `$${usd.toLocaleString('en-US')}`;
  }
}

/**
 * Groups matches within a stage cleanly by its authentic format (Playoffs rounds, Swiss rounds 1–5, or GSL groups).
 */
export function groupStageMatches(stage, stageMatches) {
  if (stage.format === 'single_elim') {
    const qf = stageMatches.filter((m) => m.matchLabel === 'Quarterfinals');
    const sf = stageMatches.filter((m) => m.matchLabel === 'Semifinals');
    const gf = stageMatches.filter((m) => m.matchLabel === 'Grand Final');
    const tp = stageMatches.filter((m) => m.matchLabel === 'Third-Place Decider');
    return { kind: 'playoffs', qf, sf, gf, tp };
  }
  if (stage.format === 'swiss') {
    const byRound = new Map();
    for (const m of stageMatches) {
      const r = m.round || 1;
      if (!byRound.has(r)) byRound.set(r, []);
      byRound.get(r).push(m);
    }
    const rounds = [...byRound.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([round, list]) => ({ round, matches: list }));
    return { kind: 'swiss', rounds };
  }
  if (stage.format === 'gsl') {
    const byGroup = new Map();
    for (const m of stageMatches) {
      const g = m.group || 'Group';
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push(m);
    }
    const groups = [...byGroup.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([group, list]) => ({ group, matches: list }));
    return { kind: 'gsl', groups };
  }
  return { kind: 'list', matches: stageMatches };
}
