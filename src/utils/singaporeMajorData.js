/**
 * PGL Major Singapore 2026 — Official 32-Team Registry & Verified Swiss Dataset
 * Event Dates: Nov 24 – Dec 13, 2026 (Playoffs: Singapore Indoor Stadium, $1,250,000)
 * Data snapshot synced as of Dec 5, 2026 (End of Stage 3 Round 4, heading into Stage 3 Round 5 Dec 6).
 */

export const MAJOR_META = {
  id: 'pgl-singapore-2026',
  name: 'PGL Major Singapore 2026',
  dates: 'Nov 24 – Dec 13, 2026',
  venue: 'Singapore Indoor Stadium',
  prizePool: '$1,250,000',
  snapshotDate: '2026-12-05',
  activeStage: 'stage3',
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
  theone: { id: 'theone', name: 'The One', short: 'ONE', region: 'EU', entry: 'Stage 2', seed: 11, color: '#a855f7', logo: '/assets/teams/theone.svg' },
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

export const STAGE_3_OFFICIAL_MATCHES = [
  // Round 1 (Dec 2 — All Bo3)
  { id: 's3-r1-1', round: 1, pool: '0-0', bo: 3, teamA: 'mouz', teamB: 'fut', winnerId: 'fut', scoreA: 0, scoreB: 2, maps: 'Ancient 5–13, Mirage 9–13', date: 'Dec 2' },
  { id: 's3-r1-2', round: 1, pool: '0-0', bo: 3, teamA: 'vitality', teamB: 'g2', winnerId: 'g2', scoreA: 1, scoreB: 2, maps: 'Mirage 13–5, Dust2 7–13, Inferno 11–13', date: 'Dec 2' },
  { id: 's3-r1-3', round: 1, pool: '0-0', bo: 3, teamA: 'aurora', teamB: 'theone', winnerId: 'theone', scoreA: 0, scoreB: 2, maps: '0–2', date: 'Dec 2' },
  { id: 's3-r1-4', round: 1, pool: '0-0', bo: 3, teamA: 'furia', teamB: 'nip', winnerId: 'furia', scoreA: 2, scoreB: 0, maps: 'Ancient 13–11, Inferno 13–11', date: 'Dec 2' },
  { id: 's3-r1-5', round: 1, pool: '0-0', bo: 3, teamA: 'spirit', teamB: 'astralis', winnerId: 'spirit', scoreA: 2, scoreB: 0, maps: 'Ancient 13–4, Mirage 13–11', date: 'Dec 2' },
  { id: 's3-r1-6', round: 1, pool: '0-0', bo: 3, teamA: 'betboom', teamB: 'nemiga', winnerId: 'nemiga', scoreA: 1, scoreB: 2, maps: 'Inferno 13–6, Nuke 5–13, Dust2 8–13', date: 'Dec 2' },
  { id: 's3-r1-7', round: 1, pool: '0-0', bo: 3, teamA: 'falcons', teamB: '100t', winnerId: 'falcons', scoreA: 2, scoreB: 1, maps: 'Cache 13–4, Mirage 11–13, Nuke 13–6', date: 'Dec 2' },
  { id: 's3-r1-8', round: 1, pool: '0-0', bo: 3, teamA: 'legacy', teamB: 'navi', winnerId: 'navi', scoreA: 0, scoreB: 2, maps: 'Ancient 13–16, Mirage 2–13', date: 'Dec 2' },

  // Round 2 (Dec 3 — 1-0 High & 0-1 Low, All Bo3)
  { id: 's3-r2-1', round: 2, pool: '1-0', bo: 3, teamA: 'fut', teamB: 'g2', winnerId: 'fut', scoreA: 2, scoreB: 0, maps: 'Dust2 13–4, Mirage 13–6', date: 'Dec 3' },
  { id: 's3-r2-2', round: 2, pool: '1-0', bo: 3, teamA: 'theone', teamB: 'falcons', winnerId: 'theone', scoreA: 2, scoreB: 0, maps: 'Mirage 13–11, Anubis 16–14', date: 'Dec 3' },
  { id: 's3-r2-3', round: 2, pool: '1-0', bo: 3, teamA: 'furia', teamB: 'navi', winnerId: 'furia', scoreA: 2, scoreB: 1, maps: 'Ancient 11–13, Inferno 13–10, Mirage 13–2', date: 'Dec 3' },
  { id: 's3-r2-4', round: 2, pool: '1-0', bo: 3, teamA: 'spirit', teamB: 'nemiga', winnerId: 'spirit', scoreA: 2, scoreB: 0, maps: 'Cache 13–8, Nuke 16–12', date: 'Dec 3' },
  { id: 's3-r2-5', round: 2, pool: '0-1', bo: 3, teamA: 'vitality', teamB: 'astralis', winnerId: 'vitality', scoreA: 2, scoreB: 0, maps: 'Cache 16–13, Dust2 16–13', date: 'Dec 3' },
  { id: 's3-r2-6', round: 2, pool: '0-1', bo: 3, teamA: 'mouz', teamB: '100t', winnerId: 'mouz', scoreA: 2, scoreB: 1, maps: '2–1', date: 'Dec 3' },
  { id: 's3-r2-7', round: 2, pool: '0-1', bo: 3, teamA: 'nip', teamB: 'aurora', winnerId: 'nip', scoreA: 2, scoreB: 1, maps: 'Mirage 13–9, Dust2 7–13, Nuke 13–6', date: 'Dec 3' },
  { id: 's3-r2-8', round: 2, pool: '0-1', bo: 3, teamA: 'legacy', teamB: 'betboom', winnerId: 'legacy', scoreA: 2, scoreB: 1, maps: 'Cache 13–11, Nuke 9–13, Ancient 13–10', date: 'Dec 3' },

  // Round 3 (Dec 4 — 2-0 Qualifiers, 1-1 Mid, 0-2 Eliminations, All Bo3)
  { id: 's3-r3-1', round: 3, pool: '2-0', bo: 3, teamA: 'furia', teamB: 'theone', winnerId: 'furia', scoreA: 2, scoreB: 0, maps: 'Cache 13–1, Dust2 13–6', date: 'Dec 4' },
  { id: 's3-r3-2', round: 3, pool: '2-0', bo: 3, teamA: 'fut', teamB: 'spirit', winnerId: 'fut', scoreA: 2, scoreB: 1, maps: 'Dust2 13–8, Cache 4–13, Anubis 13–9', date: 'Dec 4' },
  { id: 's3-r3-3', round: 3, pool: '1-1', bo: 3, teamA: 'vitality', teamB: 'navi', winnerId: 'vitality', scoreA: 2, scoreB: 1, maps: 'Inferno 13–10, Anubis 11–13, Cache 16–12', date: 'Dec 4' },
  { id: 's3-r3-4', round: 3, pool: '1-1', bo: 3, teamA: 'mouz', teamB: 'nemiga', winnerId: 'mouz', scoreA: 2, scoreB: 1, maps: 'Ancient 13–11, Nuke 4–13, Dust2 13–10', date: 'Dec 4' },
  { id: 's3-r3-5', round: 3, pool: '1-1', bo: 3, teamA: 'g2', teamB: 'legacy', winnerId: 'g2', scoreA: 2, scoreB: 1, maps: 'Mirage 11–13, Inferno 16–13, Dust2 13–7', date: 'Dec 4' },
  { id: 's3-r3-6', round: 3, pool: '1-1', bo: 3, teamA: 'nip', teamB: 'falcons', winnerId: 'nip', scoreA: 2, scoreB: 0, maps: 'Ancient 13–6, Dust2 13–7', date: 'Dec 4' },
  { id: 's3-r3-7', round: 3, pool: '0-2', bo: 3, teamA: 'betboom', teamB: 'astralis', winnerId: 'betboom', scoreA: 2, scoreB: 1, maps: 'Mirage 2–13, Cache 13–3, Dust2 13–11', date: 'Dec 4' },
  { id: 's3-r3-8', round: 3, pool: '0-2', bo: 3, teamA: 'aurora', teamB: '100t', winnerId: 'aurora', scoreA: 2, scoreB: 0, maps: 'Nuke 13–11, Dust2 13–9', date: 'Dec 4' },

  // Round 4 (Dec 5 — LIVE COMPLETED TODAY: 2-1 Qualifiers & 1-2 Eliminations, All Bo3)
  { id: 's3-r4-1', round: 4, pool: '2-1', bo: 3, teamA: 'vitality', teamB: 'nip', winnerId: 'vitality', scoreA: 2, scoreB: 0, maps: 'Dust2 13–6, Nuke 13–5', date: 'Dec 5' },
  { id: 's3-r4-2', round: 4, pool: '2-1', bo: 3, teamA: 'theone', teamB: 'mouz', winnerId: 'theone', scoreA: 2, scoreB: 1, maps: '2–1 (Dust2 13–11)', date: 'Dec 5' },
  { id: 's3-r4-3', round: 4, pool: '2-1', bo: 3, teamA: 'g2', teamB: 'spirit', winnerId: 'g2', scoreA: 2, scoreB: 0, maps: 'Nuke 16–14, Ancient 13–11', date: 'Dec 5' },
  { id: 's3-r4-4', round: 4, pool: '1-2', bo: 3, teamA: 'navi', teamB: 'betboom', winnerId: 'navi', scoreA: 2, scoreB: 0, maps: 'Mirage 13–11, Ancient 16–12', date: 'Dec 5' },
  { id: 's3-r4-5', round: 4, pool: '1-2', bo: 3, teamA: 'legacy', teamB: 'nemiga', winnerId: 'legacy', scoreA: 2, scoreB: 0, maps: 'Mirage 13–7, Ancient 13–11', date: 'Dec 5' },
  { id: 's3-r4-6', round: 4, pool: '1-2', bo: 3, teamA: 'falcons', teamB: 'aurora', winnerId: 'falcons', scoreA: 2, scoreB: 1, maps: '2–1', date: 'Dec 5' },
];

/**
 * STAGE 2 (Nov 28 – Dec 1, 2026 — Completed Official Standings + Verified Rounds)
 */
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

export const STAGE_2_OFFICIAL_MATCHES = [
  // Verified Round 1 (Nov 28 — Bo1)
  { id: 's2-r1-1', round: 1, pool: '0-0', bo: 1, teamA: 'fut', teamB: 'flyquest', winnerId: 'fut', scoreA: 13, scoreB: 10, maps: 'Cache 13–10', date: 'Nov 28' },
  { id: 's2-r1-2', round: 1, pool: '0-0', bo: 1, teamA: 'nemiga', teamB: 'nip', winnerId: 'nip', scoreA: 7, scoreB: 13, maps: 'Mirage 7–13', date: 'Nov 28' },
  { id: 's2-r1-3', round: 1, pool: '0-0', bo: 1, teamA: 'mongolz', teamB: 'lynn', winnerId: 'mongolz', scoreA: 13, scoreB: 9, maps: 'Inferno 13–9', date: 'Nov 28' },
  { id: 's2-r1-4', round: 1, pool: '0-0', bo: 1, teamA: 'navi', teamB: 'parivision', winnerId: 'navi', scoreA: 13, scoreB: 10, maps: 'Ancient 13–10', date: 'Nov 28' },
  { id: 's2-r1-5', round: 1, pool: '0-0', bo: 1, teamA: 'g2', teamB: 'liquid', winnerId: 'g2', scoreA: 13, scoreB: 8, maps: 'Mirage 13–8', date: 'Nov 28' },
  { id: 's2-r1-6', round: 1, pool: '0-0', bo: 1, teamA: 'theone', teamB: 'ef', winnerId: 'theone', scoreA: 13, scoreB: 10, maps: 'Cache 13–10', date: 'Nov 28' },
  { id: 's2-r1-7', round: 1, pool: '0-0', bo: 1, teamA: 'mibr', teamB: '100t', winnerId: '100t', scoreA: 11, scoreB: 13, maps: 'Cache 11–13', date: 'Nov 28' },
  { id: 's2-r1-8', round: 1, pool: '0-0', bo: 1, teamA: 'astralis', teamB: 'imperial', winnerId: 'astralis', scoreA: 13, scoreB: 9, maps: 'Inferno 13–9', date: 'Nov 28' },
  // Verified Key Deciders from Rounds 2–5
  { id: 's2-r2-1', round: 2, pool: '1-0', bo: 1, teamA: 'fut', teamB: '100t', winnerId: 'fut', scoreA: 13, scoreB: 8, maps: 'Cache 13–8', date: 'Nov 29' },
  { id: 's2-r2-2', round: 2, pool: '1-0', bo: 1, teamA: 'navi', teamB: 'astralis', winnerId: 'astralis', scoreA: 11, scoreB: 13, maps: '11–13', date: 'Nov 29' },
  { id: 's2-r2-3', round: 2, pool: '1-0', bo: 1, teamA: 'g2', teamB: 'nip', winnerId: 'g2', scoreA: 13, scoreB: 10, maps: '13–10', date: 'Nov 29' },
  { id: 's2-r2-4', round: 2, pool: '1-0', bo: 1, teamA: 'theone', teamB: 'mongolz', winnerId: 'theone', scoreA: 13, scoreB: 10, maps: '13–10', date: 'Nov 29' },
  { id: 's2-r3-1', round: 3, pool: '2-0', bo: 3, teamA: 'g2', teamB: 'astralis', winnerId: 'g2', scoreA: 2, scoreB: 0, maps: 'G2 3–0', date: 'Nov 29' },
  { id: 's2-r3-2', round: 3, pool: '2-0', bo: 3, teamA: 'fut', teamB: 'theone', winnerId: 'fut', scoreA: 2, scoreB: 0, maps: 'FUT 3–0', date: 'Nov 29' },
  { id: 's2-r4-1', round: 4, pool: '2-1', bo: 3, teamA: 'theone', teamB: 'mongolz', winnerId: 'theone', scoreA: 2, scoreB: 1, maps: '2–1', date: 'Nov 30' },
  { id: 's2-r4-2', round: 4, pool: '2-1', bo: 3, teamA: 'nip', teamB: 'navi', winnerId: 'nip', scoreA: 2, scoreB: 1, maps: 'Inferno 2–13, Mirage 13–11, Ancient 13–9', date: 'Nov 30' },
  { id: 's2-r4-3', round: 4, pool: '1-2', bo: 3, teamA: '100t', teamB: 'parivision', winnerId: '100t', scoreA: 2, scoreB: 0, maps: '2–0', date: 'Nov 30' },
  { id: 's2-r5-1', round: 5, pool: '2-2', bo: 3, teamA: 'navi', teamB: 'mongolz', winnerId: 'navi', scoreA: 2, scoreB: 1, maps: '2–1 Decider', date: 'Dec 1' },
  { id: 's2-r5-2', round: 5, pool: '2-2', bo: 3, teamA: 'nemiga', teamB: 'mibr', winnerId: 'nemiga', scoreA: 2, scoreB: 0, maps: '2–0 Decider', date: 'Dec 1' },
  { id: 's2-r5-3', round: 5, pool: '2-2', bo: 3, teamA: '100t', teamB: 'flyquest', winnerId: '100t', scoreA: 2, scoreB: 1, maps: '2–1 Decider', date: 'Dec 1' },
];

/**
 * STAGE 1 (Nov 24 – Nov 27, 2026 — Completed)
 */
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

export const STAGE_1_OFFICIAL_MATCHES = [
  { id: 's1-r1-1', round: 1, pool: '0-0', bo: 1, teamA: 'nip', teamB: 'm80', winnerId: 'nip', scoreA: 13, scoreB: 10, maps: 'Mirage 13–10', date: 'Nov 24' },
  { id: 's1-r1-2', round: 1, pool: '0-0', bo: 1, teamA: 'faze', teamB: 'wildcard', winnerId: 'wildcard', scoreA: 9, scoreB: 13, maps: 'Nuke 9–13', date: 'Nov 24' },
  { id: 's1-r1-3', round: 1, pool: '0-0', bo: 1, teamA: 'flyquest', teamB: 'ef', winnerId: 'flyquest', scoreA: 13, scoreB: 7, maps: 'Dust2 13–7', date: 'Nov 24' },
  { id: 's1-r1-4', round: 1, pool: '0-0', bo: 1, teamA: 'imperial', teamB: 'heroic', winnerId: 'imperial', scoreA: 13, scoreB: 6, maps: 'Mirage 13–6', date: 'Nov 24' },
  { id: 's1-r2-1', round: 2, pool: '1-0', bo: 1, teamA: 'nip', teamB: 'lynn', winnerId: 'nip', scoreA: 13, scoreB: 10, maps: '13–10', date: 'Nov 25' },
  { id: 's1-r2-2', round: 2, pool: '1-0', bo: 1, teamA: 'flyquest', teamB: 'parivision', winnerId: 'flyquest', scoreA: 13, scoreB: 9, maps: '13–9', date: 'Nov 25' },
  { id: 's1-r2-3', round: 2, pool: '0-1', bo: 1, teamA: 'heroic', teamB: 'chinggis', winnerId: 'heroic', scoreA: 13, scoreB: 3, maps: '13–3', date: 'Nov 25' },
  { id: 's1-r2-4', round: 2, pool: '0-1', bo: 1, teamA: 'm80', teamB: '9z', winnerId: 'm80', scoreA: 13, scoreB: 8, maps: '13–8', date: 'Nov 25' },
  { id: 's1-r2-5', round: 2, pool: '0-1', bo: 1, teamA: 'faze', teamB: 'gosh', winnerId: 'faze', scoreA: 13, scoreB: 3, maps: '13–3', date: 'Nov 25' },
  { id: 's1-r2-6', round: 2, pool: '0-1', bo: 1, teamA: 'liquid', teamB: 'wildcard', winnerId: 'liquid', scoreA: 13, scoreB: 8, maps: '13–8', date: 'Nov 25' },
  { id: 's1-r4-1', round: 4, pool: '2-1', bo: 3, teamA: 'ef', teamB: 'm80', winnerId: 'ef', scoreA: 2, scoreB: 1, maps: '2–1', date: 'Nov 26' },
  { id: 's1-r4-2', round: 4, pool: '2-1', bo: 3, teamA: 'parivision', teamB: 'lynn', winnerId: 'parivision', scoreA: 2, scoreB: 0, maps: '2–0', date: 'Nov 26' },
  { id: 's1-r4-3', round: 4, pool: '2-1', bo: 3, teamA: 'liquid', teamB: 'imperial', winnerId: 'liquid', scoreA: 2, scoreB: 1, maps: '2–1', date: 'Nov 26' },
  { id: 's1-r4-4', round: 4, pool: '1-2', bo: 3, teamA: 'heroic', teamB: 'faze', winnerId: 'heroic', scoreA: 2, scoreB: 1, maps: '2–1 (FaZe out)', date: 'Nov 26' },
  { id: 's1-r5-1', round: 5, pool: '2-2', bo: 3, teamA: 'lynn', teamB: 'heroic', winnerId: 'lynn', scoreA: 2, scoreB: 0, maps: '2–0 Decider', date: 'Nov 27' },
  { id: 's1-r5-2', round: 5, pool: '2-2', bo: 3, teamA: 'imperial', teamB: 'wildcard', winnerId: 'imperial', scoreA: 2, scoreB: 1, maps: '2–1 Decider', date: 'Nov 27' },
  { id: 's1-r5-3', round: 5, pool: '2-2', bo: 3, teamA: '100t', teamB: 'm80', winnerId: '100t', scoreA: 2, scoreB: 1, maps: '2–1 Decider', date: 'Nov 27' },
];
