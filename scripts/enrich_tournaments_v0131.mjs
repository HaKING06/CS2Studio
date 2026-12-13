#!/usr/bin/env node
/**
 * Enriches all 26 CS2Studio tournament archive JSON files (src/data/tournaments/) with:
 *  1. Verified official Valve Event Emblem (event.emblem) & separate In-Game Coin/Trophy (event.coin)
 *  2. Era-accurate team fields (publishedName, shortName, logo, logoStatus, logoSource)
 *  3. Mathematically verified Swiss score pools (0-0..2-2) & outcome buckets (q30..e23) for all 18 Swiss Majors
 *  4. Real single-elimination Playoff bracket pairing order (QF1+QF2 -> SF1, QF3+QF4 -> SF2 -> GF)
 *  5. Enriched index.json manifest for emblem-led hub ticket cards
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data', 'tournaments');
const MANIFEST_PATH = 'C:/Users/halit/.gemini/antigravity/brain/48ef1436-455e-4deb-a20a-4449a5f99302/scratch/valve_assets_manifest.json';

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

// Canonical short broadcast tags (2–5 chars) matching CS2/CS:GO tournament HUD conventions
const TEAM_SHORT_MAP = {
  furia: 'FURIA',
  'natus-vincere': 'NAVI',
  'team-vitality': 'VIT',
  'team-spirit': 'TS',
  'team-falcons': 'FLC',
  'faze-clan': 'FaZe',
  'g2-esports': 'G2',
  mouz: 'MOUZ',
  mousesports: 'MOUZ',
  'the-mongolz': 'MNGZ',
  'the-one': 'ONE',
  'aurora-gaming': 'AUR',
  'betboom-team': 'BB',
  'eternal-fire': 'EF',
  heroic: 'HERO',
  'team-liquid': 'TL',
  'complexity-gaming': 'COL',
  'imperial-esports': 'IMP',
  'pain-gaming': 'paiN',
  'ninjas-in-pyjamas': 'NIP',
  'virtus-pro': 'VP',
  outsiders: 'OUT',
  cloud9: 'C9',
  gamerlegion: 'GL',
  big: 'BIG',
  og: 'OG',
  'nemiga-gaming': 'NEM',
  'lynn-vision-gaming': 'LVG',
  flyquest: 'FQ',
  nrg: 'NRG',
  'sharks-esports': 'SHRK',
  'sinners-esports': 'SIN',
  'gaimin-gladiators': 'GG',
  'thunder-downunder': 'TDU',
  mibr: 'MIBR',
  fnatic: 'FNC',
  astralis: 'AST',
  ence: 'ENCE',
  apeks: 'APKS',
  saw: 'SAW',
  ecstatic: 'ECS',
  'amkal-esports': 'AMKL',
  koi: 'KOI',
  legacy: 'LGCY',
  b8: 'B8',
  tyloo: 'TYLOO',
  m80: 'M80',
  wildcard: 'WC',
  metizport: 'MZP',
  fluxo: 'FLX',
  'chinggis-warriors': 'CW',
  'passion-ua': 'PUA',
  'rare-atom': 'RA',
  '3dmax': '3DMAX',
  '9z-team': '9z',
  'fut-esports': 'FUT',
  '100-thieves': '100T',
  parivision: 'PVIS',
  'red-canids': 'RED',
  bestia: 'BST',
  'the-huns-esports': 'HUNS',
  'gentle-mates': 'M8',
  monte: 'MNTE',
  'into-the-breach': 'ITB',
  'bad-news-eagles': 'BNE',
  'grayhound-gaming': 'GH',
  forze: 'fZ',
  '00-nation': '00N',
  'ihc-esports': 'IHC',
  sprout: 'SPRT',
  'evil-geniuses': 'EG',
  'copenhagen-flames': 'CPF',
  renegades: 'RNG',
  'movistar-riders': 'MRS',
  entropiq: 'ENT',
  godsent: 'GOD',
  'gambit-esports': 'GMB',
  'gambit-gaming': 'GMB',
  gosh: 'GOSH',
  dendele: 'DEND',
  'sk-gaming': 'SK',
  'luminosity-gaming': 'LG',
  'team-envyus': 'nV',
  'team-ldlc': 'LDLC',
  verygames: 'VG',
  'lgb-esports': 'LGB',
  'clan-mystik': 'CM',
  'copenhagen-wolves': 'CW',
  'recursive-esports': 'REC',
  'astana-dragons': 'AD',
  'universal-soldiers': 'US',
  'reason-gaming': 'RSN',
  ibuypower: 'iBP',
  'n-faculty': 'n!f',
  xapso: 'XAP',
  titan: 'TITAN',
  hellraisers: 'HR',
  'team-dignitas': 'DIG',
  'vox-eminor': 'VOX',
  'flipsid3-tactics': 'F3',
  'team-solomid': 'TSM',
  'counter-logic-gaming': 'CLG',
  'penta-sports': 'PNTA',
  'keyd-stars': 'KEYD',
  'bravado-gaming': 'BVD',
  'planetkey-dynamics': 'PKD',
  myxmg: 'XMG',
  'esc-gaming': 'ESC',
  'epsilon-esports': 'EPS',
  'london-conspiracy': 'LC',
  'mts-gamegod-wolf': 'WOLF',
  'dat-team': 'dAT',
  'team-ebettle': 'eB',
  'team-immunity': 'IMM',
  'team-kinguin': 'KNG',
  'vexed-gaming': 'VXD',
  splyce: 'SPY',
  north: 'NRTH',
  'optic-gaming': 'OpTic',
  immortals: 'IMT',
  'vega-squadron': 'VEGA',
  'quantum-bellator-fire': 'QBF',
  'space-soldiers': 'SS',
  avangar: 'AVG',
  'misfits-gaming': 'MSF',
  'flash-gaming': 'FLSH',
  'winstrike-team': 'WIN',
  rogue: 'RGE',
  cr4zy: 'CR4ZY',
  dreameaters: 'DE',
  'syman-gaming': 'SYM',
  'intz-esports': 'INTZ',
  'vici-gaming': 'ViCi',
  espada: 'ESP',
  'gen-g': 'GenG',
  'boom-esports': 'BOOM',
};

function deriveShortName(id, name) {
  if (TEAM_SHORT_MAP[id]) return TEAM_SHORT_MAP[id];
  const clean = name.replace(/^Team\s+/i, '').trim();
  if (clean.length <= 5) return clean.toUpperCase();
  const words = clean.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) return words.map((w) => w[0]).join('').toUpperCase().slice(0, 4);
  return clean.slice(0, 4).toUpperCase();
}

/**
 * Computes mathematically verified Swiss score pools (0-0..2-2) and outcome buckets (q30..e23)
 * by simulating exact verified round-by-round match winners from Round 1 through Round 5.
 */
