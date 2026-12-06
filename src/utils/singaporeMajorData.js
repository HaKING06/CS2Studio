/**
 * PGL Major Singapore 2026 — Official 32-Team Registry & Verified Swiss Dataset
 * Event Dates: Nov 24 – Dec 13, 2026 (Playoffs: Singapore Indoor Stadium, $1,250,000)
 * Hydrated directly from Liquipedia snapshot (`public/data/singapore2026.json`) + Live Edge Sync.
 */
import liveSnapshot from './singaporeSnapshot.js';

export const MAJOR_META = {
  id: 'pgl-singapore-2026',
  name: 'PGL Major Singapore 2026',
  dates: 'Nov 24 – Dec 13, 2026',
  venue: 'Singapore Indoor Stadium',
  prizePool: '$1,250,000',
  snapshotDate: liveSnapshot.syncedAt || '2026-12-06T17:05:00Z',
  activeStage: 'playoffs',
  majorEmblem: '/assets/major/singapore2026_emblem.svg',
  majorLion: '/assets/major/singapore2026_lion.svg',
};

export const SINGAPORE_TEAMS = {
  // Stage 3 VRS Direct Invites (#1-#8)
  mouz: { id: 'mouz', name: 'MOUZ', short: 'MOUZ', region: 'EU', entry: 'Stage 3', seed: 1, color: '#ef4444', logo: '/assets/teams/mouz.svg' },
  vitality: { id: 'vitality', name: 'Team Vitality', short: 'VIT', region: 'EU', entry: 'Stage 3', seed: 2, color: '#facc15', logo: '/assets/teams/vitality.svg' },
  aurora: { id: 'aurora', name: 'Aurora Gaming', short: 'AUR', region: 'EU', entry: 'Stage 3', seed: 3, color: '#38bdf8', logo: '/assets/teams/aurora.svg' },
  furia: { id: 'furia', name: 'FURIA Esports', short: 'FURIA', region: 'AM', entry: 'Stage 3', seed: 4, color: '#94a3b8', logo: '/assets/teams/furia.svg' },
  spirit: { id: 'spirit', name: 'Team Spirit', short: 'TS', region: 'EU', entry: 'Stage 3', seed: 5, color: '#cbd5e1', logo: '/assets/teams/spirit.svg' },
  betboom: { id: 'betboom', name: 'BetBoom Team', short: 'BB', region: 'EU', entry: 'Stage 3', seed: 6, color: '#fb923c', logo: '/assets/teams/betboom.svg' },
  falcons: { id: 'falcons', name: 'Team Falcons', short: 'FLC', region: 'EU', entry: 'Stage 3', seed: 7, color: '#22c55e', logo: '/assets/teams/falcons.svg' },
  legacy: { id: 'legacy', name: 'Legacy', short: 'LGCY', region: 'AM', entry: 'Stage 3', seed: 8, color: '#818cf8', logo: '/assets/teams/legacy.svg' },

  // Stage 2 Direct Invites
  fut: { id: 'fut', name: 'FUT Esports', short: 'FUT', region: 'EU', entry: 'Stage 2', seed: 9, color: '#f97316', logo: '/assets/teams/fut.svg' },
  g2: { id: 'g2', name: 'G2 Esports', short: 'G2', region: 'EU', entry: 'Stage 2', seed: 10, color: '#e11d48', logo: '/assets/teams/g2.svg' },
  theone: { id: 'theone', name: '1win (The One)', short: '1W', region: 'EU', entry: 'Stage 2', seed: 11, color: '#a855f7', logo: '/assets/teams/theone.svg' },
  nip: { id: 'nip', name: 'Ninjas in Pyjamas', short: 'NIP', region: 'EU', entry: 'Stage 1', seed: 12, color: '#d4e157', logo: '/assets/teams/nip.svg' },
  astralis: { id: 'astralis', name: 'Astralis', short: 'AST', region: 'EU', entry: 'Stage 2', seed: 13, color: '#ef4444', logo: '/assets/teams/astralis.svg' },
  nemiga: { id: 'nemiga', name: 'Nemiga Gaming', short: 'NEM', region: 'EU', entry: 'Stage 2', seed: 14, color: '#f43f5e', logo: '/assets/teams/nemiga.svg' },
  '100t': { id: '100t', name: '100 Thieves', short: '100T', region: 'AM', entry: 'Stage 1', seed: 15, color: '#dc2626', logo: '/assets/teams/100t.svg' },
  navi: { id: 'navi', name: 'Natus Vincere', short: 'NAVI', region: 'EU', entry: 'Stage 2', seed: 16, color: '#eab308', logo: '/assets/teams/navi.svg' },
  mongolz: { id: 'mongolz', name: 'The MongolZ', short: 'MNGZ', region: 'AS', entry: 'Stage 2', seed: 17, color: '#f59e0b', logo: '/assets/teams/mongolz.svg' },
  mibr: { id: 'mibr', name: 'MIBR', short: 'MIBR', region: 'AM', entry: 'Stage 2', seed: 18, color: '#3b82f6', logo: '/assets/teams/mibr.svg' },

  // Stage 1 Starters
  flyquest: { id: 'flyquest', name: 'FlyQuest', short: 'FQ', region: 'AS', entry: 'Stage 1', seed: 19, color: '#10b981', logo: '/assets/teams/flyquest.svg' },
  liquid: { id: 'liquid', name: 'Team Liquid', short: 'TL', region: 'AM', entry: 'Stage 1', seed: 20, color: '#60a5fa', logo: '/assets/teams/liquid.svg' },
  ef: { id: 'ef', name: 'Eternal Fire', short: 'EF', region: 'EU', entry: 'Stage 1', seed: 21, color: '#f97316', logo: '/assets/teams/ef.svg' },
  parivision: { id: 'parivision', name: 'PARIVISION', short: 'PVIS', region: 'EU', entry: 'Stage 1', seed: 22, color: '#2dd4bf', logo: '/assets/teams/parivision.svg' },
  lynn: { id: 'lynn', name: 'Lynn Vision', short: 'LVG', region: 'AS', entry: 'Stage 1', seed: 23, color: '#fbbf24', logo: '/assets/teams/lynn.svg' },
  imperial: { id: 'imperial', name: 'Imperial Esports', short: 'IMP', region: 'AM', entry: 'Stage 1', seed: 24, color: '#22c55e', logo: '/assets/teams/imperial.svg' },
  m80: { id: 'm80', name: 'M80', short: 'M80', region: 'AM', entry: 'Stage 1', seed: 25, color: '#a3e635', logo: '/assets/teams/m80.svg' },
  wildcard: { id: 'wildcard', name: 'Wildcard', short: 'WC', region: 'AM', entry: 'Stage 1', seed: 26, color: '#f43f5e', logo: '/assets/teams/wildcard.svg' },
  heroic: { id: 'heroic', name: 'HEROIC', short: 'HERO', region: 'EU', entry: 'Stage 1', seed: 27, color: '#fb7185', logo: '/assets/teams/heroic.svg' },
  chinggis: { id: 'chinggis', name: 'Chinggis Warriors', short: 'CW', region: 'AS', entry: 'Stage 1', seed: 28, color: '#eab308', logo: '/assets/teams/chinggis.svg' },
  '9z': { id: '9z', name: '9z Team', short: '9z', region: 'AM', entry: 'Stage 1', seed: 29, color: '#a855f7', logo: '/assets/teams/9z.png' },
  faze: { id: 'faze', name: 'FaZe Clan', short: 'FaZe', region: 'EU', entry: 'Stage 1', seed: 30, color: '#ef4444', logo: '/assets/teams/faze.svg' },
  gosh: { id: 'gosh', name: 'GOSH', short: 'GOSH', region: 'EU', entry: 'Stage 1', seed: 31, color: '#f97316', logo: '/assets/teams/gosh.svg' },
  dendele: { id: 'dendele', name: 'DENDELE', short: 'DEND', region: 'EU', entry: 'Stage 1', seed: 32, color: '#38bdf8', logo: '/assets/teams/dendele.svg' },
};

