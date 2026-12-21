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
import { getProPosterPath } from './posterPaths.js';

export const CROSSHAIR_ARCHIVE_SLUG = 'cs2-pro-players-crosshair-archive-2012-2026';

export const PRO_ARTICLE_LANGUAGES = LANGUAGE_CODES;

const singaporeEditorial = {
  donk: {
    en: ['donk CS2 Crosshair Code – Singapore Major 2026 & History',
      'Copy donk’s yellow Dust II crosshair from the FURIA match on 11 December 2026 and compare it with his Budapest Major preset.',
      'What changed since Budapest?',
      'The Dust II code comes from TinyBoost’s demo extraction. In our Budapest 2025 record the crosshair is green. The Singapore preset is yellow, with the same length of 2, thickness of 2 and gap of 1. Other maps can have different presets.'],
    tr: ['donk CS2 Crosshair Kodu – Singapur Major 2026 ve Arşiv',
      'donk’un 11 Aralık 2026’da FURIA karşısında Dust II’de kullandığı sarı crosshair kodunu kopyala ve Budapeşte Major kaydıyla karşılaştır.',
      'Budapeşte’den Singapur’a ne değişti?',
      'Dust II kodu TinyBoost’un maç demosu kaydından geliyor. Budapeşte 2025 arşivinde nişangâh yeşil, Singapur kaydında sarı. Uzunluk 2, kalınlık 2 ve boşluk 1 olarak kaldı. Diğer haritalarda farklı ayarlar kullanılabilir.'],
  },
  xantares: {
    en: ['XANTARES CS2 Crosshair Code, DPI & Sensitivity (2026)',
      'Try XANTARES’s green Mirage crosshair from Singapore Major 2026 and see the separate mouse reference for 400 DPI, 2.3 sensitivity and 920 eDPI.',
      'Aurora Mirage preset and mouse settings',
      'ProSettings documents this reticle against NAVI on 6 December 2026. CS2 Studio generated the share code from the published crosshair values. Length is 5 in this preset and 6 in the older Eternal Fire record. The mouse figures come from a separate settings record.'],
    tr: ['XANTARES Crosshair Kodu, DPI ve Sens Ayarı (CS2 2026)',
      'XANTARES’in Singapur Major 2026 Mirage nişangâhını dene. 400 DPI, 2,3 hassasiyet ve 920 eDPI değerlerini ayrı fare kaydından incele.',
      'Aurora Mirage nişangâhı ve fare ayarları',
      'ProSettings bu nişangâhı 6 Aralık 2026’daki NAVI maçına bağlıyor. Paylaşım kodunu CS2 Studio yayımlanan nişangâh değerlerinden üretti. Bu kayıtta uzunluk 5, eski Eternal Fire kaydında 6. Fare değerleri ayrı bir ayar kaydına ait.'],
  },
};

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
    ...(singaporeEditorial[profile.slug] && { publishedAt: '2026-12-13', modifiedAt: '2026-12-13' }),
    readTime: '2 min',
    image: singaporeEditorial[profile.slug] ? profile.coverImage : profile.ogImage,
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

  const editorial = singaporeEditorial[article.playerSlug]?.[lang];
  const title = editorial?.[0] || fmtPro(titleTpl, { name });
  const summary = editorial?.[1] || fmtPro(descTpl, { name, date });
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
    image: getProPosterPath(lang, article.playerSlug, article.image),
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
      ...(editorial ? [{ heading: editorial[2], body: editorial[3] }] : []),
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
