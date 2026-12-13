import { SUPPORTED_LANGUAGES } from './i18n.js';
import { CROSSHAIR_ARCHIVE_SLUG, PRO_CROSSHAIR_ARTICLES, localizeProCrosshairArticle } from './proCrosshairArticles.js';

export const ARTICLE_CATEGORIES = [
  { id: 'all', key: 'articles.catAll' },
  { id: 'commands', key: 'articles.catCommands' },
  { id: 'crosshair', key: 'articles.catCrosshair' },
  { id: 'updates', key: 'articles.catUpdates' },
  { id: 'esports', key: 'articles.catEsports' },
];

export const ARTICLE_REGISTRY = [
  ...PRO_CROSSHAIR_ARTICLES,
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
    image: '/assets/maps/de_dust2_long.webp',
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
    date: '2026-12-01',
    readTime: '6 min',
    image: '/assets/maps/de_nuke_yard.webp',
    codeSnippet:
      'CSGO-HurWU-QvLHO-uJUkC-9DUU8-euzQN   // NiKo Falcons 2026\nCSGO-sS7Pm-Zqk4S-nh98s-QX4Xs-twuWK   // s1mple Stockholm Major 2021\nCS263KXGKDQJUCHNLnQmFR5eLWGS4uBQs8VRdLh7ZGpaGn  // donk Spirit CS2',
    ctas: [
      { targetPage: 'crosshair', query: '#pro-crosshair-grid' },
      { targetPage: 'spray-arena', query: '' },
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

export function getLocalizedArticles(lang = 'en') {
  const pack = getArticlePack(lang);
  const enPack = ARTICLE_TRANSLATIONS.en || {};
  const artMap = pack.articles || {};
  const enMap = enPack.articles || {};

  return ARTICLE_REGISTRY.filter((article) => !article.languages || article.languages.includes(lang)).map((meta) => {
    if (meta.presets) return localizeProCrosshairArticle(meta, lang);
    const tArt = artMap[meta.slug] || enMap[meta.slug] || {};
    return {
      ...meta,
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
  });
}

export function getLocalizedArticle(slug, lang = 'en') {
  const all = getLocalizedArticles(lang);
  const article = all.find((a) => a.slug === slug) || all[0];
  const related = all.filter((a) => a.slug !== article.slug);
  const players = related.filter((a) => a.playerSlug);
  const recommendations = article.playerSlug
    ? [all.find((a) => a.slug === CROSSHAIR_ARCHIVE_SLUG), ...players].filter(Boolean)
    : article.slug === CROSSHAIR_ARCHIVE_SLUG && players.length ? players : related.filter((a) => !a.playerSlug);
  return { article, related: recommendations.slice(0, article.slug === CROSSHAIR_ARCHIVE_SLUG ? 7 : 4) };
}

export function getArticleRootPaths() {
  return ARTICLE_REGISTRY.map((a) => ({ params: { slug: a.slug } }));
}

export function getArticleLangPaths() {
  const paths = [];
  for (const l of SUPPORTED_LANGUAGES) {
    for (const a of ARTICLE_REGISTRY.filter((article) => !article.languages || article.languages.includes(l.code))) {
      paths.push({ params: { lang: l.code, slug: a.slug } });
    }
  }
  return paths;
}