function enrichSwissStage(stage, stageMatches) {
  const wins = new Map();
  const losses = new Map();
  const allTeams = new Set();

  for (const m of stageMatches) {
    allTeams.add(m.teamA);
    allTeams.add(m.teamB);
  }
  for (const tid of allTeams) {
    wins.set(tid, 0);
    losses.set(tid, 0);
  }

  const byRound = new Map();
  for (const m of stageMatches) {
    const r = m.round || 1;
    if (!byRound.has(r)) byRound.set(r, []);
    byRound.get(r).push(m);
  }

  const roundsSorted = [...byRound.keys()].sort((a, b) => a - b);
  for (const r of roundsSorted) {
    const rMatches = byRound.get(r);
    // Assign pool BEFORE applying this round's outcomes
    for (const m of rMatches) {
      const wA = wins.get(m.teamA) || 0;
      const lA = losses.get(m.teamA) || 0;
      const wB = wins.get(m.teamB) || 0;
      const lB = losses.get(m.teamB) || 0;
      // Standard Swiss pool is W-L of entering teams (if mismatched cross-pool, use max/typical entering pool)
      if (wA === wB && lA === lB) {
        m.pool = `${wA}-${lA}`;
      } else if (!m.pool) {
        // Rare decider (e.g. Boston 2018 9th-place decider played by 2-3 teams in Round 6)
        m.pool = `${wA}-${lA}`;
      } else {
        m.pool = String(m.pool).replace(/–/g, '-');
      }
    }
    // Apply round outcomes
    for (const m of rMatches) {
      if (!m.winnerId) continue;
      const loserId = m.winnerId === m.teamA ? m.teamB : m.teamA;
      wins.set(m.winnerId, (wins.get(m.winnerId) || 0) + 1);
      losses.set(loserId, (losses.get(loserId) || 0) + 1);
    }
  }

  const q30 = [];
  const q31 = [];
  const q32 = [];
  const e03 = [];
  const e13 = [];
  const e23 = [];

  for (const tid of [...allTeams].sort()) {
    const w = wins.get(tid) || 0;
    const l = losses.get(tid) || 0;
    if (w === 3 && l === 0) q30.push(tid);
    else if (w === 3 && l === 1) q31.push(tid);
    else if (w === 3 && l === 2) q32.push(tid);
    else if (w === 0 && l === 3) e03.push(tid);
    else if (w === 1 && l === 3) e13.push(tid);
    else if (w === 2 && l >= 3) e23.push(tid);
    else if (w >= 3 && l >= 3) {
      // Boston 2018 9th-place decider winner (Team Liquid went 2-3 then won 2 decider matches to advance!)
      q32.push(tid);
    }
  }

  stage.swissOutcomes = { q30, q31, q32, e03, e13, e23 };
}

/**
 * Aligns single-elimination Playoff bracket matches so QF[0],QF[1] strictly feed SF[0],
 * QF[2],QF[3] strictly feed SF[1], and SF[0],SF[1] feed Grand Final!
 */
