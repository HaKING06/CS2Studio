import proData from '../data/proCrosshairs.json' with { type: 'json' };
import matchRecords from '../data/proMatchCrosshairs.json' with { type: 'json' };

/**
 * Client-safe audited esports pro crosshair database (multi-era 2012–2026).
 * Heavy server-only metadata (teamHistory, equipmentSnapshots, cover paths) lives in proPlayersServer.js.
 */
// Editorial match observations live separately from the upstream archive sync.
const matchIds = new Set(matchRecords.map(({ id }) => id));
const records = [...proData.filter(({ id }) => !matchIds.has(id)), ...matchRecords];
const eraCounts = new Map();
for (const { slug } of records) eraCounts.set(slug, (eraCounts.get(slug) || 0) + 1);
export const PRO_CROSSHAIRS = records.map((record) => (
  record.eraCount === eraCounts.get(record.slug) ? record : { ...record, eraCount: eraCounts.get(record.slug) }
));

export const FEATURED_PRO_SLUGS = ['donk', 'm0nesy', 'zywoo', 's1mple', 'niko', 'xantares', 'ropz'];

export const LEGACY_SLUG_REDIRECTS = {
  'nbk-': 'nbk',
  'hunter-': 'hunter',
  'kair0n-': 'kair0n',
  'gxx-': 'gxx',
  'slaxz-': 'slaxz',
  leo_drk: 'leo-drk',
  dev1ce: 'device',
  get_right: 'get-right',
};

export const PRO_YEAR_FILTERS = [
  { id: 'all', labelKey: 'arena.filterAllYears', fallback: 'All Years' },
  { id: '2026', label: '2026' },
  { id: '2025', label: '2025' },
  { id: '2024', label: '2024' },
  { id: '2023', label: '2023' },
  { id: '2020-2022', label: '2020–2022' },
  { id: '2017-2019', label: '2017–2019' },
  { id: 'classic', label: '2012–2016' },
];

export const PRO_EXACT_YEARS = [
  '2026',
  '2025',
  '2024 Major',
  '2024',
  '2023 Major',
  '2023',
  '2022',
  '2021',
  '2020',
  '2019',
  '2018',
  '2017',
  '2016',
  '2015',
  '2014',
  '2013',
  '2012',
];

const STAR_SLUGS = [
  'donk',
  'm0nesy',
  'zywoo',
  's1mple',
  'niko',
  'xantares',
  'ropz',
  'device',
  'b1t',
  'jl',
  'sh1ro',
  'kennys',
  'olofmeister',
  'f0rest',
  'coldzera',
  'fallen',
];

const teamSet = new Set();
const playerMap = new Map();
const aliasToCanonical = new Map();
const recordsBySlug = new Map();
const recordById = new Map();
export const VERIFIED_PLAYER_SLUGS = new Set();

for (const [alias, canonical] of Object.entries(LEGACY_SLUG_REDIRECTS)) {
  aliasToCanonical.set(alias.toLowerCase(), canonical);
}

for (const entry of PRO_CROSSHAIRS) {
  recordById.set(entry.id, entry);
  if (entry.team && entry.team !== 'Pro Circuit') {
    teamSet.add(entry.team);
  }
  const slug = String(entry.slug || entry.player || '').toLowerCase();
  if (!slug) continue;
  aliasToCanonical.set(slug, slug);
  if (entry.player) aliasToCanonical.set(String(entry.player).toLowerCase(), slug);

  if (entry.verificationStatus === 'verified') {
    VERIFIED_PLAYER_SLUGS.add(slug);
  }

  if (!recordsBySlug.has(slug)) recordsBySlug.set(slug, []);
  recordsBySlug.get(slug).push(entry);

  const existing = playerMap.get(slug);
  if (!existing) {
    playerMap.set(slug, {
      slug,
      player: entry.player,
      realName: entry.realName || entry.player,
      team: entry.team || null,
      hasProfilePage: entry.verificationStatus === 'verified',
      gameVersions: [entry.gameVersion || 'CS2'],
      eraCount: entry.eraCount || 1,
      featured: FEATURED_PRO_SLUGS.includes(slug),
      featuredRank: entry.featuredRank ?? 9999,
      eraOrder: Number(entry.eraOrder || 0),
    });
  } else {
    existing.eraCount = Math.max(existing.eraCount, entry.eraCount || 1);
    if (entry.verificationStatus === 'verified') existing.hasProfilePage = true;
    if (entry.team && !existing.team) existing.team = entry.team;
    if (entry.gameVersion && !existing.gameVersions.includes(entry.gameVersion)) {
      existing.gameVersions.push(entry.gameVersion);
    }
    if (Number(entry.eraOrder || 0) >= existing.eraOrder) {
      existing.eraOrder = Number(entry.eraOrder || 0);
    }
  }
}