/**
 * STAGE 3 (Dec 2–6, 2026 — LIVE)
 * Rounds 1–4 verified from HLTV & Liquipedia results up to Dec 5, 2026.
 * Round 5 pairings are generated dynamically by our Valve Buchholz engine!
 */
export const STAGE_3_TEAMS = [
  { ...SINGAPORE_TEAMS.mouz, seed: 1 },
  { ...SINGAPORE_TEAMS.vitality, seed: 2 },
  { ...SINGAPORE_TEAMS.aurora, seed: 3 },
  { ...SINGAPORE_TEAMS.furia, seed: 4 },
  { ...SINGAPORE_TEAMS.spirit, seed: 5 },
  { ...SINGAPORE_TEAMS.betboom, seed: 6 },
  { ...SINGAPORE_TEAMS.falcons, seed: 7 },
  { ...SINGAPORE_TEAMS.legacy, seed: 8 },
  { ...SINGAPORE_TEAMS.fut, seed: 9 },
  { ...SINGAPORE_TEAMS.g2, seed: 10 },
  { ...SINGAPORE_TEAMS.theone, seed: 11 },
  { ...SINGAPORE_TEAMS.nip, seed: 12 },
  { ...SINGAPORE_TEAMS.astralis, seed: 13 },
  { ...SINGAPORE_TEAMS.nemiga, seed: 14 },
  { ...SINGAPORE_TEAMS['100t'], seed: 15 },
  { ...SINGAPORE_TEAMS.navi, seed: 16 },
];

