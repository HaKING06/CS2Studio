import { SUPPORTED_LANGUAGES } from './i18n.js';
import { getArticlePosterPath } from './posterPaths.js';
import {
  CROSSHAIR_ARCHIVE_SLUG,
  FEATURED_PRO_ARTICLES,
  PRO_ARTICLE_BY_SLUG,
  PRO_CROSSHAIR_ARTICLES,
  getRelatedProArticles,
  localizeProCrosshairArticle,
} from './proCrosshairArticles.js';

export const ARTICLE_CATEGORIES = [
  { id: 'all', key: 'articles.catAll' },
  { id: 'commands', key: 'articles.catCommands' },
  { id: 'crosshair', key: 'articles.catCrosshair' },
  { id: 'updates', key: 'articles.catUpdates' },
  { id: 'esports', key: 'articles.catEsports' },
];

/**
 * Editorial long-form CS2 Studio guides displayed on /articles/ hub.
 */
export const EDITORIAL_ARTICLE_REGISTRY = [
  {
    id: 'cs2-packet-loss-jitter-micro-stutter-fps-fix',
    slug: 'cs2-packet-loss-jitter-micro-stutter-fps-fix',
    category: 'commands',
    date: '2026-12-20',
    readTime: '6 min',
    image: '/assets/maps/de_ancient_mid.webp',
    codeSnippet:
      'cl_hud_telemetry_frametime_show 2\ncl_hud_telemetry_ping_show 2\ncl_hud_telemetry_net_misdelivery_show 2\ncl_net_buffer_ticks 1   // Use 0 on clean fiber, 1 if jitter spikes occur',
    ctas: [
      { targetPage: 'performance-check', query: '' },
      { targetPage: 'config-lab', query: '' },
    ],
  },
  {
    id: 'cs2-vac-unable-to-verify-mic-autoexec-fix',
    slug: 'cs2-vac-unable-to-verify-mic-autoexec-fix',
    category: 'commands',
    date: '2026-12-20',
    readTime: '6 min',
    image: '/assets/maps/de_nuke_yard.webp',
    codeSnippet:
      '// 1. Autoexec path: ...\\Counter-Strike Global Offensive\\game\\csgo\\cfg\\autoexec.cfg\necho "[CS2 Studio] autoexec loaded!"\nvoice_always_sample_mic "0"\nvoice_modenable "1"\nhost_writeconfig',
    ctas: [
      { targetPage: 'config-lab', query: '' },
      { targetPage: 'autoexec', query: '' },
    ],
  },
  {
    id: 'cs2-4-3-stretched-black-bars-nvidia-amd-fix',
    slug: 'cs2-4-3-stretched-black-bars-nvidia-amd-fix',
    category: 'crosshair',
    date: '2026-12-20',
    readTime: '5 min',
    image: '/assets/maps/de_dust2_long.webp',
    codeSnippet:
      '// Keep default yaw on 4:3 Stretched to protect muscle memory:\nm_yaw "0.022"\n// Popular pro stretched baseline: 1280x960 (4:3) or 1024x768 (4:3)',
    ctas: [
      { targetPage: 'crosshair', query: '', slug: 'players' },
      { targetPage: 'crosshair', query: '', slug: 'compare' },
    ],
  },
  {
    id: 'cs2-community-servers-empty-map-connect-guide',
    slug: 'cs2-community-servers-empty-map-connect-guide',
    category: 'commands',
    date: '2026-12-20',
    readTime: '6 min',
    image: '/assets/maps/de_mirage_mid.webp',
    codeSnippet:
      'map de_mirage\nsv_cheats 1; bot_kick; mp_roundtime_defuse 60; mp_freezetime 0; mp_restartgame 1; bind "v" "noclip"\n// Online Empty-Map Skin Inspect: connect mirage.epidemic.gg\n// Aim Botz (0 Ping): map_workshop 3070244462 aim_botz',
    ctas: [
      { targetPage: 'servers', query: '' },
      { targetPage: 'commands', query: '' },
    ],
  },
  {
    id: 'cs2-dec-2026-update-2027-service-medal-furia-stickers',
    slug: 'cs2-dec-2026-update-2027-service-medal-furia-stickers',
    category: 'updates',
    date: '2026-12-16',
    readTime: '5 min',
    image: '/assets/maps/de_cache_mid.webp',
    codeSnippet:
      '// Inspect Dec 16 Cache, Mirage & Inferno fixes locally (0 ping):\nmap de_cache\nsv_cheats 1; bot_kick; mp_roundtime_defuse 60; bind "v" "noclip"\n// Winter Cobblestone rework:\nmap de_cbble',
    ctas: [
      { targetPage: 'servers', query: '#empty-map-roam' },
      { targetPage: 'singapore-major', query: '' },
    ],
  },
  {
    id: 'cs2-1v1-wallhack-console-commands',
    slug: 'cs2-1v1-wallhack-console-commands',
    category: 'commands',
    date: '2026-12-06',
    readTime: '5 min',
    image: '/assets/maps/de_mirage_a.webp',
    codeSnippet:
      'sv_cheats 1; ent_skeleton PLAYER; mp_teammates_are_enemies 1; mp_freezetime 0; mp_restartgame 1',
    ctas: [
      { targetPage: 'commands', query: '?q=wallhack' },
      { targetPage: 'autoexec', query: '' },
    ],
  },
  {
    id: 'cs2-cheats-console-guide',
    slug: 'cs2-cheats-console-guide',
    category: 'commands',
    date: '2026-12-05',
    readTime: '6 min',
    image: '/assets/maps/de_dust2_site.webp',
    codeSnippet:
      'sv_cheats 1; noclip; sv_infinite_ammo 1; sv_regeneration_force_on 1; sv_gravity 260; mp_radar_showall 1',
    ctas: [
      { targetPage: 'commands', query: '' },
      { targetPage: 'spray-arena', query: '' },
    ],
  },
  {
    id: 'cs2-chicken-update-egg-feed-tier-list',
    slug: 'cs2-chicken-update-egg-feed-tier-list',
    category: 'updates',
    date: '2026-09-22',
    readTime: '7 min',
    image: '/assets/chickens/pet-3_11.png',
    secondaryImage: '/assets/chickens/pet-1.png',
    feedImage: '/assets/chickens/chicken_feed.png',
    codeSnippet:
      'connect 79.72.25.221:27015\ncl_ent_scale 2 chicken\nsv_cheats 1; r_drawchickens 1; ent_create chicken',
    ctas: [
      { targetPage: 'chickens', query: '' },
      { targetPage: 'commands', query: '?q=chicken' },
    ],
  },
  {
    id: 'cs2-oct-2026-crosshair-shader-codes',
    slug: 'cs2-oct-2026-crosshair-shader-codes',
    category: 'crosshair',
    date: '2026-10-12',
    readTime: '5 min',
    image: '/assets/editorial/pro-maps-tactical.webp',
    codeSnippet:
      'cl_crosshairstyle "4"\ncl_crosshair_length "2"\ncl_crosshair_gap "1"\ncl_crosshair_recoil "0"\ncl_crosshair_screen_height "1080"',
    ctas: [
      { targetPage: 'crosshair', query: '' },
      { targetPage: 'spray-arena', query: '' },
    ],
  },
  {
    id: 'cs2-pro-players-crosshair-archive-2012-2026',
    slug: 'cs2-pro-players-crosshair-archive-2012-2026',
    category: 'crosshair',
    date: '2026-12-13',
    readTime: '6 min',
    image: '/assets/editorial/pro-archive-heritage.webp',
    codeSnippet:
      'CSGO-AkTYm-syAcf-UKom7-tGKdM-mOJvM   // donk (StarLadder Budapest Major 2025)\nCSGO-ad967-SKtHG-7vA3B-iUqpJ-wGnfO   // ZywOo (StarLadder Budapest Major 2025)\nCSGO-xbpe2-E24RJ-YXNuO-pQvt8-ppNAK   // XANTARES (2024-03-01 Verified)',
    ctas: [
      { targetPage: 'crosshair', query: '', slug: 'players' },
      { targetPage: 'crosshair', query: '#pro-crosshair-db' },
    ],
  },
  {
    id: 'cs2-ak47-m4a1s-spray-control-guide',
    slug: 'cs2-ak47-m4a1s-spray-control-guide',
    category: 'crosshair',
    date: '2026-11-28',
    readTime: '5 min',
    image: '/assets/maps/de_dust2_long.webp',
    codeSnippet:
      'weapon_accuracy_nospread 0\ncl_crosshair_recoil 1\n// Test 10m / 20m / 35m AK-47 & M4A1-S spray patterns live in 3D Dust2 Arena',
    ctas: [
      { targetPage: 'spray-arena', query: '' },
      { targetPage: 'crosshair', query: '' },
    ],
  },
  {
    id: 'pgl-major-singapore-2026-pickem-buchholz',
    slug: 'pgl-major-singapore-2026-pickem-buchholz',
    category: 'esports',
    date: '2026-12-03',
    readTime: '6 min',
    image: '/assets/major/singapore2026_emblem.svg',
    codeSnippet:
      '// PGL Major Singapore 2026: Stage 1 (Nov 24) -> Stage 2 -> Stage 3 -> Playoffs (Dec 10-13)\n// Buchholz Tiebreaker + Monte Carlo 2000-Sim Projections',
    ctas: [
      { targetPage: 'singapore-major', query: '' },
      { targetPage: 'articles', query: '' },
    ],
  },
  {
    id: 'cs2-best-viewmodel-switchhands-settings-2026',
    slug: 'cs2-best-viewmodel-switchhands-settings-2026',
    category: 'crosshair',
    date: '2026-11-20',
    readTime: '4 min',
    image: '/assets/maps/de_mirage_mid.webp',
    codeSnippet:
      'viewmodel_fov "68"\nviewmodel_offset_x "2.5"\nviewmodel_offset_y "0"\nviewmodel_offset_z "-1.5"\ncl_usenewbob "0"\nbind "v" "switchhands"',
    ctas: [
      { targetPage: 'viewmodel', query: '' },
      { targetPage: 'autoexec', query: '' },
    ],
  },
  {
    id: 'cs2-fps-boost-low-latency-autoexec-2026',
    slug: 'cs2-fps-boost-low-latency-autoexec-2026',
    category: 'commands',
    date: '2026-11-15',
    readTime: '6 min',
    image: '/assets/maps/de_ancient_mid.webp',
    codeSnippet:
      'engine_low_latency "1"\nengine_low_latency_sleep_after_client_tick "true"\ncl_sniper_delay_unscope "0"\ncl_hud_telemetry_frametime_show "2"\n+exec autoexec.cfg',
    ctas: [
      { targetPage: 'autoexec', query: '' },
      { targetPage: 'commands', query: '?q=fps' },
    ],
  },
  {
    id: 'cs2-buy-binds-numpad-fkeys-setup',
    slug: 'cs2-buy-binds-numpad-fkeys-setup',
    category: 'commands',
    date: '2026-11-05',
    readTime: '4 min',
    image: '/assets/maps/de_overpass_a.webp',
    codeSnippet:
      'bind "kp_7" "buy ak47; buy m4a1; buy m4a1_silencer;"\nbind "kp_8" "buy vesthelm; buy vest;"\nbind "kp_9" "buy awp;"\nbind "kp_0" "buy defuser;"',
    ctas: [
      { targetPage: 'buy-binds', query: '' },
      { targetPage: 'autoexec', query: '' },
    ],
  },
  {
    id: 'cs2-smoke-practice-nadecam-commands',
    slug: 'cs2-smoke-practice-nadecam-commands',
    category: 'commands',
    date: '2026-10-28',
    readTime: '4 min',
    image: '/assets/maps/de_inferno_mid.webp',
    codeSnippet:
      'sv_cheats 1; sv_infinite_ammo 1; ammo_grenade_limit_total 5; sv_grenade_trajectory_prac_pipreview 1; bind "n" "sv_rethrow_last_grenade"',
    ctas: [
      { targetPage: 'commands', query: '?q=smoke' },
      { targetPage: 'crosshair', query: '' },
    ],
  },
  {
    id: 'cs2-how-to-open-developer-console-guide',
    slug: 'cs2-how-to-open-developer-console-guide',
    category: 'commands',
    date: '2026-10-18',
    readTime: '5 min',
    image: '/assets/maps/de_anubis_mid.webp',
    codeSnippet:
      '// Steam Launch Option: -console\n// Rebind console key inside ~ : bind "f1" "toggleconsole"\n// Reload cfg: exec autoexec',
    ctas: [
      { targetPage: 'commands', query: '' },
      { targetPage: 'chickens', query: '' },
    ],
  },
];