export function resolveCanonicalPlayerSlug(raw) {
  if (!raw) return null;
  const lower = String(raw).trim().toLowerCase();
  if (!lower) return null;
  if (playerMap.has(lower)) return lower;
  return aliasToCanonical.get(lower) || null;
}

export const PRO_TEAMS = Array.from(teamSet).sort((a, b) => a.localeCompare(b));

export const PRO_PLAYERS = Array.from(playerMap.values()).sort((a, b) => {
  const fa = FEATURED_PRO_SLUGS.indexOf(a.slug);
  const fb = FEATURED_PRO_SLUGS.indexOf(b.slug);
  if (fa !== -1 || fb !== -1) {
    if (fa === -1) return 1;
    if (fb === -1) return -1;
    return fa - fb;
  }
  if (a.hasProfilePage !== b.hasProfilePage) return a.hasProfilePage ? -1 : 1;
  if (b.eraCount !== a.eraCount) return b.eraCount - a.eraCount;
  if (a.featuredRank !== b.featuredRank) return a.featuredRank - b.featuredRank;
  return a.player.localeCompare(b.player);
});

export const PRO_STAR_CHIPS = STAR_SLUGS.map((slug) => playerMap.get(slug)).filter(Boolean);

export function classifyCrosshairColor(settings = {}) {
  const r = Number(settings.red ?? 0);
  const g = Number(settings.green ?? 255);
  const b = Number(settings.blue ?? 0);
  if (r >= 200 && g >= 200 && b >= 200) return 'white';
  if (g >= 180 && r < 150 && b >= 180) return 'cyan';
  if (r >= 190 && g >= 180 && b < 130) return 'yellow';
  if (g >= 150 && r < 180 && b < 180) return 'green';
  if (r >= 180 && g < 130) return 'red';
  return 'other';
}

export function getProCrosshairById(id) {
  if (!id) return null;
  if (recordById.has(id)) return recordById.get(id);
  const canonical = resolveCanonicalPlayerSlug(id);
  if (canonical) {
    const list = recordsBySlug.get(canonical);
    if (list?.length) return list[0];
  }
  return null;
}

export function getPlayerCrosshairEras(slug) {
  const canonical = resolveCanonicalPlayerSlug(slug);
  if (!canonical) return [];
  return [...(recordsBySlug.get(canonical) || [])].sort((a, b) => {
    if (a.verificationStatus !== b.verificationStatus) {
      return a.verificationStatus === 'verified' ? -1 : 1;
    }
    return Number(b.eraOrder || 0) - Number(a.eraOrder || 0);
  });
}