export const STAGE_3_OFFICIAL_MATCHES = liveSnapshot.stage3Matches || [];
export const STAGE_2_OFFICIAL_MATCHES = liveSnapshot.stage2Matches || [];
export const STAGE_1_OFFICIAL_MATCHES = liveSnapshot.stage1Matches || [];
export const PLAYOFFS_OFFICIAL = liveSnapshot.playoffs || { qf: [], sf: [], gf: null };

export const STAGE_2_TEAMS = [
  { ...SINGAPORE_TEAMS.fut, seed: 1 },
  { ...SINGAPORE_TEAMS.nemiga, seed: 2 },
  { ...SINGAPORE_TEAMS.mongolz, seed: 3 },
  { ...SINGAPORE_TEAMS.navi, seed: 4 },
  { ...SINGAPORE_TEAMS.g2, seed: 5 },
  { ...SINGAPORE_TEAMS.theone, seed: 6 },
  { ...SINGAPORE_TEAMS.mibr, seed: 7 },
  { ...SINGAPORE_TEAMS.astralis, seed: 8 },
  { ...SINGAPORE_TEAMS.flyquest, seed: 9 },
  { ...SINGAPORE_TEAMS.nip, seed: 10 },
  { ...SINGAPORE_TEAMS.ef, seed: 11 },
  { ...SINGAPORE_TEAMS.liquid, seed: 12 },
  { ...SINGAPORE_TEAMS.parivision, seed: 13 },
  { ...SINGAPORE_TEAMS.lynn, seed: 14 },
  { ...SINGAPORE_TEAMS.imperial, seed: 15 },
  { ...SINGAPORE_TEAMS['100t'], seed: 16 },
];