const EDITORIAL_BY_SLUG = new Map(EDITORIAL_ARTICLE_REGISTRY.map((a) => [a.slug, a]));

/**
 * Combined static route registry (12 editorial guides + 507 verified pro player crosshair profiles).
 */
export const ARTICLE_REGISTRY = [
  ...EDITORIAL_ARTICLE_REGISTRY,
  ...PRO_CROSSHAIR_ARTICLES,
];

const articleLocaleModules = import.meta.glob('../data/articles/*.json', { eager: true });
const ARTICLE_TRANSLATIONS = {};

for (const [path, mod] of Object.entries(articleLocaleModules)) {
  const m = path.match(/([a-z]{2})\.json$/);
  if (m) {
    ARTICLE_TRANSLATIONS[m[1]] = mod.default || mod;
  }
}

export function getArticlePack(lang = 'en') {
  return ARTICLE_TRANSLATIONS[lang] || ARTICLE_TRANSLATIONS.en || {};
}

function localizeEditorialMeta(meta, lang = 'en') {
  const pack = getArticlePack(lang);
  const enPack = ARTICLE_TRANSLATIONS.en || {};
  const tArt = pack.articles?.[meta.slug] || enPack.articles?.[meta.slug] || {};
  return {
    ...meta,
    rawImage: meta.image,
    image: getArticlePosterPath(lang, meta.slug),
    title: tArt.title || meta.slug,
    metaTitle: tArt.metaTitle || `${tArt.title || meta.slug} — CS2 Studio`,
    metaDesc: tArt.metaDesc || tArt.summary || '',
    keywords: Array.isArray(tArt.keywords) ? tArt.keywords : [],
    tags: Array.isArray(tArt.tags) ? tArt.tags : [],
    summary: tArt.summary || '',
    sections: Array.isArray(tArt.sections) ? tArt.sections : [],
    faqs: Array.isArray(tArt.faqs) ? tArt.faqs : [],
    ctaLabels: Array.isArray(tArt.ctaLabels) ? tArt.ctaLabels : [],
  };
}