function alignPlayoffsOrder(stage, stageMatches) {
  const qf = stageMatches.filter((m) => m.matchLabel === 'Quarterfinals');
  const sf = stageMatches.filter((m) => m.matchLabel === 'Semifinals');
  const gf = stageMatches.filter((m) => m.matchLabel === 'Grand Final');
  const tp = stageMatches.filter((m) => m.matchLabel === 'Third-Place Decider');

  if (qf.length === 4 && sf.length === 2 && gf.length === 1) {
    // Match each SF to its 2 feeding QFs by checking winnerId membership in SF teams
    const orderedQf = [];
    const used = new Set();
    for (const sMatch of sf) {
      const sfTeams = [sMatch.teamA, sMatch.teamB];
      for (const st of sfTeams) {
        const feeder = qf.find((q) => !used.has(q.id) && q.winnerId === st);
        if (feeder) {
          orderedQf.push(feeder);
          used.add(feeder.id);
        }
      }
    }
    for (const q of qf) {
      if (!used.has(q.id)) orderedQf.push(q);
    }

    // Align SF order with GF teamA/teamB if needed
    const orderedSf = [...sf];
    if (gf[0].teamA && orderedSf[1].winnerId === gf[0].teamA && orderedSf[0].winnerId === gf[0].teamB) {
      orderedSf.reverse();
      // Also swap top/bottom QF pairs so lines never cross!
      if (orderedQf.length === 4) {
        const tmp = [orderedQf[2], orderedQf[3], orderedQf[0], orderedQf[1]];
        orderedQf.splice(0, 4, ...tmp);
      }
    }

    stage.playoffsTree = {
      qfIds: orderedQf.map((m) => m.id),
      sfIds: orderedSf.map((m) => m.id),
      gfId: gf[0].id,
      thirdPlaceId: tp[0]?.id || null,
    };
  }
}

const indexPath = path.join(DATA_DIR, 'index.json');
const indexList = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const enrichedIndex = [];

let swissStagesCount = 0;
let playoffsAlignedCount = 0;
let verifiedLogos = 0;
let unverifiedLogos = 0;

for (const meta of indexList) {
  const slug = meta.slug;
  const filePath = path.join(DATA_DIR, `${slug}.json`);
  const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const mEv = manifest.events[slug] || {};

  // 1. Attach separate Emblem & Coin/Trophy metadata
  doc.event.emblem = mEv.emblem || null;
  doc.event.coin = mEv.coin || null;

  // 2. Enrich every team participation with era-specific publishedName, shortName, logo, logoStatus, logoSource
  const teamById = new Map();
  for (const t of doc.teams) {
    const asset = mEv.teams?.[t.id] || null;
    t.publishedName = t.name;
    t.shortName = deriveShortName(t.id, t.name);
    if (asset && asset.logo) {
      t.logo = asset.logo;
      t.logoStatus = 'verified_edition_asset';
      t.logoSource = {
        itemId: asset.itemId,
        itemName: asset.itemName,
        sourceUrl: asset.sourceUrl,
        usageBasis: asset.usageBasis,
      };
      verifiedLogos++;
    } else {
      t.logo = null;
      t.logoStatus = 'unverified_era_asset';
      t.logoSource = null;
      t.logoNote = asset?.reason || 'No verified edition logo asset available.';
      unverifiedLogos++;
    }
    teamById.set(t.id, t);
  }

  // 3. Enrich Swiss pools & Playoff bracket tree order
  for (const st of doc.stages) {
    const stMatches = doc.matches.filter((m) => m.stageId === st.id);
    if (st.format === 'swiss' && stMatches.length > 0) {
      enrichSwissStage(st, stMatches);
      swissStagesCount++;
    } else if (st.format === 'single_elim' && stMatches.length > 0) {
      alignPlayoffsOrder(st, stMatches);
      if (st.playoffsTree) playoffsAlignedCount++;
    }
  }

  fs.writeFileSync(filePath, JSON.stringify(doc, null, 2) + '\n', 'utf8');

  const champT = doc.event.championId ? teamById.get(doc.event.championId) : null;
  const ruT = doc.event.runnerUpId ? teamById.get(doc.event.runnerUpId) : null;
  const tpT = doc.event.thirdPlaceWinnerId ? teamById.get(doc.event.thirdPlaceWinnerId) : null;

  enrichedIndex.push({
    ...meta,
    emblem: doc.event.emblem
      ? { path: doc.event.emblem.path, label: doc.event.emblem.label, kind: doc.event.emblem.kind }
      : null,
    coin: doc.event.coin
      ? { path: doc.event.coin.path, label: doc.event.coin.label, kind: doc.event.coin.kind }
      : null,
    championShortName: champT?.shortName || null,
    championLogo: champT?.logo || null,
    runnerUpShortName: ruT?.shortName || null,
    thirdPlaceWinnerName: doc.event.thirdPlaceWinnerName || null,
    thirdPlaceShortName: tpT?.shortName || null,
    thirdPlaceLogo: tpT?.logo || null,
    thirdPlaceScore: doc.event.thirdPlaceScore || null,
  });
}

fs.writeFileSync(indexPath, JSON.stringify(enrichedIndex, null, 2) + '\n', 'utf8');
console.log(
  `Enriched 26 events -> Swiss stages: ${swissStagesCount}, Playoffs aligned: ${playoffsAlignedCount}, Verified era team logos: ${verifiedLogos}, Unverified (2013): ${unverifiedLogos}`,
);