export function computeEraDiff(newer, older) {
  if (!newer || !older) return [];
  const diffs = [];
  const ns = newer.settings || {};
  const os = older.settings || {};

  const pushIfChanged = (field, fromVal, toVal) => {
    if (fromVal === undefined && toVal === undefined) return;
    if (String(fromVal ?? '') !== String(toVal ?? '')) {
      diffs.push({ field, from: fromVal, to: toVal });
    }
  };

  pushIfChanged('gameVersion', older.gameVersion, newer.gameVersion);
  if (older.team && newer.team) pushIfChanged('team', older.team, newer.team);
  pushIfChanged('style', os.style, ns.style);
  pushIfChanged('length', os.length, ns.length);
  pushIfChanged('thickness', os.thickness, ns.thickness);
  pushIfChanged('gap', os.gap, ns.gap);
  pushIfChanged('centerDot', Boolean(os.centerDotEnabled), Boolean(ns.centerDotEnabled));
  pushIfChanged('outline', Number(os.outlineMode || 0) > 0, Number(ns.outlineMode || 0) > 0);
  pushIfChanged('tStyle', Boolean(os.tStyleEnabled), Boolean(ns.tStyleEnabled));
  pushIfChanged('followRecoil', Boolean(os.followRecoil), Boolean(ns.followRecoil));

  const oldColor = classifyCrosshairColor(os);
  const newColor = classifyCrosshairColor(ns);
  const oldRgb = `${os.red ?? 0},${os.green ?? 255},${os.blue ?? 0}`;
  const newRgb = `${ns.red ?? 0},${ns.green ?? 255},${ns.blue ?? 0}`;
  if (oldRgb !== newRgb) {
    diffs.push({
      field: 'color',
      from: `${oldColor} (${oldRgb})`,
      to: `${newColor} (${newRgb})`,
    });
  }

  return diffs;
}

function recordYearNumber(entry) {
  if (entry.observedDate && /^\d{4}/.test(entry.observedDate)) {
    return Number(entry.observedDate.slice(0, 4));
  }
  const parsed = parseInt(String(entry.year || '0'), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function filterProCrosshairs({
  search = '',
  year = 'all',
  exactYear = 'all',
  team = 'all',
  player = 'all',
  style = 'all',
  color = 'all',
  gameVersion = 'all',
  verification = 'all',
  multiEraOnly = false,
} = {}) {
  const q = String(search || '').trim().toLowerCase();
  const targetPlayer = player === 'all' ? 'all' : resolveCanonicalPlayerSlug(player) || String(player).toLowerCase();

  return PRO_CROSSHAIRS.filter((entry) => {
    const slug = String(entry.slug || entry.player || '').toLowerCase();
    const eraNum = recordYearNumber(entry);

    if (targetPlayer !== 'all' && slug !== targetPlayer) return false;
    if (multiEraOnly && Number(entry.eraCount || 1) < 2) return false;
    if (gameVersion !== 'all' && entry.gameVersion !== gameVersion) return false;
    if (verification !== 'all' && entry.verificationStatus !== verification) return false;
    if (exactYear !== 'all' && entry.year !== exactYear && String(eraNum) !== exactYear) return false;

    if (year !== 'all') {
      if (year === 'classic') {
        if (eraNum < 2011 || eraNum > 2016) return false;
      } else if (year === '2017-2019') {
        if (eraNum < 2017 || eraNum > 2019) return false;
      } else if (year === '2020-2022') {
        if (eraNum < 2020 || eraNum > 2022) return false;
      } else if (String(eraNum) !== year && entry.year !== year) {
        return false;
      }
    }

    if (team !== 'all' && entry.team !== team) return false;

    if (style !== 'all') {
      const s = Number(entry.settings?.style ?? 4);
      if (style === 'static' && s !== 4) return false;
      if (style === 'dynamic' && ![0, 1, 2, 3, 5, 7].includes(s)) return false;
      if (style === 'dot' && !entry.settings?.centerDotEnabled) return false;
      if (style === 'tstyle' && !entry.settings?.tStyleEnabled) return false;
      if (style === 'outline' && !entry.settings?.outlineMode) return false;
    }

    if (color !== 'all' && classifyCrosshairColor(entry.settings) !== color) return false;

    if (q) {
      const hay = `${entry.player} ${entry.realName || ''} ${entry.team || ''} ${entry.year} ${entry.observedDate || ''} ${entry.tournament || ''} ${entry.tag || ''} ${entry.shareCode || ''} ${entry.cs2Code || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}
