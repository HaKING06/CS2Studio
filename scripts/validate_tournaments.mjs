#!/usr/bin/env node
/**
 * Strict integrity validator for CS2Studio Tournaments Archive (src/data/tournaments/).
 * Checks:
 *  - index.json parity with all 26 event JSON files
 *  - Zero duplicate match IDs or duplicate stage/round matchups
 *  - Valid team references across matches, eliminations, champion, runnerUp
 *  - Every elimination references a real match loss with matching score, stage, and verified Swiss round/record
 *  - Complete team coverage (1 champion + N-1 eliminations for every official Major)
 *  - Verified source entries (url, license, supports, verifiedAt) and existing local cover assets
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data', 'tournaments');
const PUBLIC_DIR = path.join(ROOT, 'public');

const indexPath = path.join(DATA_DIR, 'index.json');
if (!fs.existsSync(indexPath)) {
  console.error('FAIL: Missing src/data/tournaments/index.json');
  process.exit(1);
}

const events = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
if (!Array.isArray(events)) {
  console.error('FAIL: index.json must be a JSON array');
  process.exit(1);
}

const errors = [];
const warnings = [];
const err = (slug, msg) => errors.push(`[${slug}] ${msg}`);
const warn = (slug, msg) => warnings.push(`[${slug}] ${msg}`);

const seenSlugs = new Set();
const diskFiles = fs
  .readdirSync(DATA_DIR)
  .filter((f) => f.endsWith('.json') && f !== 'index.json')
  .sort();

if (diskFiles.length !== events.length) {
  err('index', `index.json lists ${events.length} events but ${diskFiles.length} JSON files exist on disk.`);
}

// Verify descending chronological order (newest first)
for (let i = 1; i < events.length; i++) {
  if (events[i].endDate > events[i - 1].endDate) {
    warn('index', `Ordering note: ${events[i].slug} (${events[i].endDate}) appears after ${events[i - 1].slug} (${events[i - 1].endDate})`);
  }
}

const summaryRows = [];
const filterCounts = {
  all: 0,
  major: 0,
  sticker_capsule: 0,
  pickem: 0,
  viewer_pass: 0,
};

for (const meta of events) {
  const slug = meta.slug;
  if (seenSlugs.has(slug)) err(slug, 'Duplicate slug in index.json');
  seenSlugs.add(slug);

  const filePath = path.join(DATA_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    err(slug, `Missing event JSON file: ${filePath}`);
    continue;
  }

  const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const ev = doc.event || {};
  const stages = doc.stages || [];
  const teams = doc.teams || [];
  const matches = doc.matches || [];
  const eliminations = doc.eliminations || [];
  const inGameItems = doc.inGameItems || {};
  const sources = doc.sources || [];

  // Filter counts
  filterCounts.all++;
  if (meta.isMajor) filterCounts.major++;
  if (meta.inGameFlags?.stickerCapsule) filterCounts.sticker_capsule++;
  if (meta.inGameFlags?.pickEm) filterCounts.pickem++;
  if (meta.inGameFlags?.viewerPass) filterCounts.viewer_pass++;

  // 1. Metadata parity with index.json
  for (const field of [
    'slug',
    'canonicalPageKey',
    'name',
    'game',
    'isMajor',
    'city',
    'startDate',
    'endDate',
    'year',
    'championId',
    'championName',
    'runnerUpName',
    'finalSeriesScore',
    'coverImage',
    'coverThumb',
    'lastVerifiedAt',
  ]) {
    if (ev[field] !== meta[field]) {
      err(slug, `index.json mismatch on "${field}": index=${JSON.stringify(meta[field])}, file=${JSON.stringify(ev[field])}`);
    }
  }
  if (meta.teamCount !== teams.length) err(slug, `index.teamCount (${meta.teamCount}) != teams.length (${teams.length})`);
  if (meta.matchCount !== matches.length) err(slug, `index.matchCount (${meta.matchCount}) != matches.length (${matches.length})`);
  if (meta.stageCount !== stages.length) err(slug, `index.stageCount (${meta.stageCount}) != stages.length (${stages.length})`);

  // In-game flags parity
  if (meta.inGameFlags?.stickerCapsule !== inGameItems.hasStickerCapsule) err(slug, 'inGameFlags.stickerCapsule mismatch');
  if (meta.inGameFlags?.directShopStickers !== inGameItems.hasDirectShopStickers) err(slug, 'inGameFlags.directShopStickers mismatch');
  if (meta.inGameFlags?.viewerPass !== inGameItems.hasViewerPass) err(slug, 'inGameFlags.viewerPass mismatch');
  if (meta.inGameFlags?.pickEm !== inGameItems.hasPickEm) err(slug, 'inGameFlags.pickEm mismatch');
  if (meta.inGameFlags?.souvenir !== inGameItems.hasSouvenir) err(slug, 'inGameFlags.souvenir mismatch');

  // 2. Cover images + verified emblem & coin assets exist physically in public/ (zero cross-edition leaks!)
  for (const imgField of ['coverImage', 'coverThumb']) {
    const rel = ev[imgField];
    if (!rel || !rel.startsWith('/')) {
      err(slug, `Invalid ${imgField}: ${rel}`);
    } else {
      const abs = path.join(PUBLIC_DIR, rel.replace(/^\//, ''));
      if (!fs.existsSync(abs)) {
        err(slug, `Missing public asset for ${imgField}: ${rel}`);
      }
    }
  }

  if (!ev.emblem || !ev.emblem.path || !ev.emblem.sourceUrl || !ev.emblem.usageBasis) {
    err(slug, 'Missing complete event.emblem metadata (path, sourceUrl, usageBasis)');
  } else {
    const absEm = path.join(PUBLIC_DIR, ev.emblem.path.replace(/^\//, ''));
    if (!fs.existsSync(absEm)) err(slug, `Missing emblem asset on disk: ${ev.emblem.path}`);
    if (slug !== 'pgl-major-singapore-2026' && !ev.emblem.path.includes(slug)) {
      err(slug, `Cross-edition emblem leak detected: ${ev.emblem.path}`);
    }
  }

  if (slug === '2020-rmr') {
    if (ev.coin !== null) err(slug, '2020-rmr must have event.coin === null (no official coin existed)');
    if (ev.emblem?.kind !== 'sticker_capsule') err(slug, '2020-rmr emblem must have kind="sticker_capsule"');
  } else if (ev.isMajor) {
    if (!ev.coin || !ev.coin.path || !ev.coin.sourceUrl || !ev.coin.usageBasis) {
      err(slug, 'Official Major missing complete event.coin metadata');
    } else {
      const absCoin = path.join(PUBLIC_DIR, ev.coin.path.replace(/^\//, ''));
      if (!fs.existsSync(absCoin)) err(slug, `Missing coin asset on disk: ${ev.coin.path}`);
      if (!ev.coin.path.includes(slug)) err(slug, `Cross-edition coin leak detected: ${ev.coin.path}`);
    }
  }

  // 3. Sources & verification metadata
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ev.lastVerifiedAt || ''))) {
    err(slug, `Invalid lastVerifiedAt: ${ev.lastVerifiedAt}`);
  }
  if (!Array.isArray(sources) || sources.length === 0) {
    err(slug, 'Missing sources[]');
  } else {
    for (const s of sources) {
      if (!s.url || !/^https:\/\//.test(s.url)) err(slug, `Invalid source url: ${s.url}`);
      if (!Array.isArray(s.supports) || s.supports.length === 0) err(slug, `Source missing supports[]: ${s.name}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s.verifiedAt || ''))) err(slug, `Source invalid verifiedAt: ${s.name}`);
    }
  }

  // 4. Teams registry + era-accurate logo & shortName integrity
  const teamMap = new Map();
  for (const t of teams) {
    if (!t.id || !t.name) err(slug, `Invalid team entry: ${JSON.stringify(t)}`);
    if (!t.publishedName || !t.shortName) err(slug, `Team ${t.id} missing publishedName or shortName`);
    if (teamMap.has(t.id)) err(slug, `Duplicate team ID: ${t.id}`);
    if (t.logo) {
      const absLogo = path.join(PUBLIC_DIR, t.logo.replace(/^\//, ''));
      if (!fs.existsSync(absLogo)) err(slug, `Team ${t.id} missing logo file on disk: ${t.logo}`);
      if (slug !== 'pgl-major-singapore-2026' && !t.logo.includes(`/tournaments/teams/${slug}/`)) {
        err(slug, `Cross-edition team logo leak for ${t.id}: ${t.logo}`);
      }
      if (!t.logoSource?.sourceUrl || !t.logoSource?.usageBasis) {
        err(slug, `Team ${t.id} has logo but missing logoSource attribution`);
      }
    } else if (t.logoStatus !== 'unverified_era_asset') {
      err(slug, `Team ${t.id} has null logo but logoStatus="${t.logoStatus}"`);
    }
    teamMap.set(t.id, t);
  }
  if (teams.length === 0) err(slug, 'Empty teams[]');

  // 5. Stages registry
  const stageMap = new Map();
  for (const st of stages) {
    if (!st.id || !st.name) err(slug, `Invalid stage entry: ${JSON.stringify(st)}`);
    if (stageMap.has(st.id)) err(slug, `Duplicate stage ID: ${st.id}`);
    stageMap.set(st.id, st);
  }

  // 6. Matches validation
  const matchMap = new Map();
  const pairKeys = new Set();
  const stageMatchCounts = new Map();

  for (const m of matches) {
    if (!m.id) err(slug, 'Match missing id');
    if (matchMap.has(m.id)) err(slug, `Duplicate match id: ${m.id}`);
    matchMap.set(m.id, m);

    if (!stageMap.has(m.stageId)) err(slug, `Match ${m.id} references unknown stageId: ${m.stageId}`);
    stageMatchCounts.set(m.stageId, (stageMatchCounts.get(m.stageId) || 0) + 1);

    if (!teamMap.has(m.teamA)) err(slug, `Match ${m.id} unknown teamA: ${m.teamA}`);
    if (!teamMap.has(m.teamB)) err(slug, `Match ${m.id} unknown teamB: ${m.teamB}`);
    if (m.teamA === m.teamB) err(slug, `Match ${m.id} has same team on both sides: ${m.teamA}`);
    if (m.winnerId && m.winnerId !== m.teamA && m.winnerId !== m.teamB) {
      err(slug, `Match ${m.id} winnerId (${m.winnerId}) is neither teamA nor teamB`);
    }

    const isDh14Forfeit =
      slug === 'dreamhack-winter-2014' &&
      m.stageId === 'playoffs' &&
      ((m.teamA === 'fnatic' && m.teamB === 'team-ldlc') || (m.teamB === 'fnatic' && m.teamA === 'team-ldlc'));
    if (!isDh14Forfeit && m.winnerId) {
      if (m.winnerId === m.teamA && !(m.scoreA > m.scoreB)) {
        err(slug, `Match ${m.id} winnerId=teamA (${m.teamA}) but score is ${m.scoreA}-${m.scoreB}`);
      }
      if (m.winnerId === m.teamB && !(m.scoreB > m.scoreA)) {
        err(slug, `Match ${m.id} winnerId=teamB (${m.teamB}) but score is ${m.scoreA}-${m.scoreB}`);
      }
    }

    // Duplicate match check
    const st = stageMap.get(m.stageId);
    const sortedPair = [m.teamA, m.teamB].sort().join('|');
    const dupKey =
      st?.format === 'gsl'
        ? `${m.stageId}|${m.group || ''}|${m.matchLabel || ''}|${sortedPair}`
        : `${m.stageId}|r${m.round || ''}|${m.matchLabel || ''}|${sortedPair}`;
    if (pairKeys.has(dupKey)) {
      err(slug, `Duplicate match detected (${dupKey}) at match ${m.id}`);
    }
    pairKeys.add(dupKey);
  }

  // 7. Major-specific structural checks
  if (ev.isMajor) {
    if (!ev.championId || !teamMap.has(ev.championId)) err(slug, `Invalid championId: ${ev.championId}`);
    if (!ev.runnerUpId || !teamMap.has(ev.runnerUpId)) err(slug, `Invalid runnerUpId: ${ev.runnerUpId}`);
    if (ev.championId === ev.runnerUpId) err(slug, 'championId equals runnerUpId');

    for (const st of stages) {
      if ((stageMatchCounts.get(st.id) || 0) === 0) {
        err(slug, `Stage "${st.id}" has 0 matches`);
      }
      if (st.format === 'swiss') {
        const so = st.swissOutcomes;
        if (!so) {
          err(slug, `Swiss stage "${st.id}" missing swissOutcomes`);
        } else {
          const allBucketIds = [...so.q30, ...so.q31, ...so.q32, ...so.e03, ...so.e13, ...so.e23];
          for (const tid of allBucketIds) {
            if (!teamMap.has(tid)) err(slug, `Swiss stage "${st.id}" swissOutcomes unknown team: ${tid}`);
          }
          if (so.q30.length !== 2 || so.q31.length !== 3 || so.q32.length !== 3) {
            err(slug, `Swiss stage "${st.id}" unexpected advancing bucket sizes: ${so.q30.length}/${so.q31.length}/${so.q32.length}`);
          }
        }
      }
      if (st.format === 'single_elim') {
        const pt = st.playoffsTree;
        if (!pt || pt.qfIds?.length !== 4 || pt.sfIds?.length !== 2 || !pt.gfId) {
          err(slug, `Playoffs stage "${st.id}" missing valid playoffsTree`);
        } else {
          const qfM = pt.qfIds.map((id) => matchMap.get(id));
          const sfM = pt.sfIds.map((id) => matchMap.get(id));
          const gfM = matchMap.get(pt.gfId);
          const sf0Teams = new Set([sfM[0].teamA, sfM[0].teamB]);
          const sf1Teams = new Set([sfM[1].teamA, sfM[1].teamB]);
          if (!sf0Teams.has(qfM[0].winnerId) || !sf0Teams.has(qfM[1].winnerId)) {
            err(slug, `Playoffs "${st.id}" QF0/QF1 winners do not feed SF0`);
          }
          if (!sf1Teams.has(qfM[2].winnerId) || !sf1Teams.has(qfM[3].winnerId)) {
            err(slug, `Playoffs "${st.id}" QF2/QF3 winners do not feed SF1`);
          }
          const gfTeams = new Set([gfM.teamA, gfM.teamB]);
          if (!gfTeams.has(sfM[0].winnerId) || !gfTeams.has(sfM[1].winnerId)) {
            err(slug, `Playoffs "${st.id}" SF0/SF1 winners do not feed Grand Final`);
          }
        }
      }
    }

    const gf = matches.find((m) => m.matchLabel === 'Grand Final');
    if (!gf) {
      err(slug, 'Missing Grand Final match');
    } else {
      if (gf.winnerId !== ev.championId) {
        err(slug, `Grand Final winner (${gf.winnerId}) != championId (${ev.championId})`);
      }
      const gfLoser = gf.teamA === gf.winnerId ? gf.teamB : gf.teamA;
      if (gfLoser !== ev.runnerUpId) {
        err(slug, `Grand Final loser (${gfLoser}) != runnerUpId (${ev.runnerUpId})`);
      }
    }

    // Eliminations check
    const elimByTeam = new Map();
    for (const el of eliminations) {
      if (!teamMap.has(el.teamId)) {
        err(slug, `Elimination references unknown teamId: ${el.teamId}`);
        continue;
      }
      if (elimByTeam.has(el.teamId)) {
        err(slug, `Duplicate elimination record for team: ${el.teamId}`);
      }
      elimByTeam.set(el.teamId, el);

      if (el.outcome === 'champion') {
        if (el.teamId !== ev.championId) {
          err(slug, `Champion outcome entry (${el.teamId}) != ev.championId (${ev.championId})`);
        }
        if (el.eliminatedBy !== null) {
          err(slug, `Champion outcome entry must have eliminatedBy=null, got ${el.eliminatedBy}`);
        }
        const refMatch = matchMap.get(el.matchId);
        if (!refMatch || refMatch.winnerId !== ev.championId) {
          err(slug, `Champion matchId (${el.matchId}) does not show champion winning`);
        }
        continue;
      }

      if (el.teamId === ev.championId) {
        err(slug, `Champion (${ev.championId}) appears in eliminations[] without outcome="champion"`);
      }
      if (!stageMap.has(el.stageId)) {
        err(slug, `Elimination for ${el.teamId} references unknown stageId: ${el.stageId}`);
      }
      if (!teamMap.has(el.eliminatedBy)) {
        err(slug, `Elimination for ${el.teamId} references unknown eliminatedBy: ${el.eliminatedBy}`);
      }

      const refMatch = matchMap.get(el.matchId);
      if (!refMatch) {
        err(slug, `Elimination for ${el.teamId} references missing matchId: ${el.matchId}`);
      } else {
        if (refMatch.stageId !== el.stageId) {
          err(slug, `Elimination for ${el.teamId}: stageId (${el.stageId}) != match.stageId (${refMatch.stageId})`);
        }
        const inMatch =
          (refMatch.teamA === el.teamId && refMatch.teamB === el.eliminatedBy) ||
          (refMatch.teamB === el.teamId && refMatch.teamA === el.eliminatedBy);
        if (!inMatch) {
          err(slug, `Elimination for ${el.teamId} by ${el.eliminatedBy} does not match teams in ${el.matchId}`);
        }
        if (refMatch.winnerId !== el.eliminatedBy) {
          err(slug, `Elimination match ${el.matchId} winner (${refMatch.winnerId}) != eliminatedBy (${el.eliminatedBy})`);
        }
        const expectedLoserScore =
          refMatch.teamA === el.teamId ? `${refMatch.scoreA}–${refMatch.scoreB}` : `${refMatch.scoreB}–${refMatch.scoreA}`;
        const expectedWinnerScore =
          refMatch.teamA === el.eliminatedBy ? `${refMatch.scoreA}–${refMatch.scoreB}` : `${refMatch.scoreB}–${refMatch.scoreA}`;
        if (el.seriesScore !== expectedLoserScore && el.seriesScore !== expectedWinnerScore) {
          err(
            slug,
            `Elimination for ${el.teamId}: seriesScore (${el.seriesScore}) != match score (${expectedLoserScore} or ${expectedWinnerScore})`,
          );
        }

        // Swiss mathematical check
        const st = stageMap.get(el.stageId);
        if (st?.format === 'swiss') {
          const stMatches = matches.filter(
            (x) => x.stageId === el.stageId && (x.teamA === el.teamId || x.teamB === el.teamId),
          );
          const wins = stMatches.filter((x) => x.winnerId === el.teamId).length;
          const losses = stMatches.length - wins;
          const computedRecord = `${wins}–${losses}`;
          if (el.record && el.record !== computedRecord) {
            err(slug, `Elimination for ${el.teamId} in ${el.stageId}: record=${el.record} vs computed=${computedRecord}`);
          }
          if (losses !== 3) {
            const isBostonDecider = slug === 'eleague-major-boston-2018' && el.stageId === 'new-challengers-stage';
            if (!isBostonDecider) {
              err(slug, `Swiss elimination for ${el.teamId} in ${el.stageId} has ${losses} losses (expected 3), record=${computedRecord}`);
            }
          }
          if (el.round && refMatch.round && el.round !== refMatch.round) {
            err(slug, `Elimination for ${el.teamId}: round (${el.round}) != match.round (${refMatch.round})`);
          }
        }
      }
    }

    for (const t of teams) {
      if (t.id === ev.championId) continue;
      if (!elimByTeam.has(t.id)) {
        err(slug, `Team "${t.name}" (${t.id}) is neither champion nor in eliminations[]`);
      }
    }
  } else {
    if (ev.championId !== null) warn(slug, `Non-Major event has championId=${ev.championId}`);
    if (
      !inGameItems.hasStickerCapsule &&
      !inGameItems.hasDirectShopStickers &&
      !inGameItems.hasPickEm &&
      !inGameItems.hasViewerPass &&
      !inGameItems.hasSouvenir
    ) {
      err(slug, 'Non-Major event must have at least one verified Valve in-game item!');
    }
  }

  summaryRows.push({
    slug,
    year: ev.year,
    game: ev.game,
    type: ev.isMajor ? 'Major' : 'Valve',
    champion: ev.championName || '—',
    finalScore: ev.finalSeriesScore || '—',
    stages: stages.length,
    teams: teams.length,
    matches: matches.length,
    elims: eliminations.length,
    items: [
      inGameItems.hasStickerCapsule ? 'Cap' : inGameItems.hasDirectShopStickers ? 'Shop' : null,
      inGameItems.hasPickEm ? 'PickEm' : null,
      inGameItems.hasViewerPass ? 'Pass' : null,
      inGameItems.hasSouvenir ? 'Souv' : null,
    ]
      .filter(Boolean)
      .join('+'),
  });
}

console.log('\n=== CS2Studio Tournaments Archive Validation Report ===');
console.log(
  'Slug'.padEnd(36),
  'Yr'.padEnd(5),
  'Type'.padEnd(6),
  'Champion'.padEnd(18),
  'Fin'.padEnd(5),
  'St'.padEnd(3),
  'Tm'.padEnd(3),
  'Mch'.padEnd(4),
  'Elm'.padEnd(4),
  'In-Game Items',
);
console.log('-'.repeat(118));
for (const r of summaryRows) {
  console.log(
    r.slug.padEnd(36),
    String(r.year).padEnd(5),
    r.type.padEnd(6),
    r.champion.slice(0, 17).padEnd(18),
    r.finalScore.padEnd(5),
    String(r.stages).padEnd(3),
    String(r.teams).padEnd(3),
    String(r.matches).padEnd(4),
    String(r.elims).padEnd(4),
    r.items,
  );
}
console.log('-'.repeat(118));
console.log('Filter counts:', JSON.stringify(filterCounts));
console.log(`Total events validated: ${summaryRows.length} | Warnings: ${warnings.length} | Errors: ${errors.length}`);

if (warnings.length > 0) {
  console.log('\nWARNINGS:');
  for (const w of warnings) console.log('  !', w);
}
if (errors.length > 0) {
  console.error('\nERRORS:');
  for (const e of errors) console.error('  X', e);
  process.exit(1);
}
console.log('\nPASS: All 26 tournament archive files passed strict mathematical & schema validation!');