/**
 * Returns ONLY the 12 editorial articles for the /articles/ hub (never flooding /articles/ with 500+ player cards).
 */
export function getEditorialArticles(lang = 'en') {
  return EDITORIAL_ARTICLE_REGISTRY.map((meta) => localizeEditorialMeta(meta, lang));
}

/**
 * Backward-compatible alias returning editorial articles for the hub page.
 */
export function getLocalizedArticles(lang = 'en') {
  return getEditorialArticles(lang);
}

/**
 * Fast O(1) article/profile lookup for static route generation across 10,900+ pages.
 */
export function getLocalizedArticle(slug, lang = 'en') {
  const proMeta = PRO_ARTICLE_BY_SLUG.get(slug);
  if (proMeta) {
    const article = localizeProCrosshairArticle(proMeta, lang);
    const archiveGuide = EDITORIAL_BY_SLUG.get(CROSSHAIR_ARCHIVE_SLUG);
    const relPros = getRelatedProArticles(proMeta.playerSlug, 8).map((p) => localizeProCrosshairArticle(p, lang));
    const related = [
      ...(archiveGuide ? [localizeEditorialMeta(archiveGuide, lang)] : []),
      ...relPros,
    ];
    return { article, related };
  }

  const edMeta = EDITORIAL_BY_SLUG.get(slug) || EDITORIAL_ARTICLE_REGISTRY[0];
  const article = localizeEditorialMeta(edMeta, lang);

  if (edMeta.slug === CROSSHAIR_ARCHIVE_SLUG) {
    const featuredLocalized = FEATURED_PRO_ARTICLES.map((p) => localizeProCrosshairArticle(p, lang));
    return { article, related: featuredLocalized };
  }

  const related = EDITORIAL_ARTICLE_REGISTRY
    .filter((a) => a.slug !== edMeta.slug)
    .slice(0, 4)
    .map((m) => localizeEditorialMeta(m, lang));
  return { article, related };
}

export function getArticleRootPaths() {
  return ARTICLE_REGISTRY.map((a) => ({ params: { slug: a.slug } }));
}

export function getArticleLangPaths() {
  const paths = [];
  for (const l of SUPPORTED_LANGUAGES) {
    for (const a of ARTICLE_REGISTRY) {
      if (a.languages && !a.languages.includes(l.code)) continue;
      paths.push({ params: { lang: l.code, slug: a.slug } });
    }
  }
  return paths;
}
