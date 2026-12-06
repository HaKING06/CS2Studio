import proData from '../data/proCrosshairs.json' with { type: 'json' };

/**
 * Full verified esports pro crosshair database (multi-era 2012–2026).
 */
export const PRO_CROSSHAIRS = proData;

export const PRO_YEAR_FILTERS = [
  { id: 'all', labelKey: 'arena.filterAllYears', fallback: 'All Years' },
  { id: '2026', label: '2026' },
  { id: '2025', label: '2025' },
  { id: '2024 Major', label: '2024 Major' },
  { id: '2023 Major', label: '2023 Major' },
  { id: '2020-2022', label: '2020–2022' },
  { id: '2017-2019', label: '2017–2019' },
  { id: 'classic', label: '2012–2016' },
];

export const PRO_EXACT_YEARS = [
  '2026',
  '2025',
  '2024 Major',
  '2023 Major',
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
  'scream',
  'coldzera',
  'fallen',
];

const teamSet = new Set();
const playerMap = new Map();

for (const entry of PRO_CROSSHAIRS) {
  if (entry.team && entry.team !== 'Pro Circuit') {
    teamSet.add(entry.team);
  }
  const slug = String(entry.slug || entry.player || '').toLowerCase();
  if (!slug) continue;
  const existing = playerMap.get(slug);
  if (!existing) {
    playerMap.set(slug, {
      slug,
      player: entry.player,
      realName: entry.realName || entry.player,
      eraCount: entry.eraCount || 1,
      featuredRank: entry.featuredRank || 9999,
      eraOrder: Number(entry.eraOrder || 0),
    });
  } else {
    existing.eraCount = Math.max(existing.eraCount, entry.eraCount || 1);
    if (Number(entry.eraOrder || 0) >= existing.eraOrder) {
      existing.player = entry.player;
      existing.eraOrder = Number(entry.eraOrder || 0);
    }
    if (entry.featuredRank && entry.featuredRank < existing.featuredRank) {
      existing.featuredRank = entry.featuredRank;
    }
  }
}

export const PRO_TEAMS = Array.from(teamSet).sort((a, b) => a.localeCompare(b));

export const PRO_PLAYERS = Array.from(playerMap.values()).sort((a, b) => {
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
  const lower = String(id).toLowerCase();
  return (
    PRO_CROSSHAIRS.find((p) => p.id === id) ||
    PRO_CROSSHAIRS.find((p) => p.slug === lower || p.player.toLowerCase() === lower) ||
    null
  );
}

export function getPlayerCrosshairEras(slug) {
  if (!slug) return [];
  const lower = String(slug).toLowerCase();
  return PRO_CROSSHAIRS.filter((p) => String(p.slug || p.player).toLowerCase() === lower).sort(
    (a, b) => Number(b.eraOrder || 0) - Number(a.eraOrder || 0),
  );
}

/**
 * Filter the esports database by search query, era bucket, exact year, player slug, team, style, color, and multi-era toggle.
 */
export function filterProCrosshairs({
  search = '',
  year = 'all',
  exactYear = 'all',
  team = 'all',
  player = 'all',
  style = 'all',
  color = 'all',
  multiEraOnly = false,
} = {}) {
  const q = String(search || '').trim().toLowerCase();
  const targetPlayer = String(player || 'all').toLowerCase();

  return PRO_CROSSHAIRS.filter((entry) => {
    const slug = String(entry.slug || entry.player || '').toLowerCase();
    const eraNum = Number(entry.eraOrder || parseInt(String(entry.year || '0'), 10) || 0);

    if (targetPlayer !== 'all' && slug !== targetPlayer) {
      return false;
    }

    if (multiEraOnly && Number(entry.eraCount || 1) < 2) {
      return false;
    }

    if (exactYear !== 'all' && entry.year !== exactYear) {
      return false;
    }

    if (year !== 'all') {
      if (year === 'classic') {
        if (eraNum < 2011 || eraNum > 2016) return false;
      } else if (year === '2017-2019') {
        if (eraNum < 2017 || eraNum > 2019) return false;
      } else if (year === '2020-2022') {
        if (eraNum < 2020 || eraNum > 2022) return false;
      } else if (entry.year !== year) {
        return false;
      }
    }

    if (team !== 'all' && entry.team !== team) {
      return false;
    }

    if (style !== 'all') {
      const s = Number(entry.settings?.style ?? 4);
      if (style === 'static' && s !== 4) return false;
      if (style === 'dynamic' && ![0, 1, 2, 3, 5, 7].includes(s)) return false;
      if (style === 'dot' && !entry.settings?.centerDotEnabled) return false;
      if (style === 'tstyle' && !entry.settings?.tStyleEnabled) return false;
      if (style === 'outline' && !entry.settings?.outlineMode) return false;
    }

    if (color !== 'all' && classifyCrosshairColor(entry.settings) !== color) {
      return false;
    }

    if (q) {
      const hay = `${entry.player} ${entry.realName} ${entry.team} ${entry.year} ${entry.tag} ${entry.shareCode} ${entry.cs2Code || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}
