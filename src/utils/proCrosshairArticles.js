import { LANGUAGE_CODES } from './i18n.js';
import {
  FEATURED_PRO_SLUGS,
  computeEraDiff,
} from './proCrosshairs.js';
import { VERIFIED_PRO_PLAYERS } from './proPlayersServer.js';
import {
  buildPlayerSpecificInsight,
  fmtPro,
  getProUiPack,
} from './proCrosshairI18n.js';

export const CROSSHAIR_ARCHIVE_SLUG = 'cs2-pro-players-crosshair-archive-2012-2026';

export const PRO_ARTICLE_LANGUAGES = LANGUAGE_CODES;

export const PRO_CROSSHAIR_ARTICLES = VERIFIED_PRO_PLAYERS.map((profile) => {
  const presets = profile.eras.filter((entry) => entry.shareCode || entry.cs2Code);
  if (!presets.length) return null;
  const primary = presets[0];
  const observedDate = primary.observedDate || profile.lastVerifiedDate || '2026-12-13';

  // Compute consecutive era parameter diffs
  const eraDiffs = [];
  for (let i = 0; i < presets.length - 1; i++) {
    const newer = presets[i];
    const older = presets[i + 1];
    eraDiffs.push({
      fromId: older.id,
      toId: newer.id,
      fromLabel: older.observedDate || older.year,
      toLabel: newer.observedDate || newer.year,
      fromGame: older.gameVersion,
      toGame: newer.gameVersion,
      changes: computeEraDiff(newer, older),
    });
  }

  return {
    id: `${profile.slug}-cs2-crosshair`,
    slug: `${profile.slug}-cs2-crosshair`,
    isProProfile: true,
    featured: FEATURED_PRO_SLUGS.includes(profile.slug),
    category: 'crosshair',
    date: observedDate,
    readTime: '2 min',
    image: profile.ogImage,
    coverImage: profile.coverImage,
    coverThumb: profile.coverThumb,
    coverTheme: profile.coverTheme,
    languages: PRO_ARTICLE_LANGUAGES,
    playerSlug: profile.slug,
    playerName: profile.player,
    realName: profile.realName,
    playerStatus: profile.status,
    currentTeam: profile.team,
    country: profile.meta?.country || null,
    role: profile.meta?.role || primary.role || null,
    liquipediaUrl: profile.meta?.liquipediaUrl || primary.liquipediaUrl || null,
    hasVerifiedMouse: profile.hasVerifiedMouse,
    hasVerifiedDisplay: profile.hasVerifiedDisplay,
    equipmentSnapshots: profile.equipmentSnapshots || [],
    presets,
    eraDiffs,
    ctas: [
      {
        targetPage: 'crosshair',
        query: `?player=${encodeURIComponent(profile.slug)}&preset=${encodeURIComponent(primary.id)}#crosshair-section`,
      },
      {
        targetPage: 'crosshair',
        query: `?player=${encodeURIComponent(profile.slug)}#pro-crosshair-db`,
      },
    ],
  };
}).filter(Boolean);

export const FEATURED_PRO_ARTICLES = PRO_CROSSHAIR_ARTICLES.filter((a) => a.featured);
export const PRO_ARTICLE_BY_SLUG = new Map(PRO_CROSSHAIR_ARTICLES.map((a) => [a.slug, a]));
export const PRO_ARTICLE_BY_PLAYER = new Map(PRO_CROSSHAIR_ARTICLES.map((a) => [a.playerSlug, a]));

export function getRelatedProArticles(playerSlug, limit = 8) {
  const current = PRO_ARTICLE_BY_PLAYER.get(playerSlug);
  const currentTeam = current?.currentTeam || current?.presets?.[0]?.team || null;
  const currentGame = current?.presets?.[0]?.gameVersion || 'CS2';

  const picked = [];
  const seen = new Set([playerSlug]);

  const add = (art) => {
    if (!art || seen.has(art.playerSlug) || picked.length >= limit) return;
    seen.add(art.playerSlug);
    picked.push(art);
  };

  // 1. Teammates first
  if (currentTeam) {
    for (const art of PRO_CROSSHAIR_ARTICLES) {
      if (art.currentTeam === currentTeam) add(art);
      if (picked.length >= 3) break;
    }
  }
  // 2. Featured stars
  for (const art of FEATURED_PRO_ARTICLES) {
    add(art);
    if (picked.length >= Math.min(6, limit)) break;
  }
  // 3. Same game version neighbors
  for (const art of PRO_CROSSHAIR_ARTICLES) {
    if (art.presets?.[0]?.gameVersion === currentGame) add(art);
    if (picked.length >= limit) break;
  }
  // 4. Fallback fill
  for (const art of PRO_CROSSHAIR_ARTICLES) {
    add(art);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function localizeProCrosshairArticle(article, lang = 'en') {
  const ui = getProUiPack(lang);
  const primary = article.presets[0];
  const name = article.playerName || primary.player;
  const date = primary.observedDate || primary.year;
  const hasSens = Boolean(article.hasVerifiedMouse);
  const isCsgoPrimary = primary.gameVersion === 'CS:GO';

  const titleTpl = isCsgoPrimary
    ? ui.titleCsgoPrimary
    : hasSens
      ? ui.titleWithSens
      : ui.titleCrosshairOnly;

  const descTpl = hasSens ? ui.descWithSens : ui.descCrosshairOnly;

  const title = fmtPro(titleTpl, { name });
  const summary = fmtPro(descTpl, { name, date });
  const team = primary.team || article.currentTeam || '';

  const playerProfileLite = {
    slug: article.playerSlug,
    player: name,
    team,
    primary,
  };

  const insightBody = buildPlayerSpecificInsight(playerProfileLite, lang);

  return {
    ...article,
    title,
    metaTitle: `${title} | CS2 Studio`,
    metaDesc: summary,
    summary,
    keywords: [
      `${name} crosshair`,
      `${name} CS2 crosshair`,
      `${name} crosshair code`,
      ...(team ? [`${name} ${team}`] : []),
    ],
    tags: [name, primary.gameVersion || 'CS2', ...(team ? [team] : [])],
    sections: [
      {
        heading: ui.profileInsightsHeading,
        body: insightBody,
      },
      {
        heading: fmtPro(ui.howToImportHeading, { name }),
        body: ui.howToImportBody,
      },
    ],
    faqs: [],
    ctaLabels: [ui.openPresetEditor, fmtPro(ui.openPlayerDb, { name })],
  };
}