export const STAGE_2_OFFICIAL_RESULTS = [
  // Final verified outcomes for all 16 Stage 2 participants
  { id: 'fut', finalRecord: '3-0', qualified: true, note: 'Advanced Seed #9' },
  { id: 'g2', finalRecord: '3-0', qualified: true, note: 'Advanced Seed #10' },
  { id: 'theone', finalRecord: '3-1', qualified: true, note: 'Advanced Seed #11' },
  { id: 'nip', finalRecord: '3-1', qualified: true, note: 'Advanced Seed #12' },
  { id: 'astralis', finalRecord: '3-1', qualified: true, note: 'Advanced Seed #13' },
  { id: 'nemiga', finalRecord: '3-2', qualified: true, note: 'Advanced Seed #14 (def. MIBR 2-0)' },
  { id: '100t', finalRecord: '3-2', qualified: true, note: 'Advanced Seed #15 (def. FlyQuest 2-1)' },
  { id: 'navi', finalRecord: '3-2', qualified: true, note: 'Advanced Seed #16 (def. MongolZ 2-1)' },
  { id: 'mongolz', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs NAVI' },
  { id: 'mibr', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs Nemiga' },
  { id: 'flyquest', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs 100T' },
  { id: 'liquid', finalRecord: '1-3', qualified: false, note: 'Eliminated R4' },
  { id: 'parivision', finalRecord: '1-3', qualified: false, note: 'Eliminated R4 vs 100T' },
  { id: 'ef', finalRecord: '1-3', qualified: false, note: 'Eliminated R4' },
  { id: 'imperial', finalRecord: '0-3', qualified: false, note: 'Eliminated R3 vs PARIVISION' },
  { id: 'lynn', finalRecord: '0-3', qualified: false, note: 'Eliminated R3 vs Eternal Fire' },
];

export const STAGE_1_TEAMS = [
  { ...SINGAPORE_TEAMS.nip, seed: 1 },
  { ...SINGAPORE_TEAMS.flyquest, seed: 2 },
  { ...SINGAPORE_TEAMS.ef, seed: 3 },
  { ...SINGAPORE_TEAMS.liquid, seed: 4 },
  { ...SINGAPORE_TEAMS.parivision, seed: 5 },
  { ...SINGAPORE_TEAMS['100t'], seed: 6 },
  { ...SINGAPORE_TEAMS.lynn, seed: 7 },
  { ...SINGAPORE_TEAMS.imperial, seed: 8 },
  { ...SINGAPORE_TEAMS.m80, seed: 9 },
  { ...SINGAPORE_TEAMS.wildcard, seed: 10 },
  { ...SINGAPORE_TEAMS.heroic, seed: 11 },
  { ...SINGAPORE_TEAMS.chinggis, seed: 12 },
  { ...SINGAPORE_TEAMS['9z'], seed: 13 },
  { ...SINGAPORE_TEAMS.faze, seed: 14 },
  { ...SINGAPORE_TEAMS.gosh, seed: 15 },
  { ...SINGAPORE_TEAMS.dendele, seed: 16 },
];

export const STAGE_1_OFFICIAL_RESULTS = [
  { id: 'flyquest', finalRecord: '3-0', qualified: true, note: 'Advanced to Stage 2' },
  { id: 'nip', finalRecord: '3-0', qualified: true, note: 'Advanced to Stage 2' },
  { id: 'ef', finalRecord: '3-1', qualified: true, note: 'Advanced to Stage 2 (def. M80 2-1)' },
  { id: 'liquid', finalRecord: '3-1', qualified: true, note: 'Advanced to Stage 2 (def. Imperial 2-1)' },
  { id: 'parivision', finalRecord: '3-1', qualified: true, note: 'Advanced to Stage 2 (def. Lynn 2-0)' },
  { id: '100t', finalRecord: '3-2', qualified: true, note: 'Advanced to Stage 2 (def. M80 2-1)' },
  { id: 'lynn', finalRecord: '3-2', qualified: true, note: 'Advanced to Stage 2 (def. HEROIC 2-0)' },
  { id: 'imperial', finalRecord: '3-2', qualified: true, note: 'Advanced to Stage 2 (def. Wildcard 2-1)' },
  { id: 'm80', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs 100 Thieves' },
  { id: 'wildcard', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs Imperial' },
  { id: 'heroic', finalRecord: '2-3', qualified: false, note: 'Eliminated R5 vs Lynn Vision' },
  { id: 'chinggis', finalRecord: '1-3', qualified: false, note: 'Eliminated R4' },
  { id: '9z', finalRecord: '1-3', qualified: false, note: 'Eliminated R4' },
  { id: 'faze', finalRecord: '1-3', qualified: false, note: 'Eliminated R4 vs HEROIC (1-2)' },
  { id: 'gosh', finalRecord: '0-3', qualified: false, note: 'Eliminated R3' },
  { id: 'dendele', finalRecord: '0-3', qualified: false, note: 'Eliminated R3' },
];
