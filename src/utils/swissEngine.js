/**
 * Valve CS2 Major Swiss System & Buchholz Pairing Engine
 * Adapted cleanly from claabs/cs-buchholz-simulator (MIT License) & Valve's Major Supplemental Rulebook.
 */

export const SIX_TEAM_MATCHUP_PRIORITY = [
  [[1, 6], [2, 5], [3, 4]],
  [[1, 6], [2, 4], [3, 5]],
  [[1, 5], [2, 6], [3, 4]],
  [[1, 5], [2, 4], [3, 6]],
  [[1, 4], [2, 6], [3, 5]],
  [[1, 4], [2, 5], [3, 6]],
  [[1, 6], [2, 3], [4, 5]],
  [[1, 5], [2, 3], [4, 6]],
  [[1, 3], [2, 6], [4, 5]],
  [[1, 3], [2, 5], [4, 6]],
  [[1, 4], [2, 3], [5, 6]],
  [[1, 3], [2, 4], [5, 6]],
  [[1, 2], [3, 6], [4, 5]],
  [[1, 2], [3, 5], [4, 6]],
  [[1, 2], [3, 4], [5, 6]],
];

/**
 * Computes W-L, map diff, pastOpponents, and live Valve Buchholz difficulty score from resolved matches.
 */
export function computeStageStandings(teams, resolvedMatches, qualWins = 3, elimLosses = 3) {
  const byId = {};
  for (const t of teams) {
    byId[t.id] = {
      id: t.id,
      name: t.name,
      short: t.short,
      seed: t.seed,
      wins: 0,
      losses: 0,
      mapsWon: 0,
      mapsLost: 0,
      buchholz: 0,
      pastOpponents: [],
      status: 'active', // 'qualified' | 'eliminated' | 'active'
    };
  }

  for (const m of resolvedMatches) {
    if (!m.winnerId || m.winnerId !== m.teamA && m.winnerId !== m.teamB) continue;
    const a = byId[m.teamA];
    const b = byId[m.teamB];
    if (!a || !b) continue;
    const loserId = m.winnerId === m.teamA ? m.teamB : m.teamA;
    const winner = byId[m.winnerId];
    const loser = byId[loserId];

    winner.wins += 1;
    loser.losses += 1;
    winner.pastOpponents.push({ teamId: loser.id, won: true });
    loser.pastOpponents.push({ teamId: winner.id, won: false });

    if (typeof m.scoreA === 'number' && typeof m.scoreB === 'number') {
      a.mapsWon += m.scoreA;
      a.mapsLost += m.scoreB;
      b.mapsWon += m.scoreB;
      b.mapsLost += m.scoreA;
    }
  }

  const list = Object.values(byId);
  for (const t of list) {
    t.buchholz = t.pastOpponents.reduce((sum, opp) => {
      const o = byId[opp.teamId];
      return o ? sum + (o.wins - o.losses) : sum;
    }, 0);
    if (t.wins >= qualWins) t.status = 'qualified';
    else if (t.losses >= elimLosses) t.status = 'eliminated';
    else t.status = 'active';
  }

  list.sort((a, b) => {
    const aDone = a.status === 'qualified' ? 1 : a.status === 'eliminated' ? -1 : 0;
    const bDone = b.status === 'qualified' ? 1 : b.status === 'eliminated' ? -1 : 0;
    if (aDone !== bDone) return bDone - aDone;
    const aDiff = a.wins - a.losses;
    const bDiff = b.wins - b.losses;
    if (aDiff !== bDiff) return bDiff - aDiff;
    if (a.buchholz !== b.buchholz) return b.buchholz - a.buchholz;
    return a.seed - b.seed;
  });

  return { standings: list, byId };
}

function hasPlayed(team, otherId) {
  return team.pastOpponents.some((p) => p.teamId === otherId);
}

/**
 * Recursive high-vs-lowest valid pairing for pools of size 2, 4, 8, or 16.
 */
function pairGeneralPool(sortedGroup) {
  if (sortedGroup.length === 0) return [];
  if (sortedGroup.every((t) => t.pastOpponents.length === 0)) {
    const half = sortedGroup.length / 2;
    const out = [];
    for (let i = 0; i < half; i++) {
      out.push({ teamA: sortedGroup[i], teamB: sortedGroup[i + half] });
    }
    return out;
  }

  function backtrack(remaining) {
    if (remaining.length === 0) return [];
    const high = remaining[0];
    // Valve rule: try lowest available seed first that hasn't been faced
    for (let i = remaining.length - 1; i >= 1; i--) {
      const low = remaining[i];
      if (hasPlayed(high, low.id)) continue;
      const next = remaining.filter((_, idx) => idx !== 0 && idx !== i);
      const rest = backtrack(next);
      if (rest !== null) {
        return [{ teamA: high, teamB: low }, ...rest];
      }
    }
    return null;
  }

  return backtrack(sortedGroup) || [];
}

/**
 * Pairs a single W-L pool according to Valve Swiss & Buchholz rules (handles 6-team priority table).
 */
export function pairSwissRecordGroup(groupTeams) {
  const sorted = [...groupTeams].sort((a, b) => {
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
    return a.seed - b.seed;
  });

  if (sorted.length === 6) {
    for (const pattern of SIX_TEAM_MATCHUP_PRIORITY) {
      const pairs = [];
      let valid = true;
      for (const [hiIdx, loIdx] of pattern) {
        const hi = sorted[hiIdx - 1];
        const lo = sorted[loIdx - 1];
        if (!hi || !lo || hasPlayed(hi, lo.id)) {
          valid = false;
          break;
        }
        pairs.push({ teamA: hi, teamB: lo });
      }
      if (valid) return pairs;
    }
  }

  return pairGeneralPool(sorted);
}

/**
 * Computes next round matchups for all active W-L pools in a Swiss stage.
 */
export function generateNextSwissMatches(standings, roundNumber, bestOf = 3) {
  const active = standings.filter((t) => t.status === 'active');
  const groups = new Map();
  for (const t of active) {
    const key = `${t.wins}-${t.losses}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }

  const orderedPools = Array.from(groups.entries()).sort((a, b) => {
    const [aw, al] = a[0].split('-').map(Number);
    const [bw, bl] = b[0].split('-').map(Number);
    return (bw - bl) - (aw - al);
  });

  const matchups = [];
  for (const [pool, poolTeams] of orderedPools) {
    const pairs = pairSwissRecordGroup(poolTeams);
    pairs.forEach((p, idx) => {
      matchups.push({
        id: `r${roundNumber}-${pool}-${idx + 1}-${p.teamA.id}-${p.teamB.id}`,
        round: roundNumber,
        pool,
        bo: bestOf,
        teamA: p.teamA.id,
        teamB: p.teamB.id,
      });
    });
  }
  return matchups;
}

/**
 * Ranks the 8 qualified Stage 3 teams into Valve Champions Stage #1-#8 seeds
 * and constructs Quarterfinals, Semifinals, 3rd-Place Decider & Bo5 Grand Final.
 * Uses official Liquipedia Playoff fixtures/dates/scores when available unless sandbox overrides are active.
 */
export function buildPlayoffsBracket(standings, customWinners = {}, officialPlayoffs = null) {
  const qualified = standings
    .filter((t) => t.status === 'qualified')
    .sort((a, b) => {
      if (a.losses !== b.losses) return a.losses - b.losses; // 3-0 > 3-1 > 3-2
      if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
      return a.seed - b.seed;
    })
    .slice(0, 8)
    .map((t, i) => ({ ...t, playoffSeed: i + 1 }));

  const seedOf = (id) => qualified.find((t) => t.id === id)?.playoffSeed || null;
  const teamObjOf = (id) => qualified.find((t) => t.id === id) || standings.find((t) => t.id === id) || null;
  const s = (idx) => qualified[idx] || null;

  const hasOfficialQf =
    officialPlayoffs?.qf?.length === 4 &&
    officialPlayoffs.qf.every((m) => m && m.teamA && m.teamB);

  const qfDefs = hasOfficialQf
    ? officialPlayoffs.qf.map((om, idx) => ({
        id: `qf${idx + 1}`,
        round: `Quarterfinal ${idx + 1}`,
        bo: om.bo || 3,
        seedA: seedOf(om.teamA),
        seedB: seedOf(om.teamB),
        teamA: teamObjOf(om.teamA) || { id: om.teamA },
        teamB: teamObjOf(om.teamB) || { id: om.teamB },
        date: om.date || '',
        scoreA: om.scoreA,
        scoreB: om.scoreB,
        maps: om.maps || '',
        mapsList: Array.isArray(om.mapsList) ? om.mapsList : [],
        status: om.status || 'scheduled',
        hltv: om.hltv || null,
        officialWinnerId: om.winnerId || null,
      }))
    : [
        { id: 'qf1', round: 'Quarterfinal 1', bo: 3, seedA: 1, seedB: 8, teamA: s(0), teamB: s(7), date: 'Dec 11 - 20:00 SGT', status: 'scheduled', mapsList: [] },
        { id: 'qf2', round: 'Quarterfinal 2', bo: 3, seedA: 4, seedB: 5, teamA: s(3), teamB: s(4), date: 'Dec 11 - 17:00 SGT', status: 'scheduled', mapsList: [] },
        { id: 'qf3', round: 'Quarterfinal 3', bo: 3, seedA: 3, seedB: 6, teamA: s(2), teamB: s(5), date: 'Dec 10 - 17:00 SGT', status: 'scheduled', mapsList: [] },
        { id: 'qf4', round: 'Quarterfinal 4', bo: 3, seedA: 2, seedB: 7, teamA: s(1), teamB: s(6), date: 'Dec 10 - 20:00 SGT', status: 'scheduled', mapsList: [] },
      ];

  const resolveMatchMeta = (m, overrideW) => {
    const isSimulatedOverride = Boolean(overrideW && overrideW !== m.officialWinnerId);
    const w = overrideW ?? m.officialWinnerId ?? null;
    const valid = w && (m.teamA?.id === w || m.teamB?.id === w) ? w : null;
    const winnerTeam = valid === m.teamA?.id ? m.teamA : valid === m.teamB?.id ? m.teamB : null;
    const loserTeam = valid === m.teamA?.id ? m.teamB : valid === m.teamB?.id ? m.teamA : null;
    return {
      ...m,
      winnerId: valid,
      winnerTeam,
      loserTeam,
      status: isSimulatedOverride ? 'simulated' : valid ? 'finished' : m.status || 'scheduled',
      maps: isSimulatedOverride ? '' : m.maps || '',
      mapsList: isSimulatedOverride ? [] : m.mapsList || [],
      scoreA: isSimulatedOverride ? null : m.scoreA ?? null,
      scoreB: isSimulatedOverride ? null : m.scoreB ?? null,
    };
  };

  const qf = qfDefs.map((m) => resolveMatchMeta(m, customWinners[m.id]));

  const sfDefs = [
    {
      id: 'sf1',
      round: 'Semifinal 1',
      bo: 3,
      teamA: qf[0].winnerTeam,
      teamB: qf[1].winnerTeam,
      date: officialPlayoffs?.sf?.[0]?.date || 'Dec 12 - 20:00 SGT',
      scoreA: officialPlayoffs?.sf?.[0]?.scoreA ?? null,
      scoreB: officialPlayoffs?.sf?.[0]?.scoreB ?? null,
      maps: officialPlayoffs?.sf?.[0]?.maps || '',
      mapsList: Array.isArray(officialPlayoffs?.sf?.[0]?.mapsList) ? officialPlayoffs.sf[0].mapsList : [],
      status: officialPlayoffs?.sf?.[0]?.status || 'scheduled',
      hltv: officialPlayoffs?.sf?.[0]?.hltv || null,
      officialWinnerId: officialPlayoffs?.sf?.[0]?.winnerId || null,
    },
    {
      id: 'sf2',
      round: 'Semifinal 2',
      bo: 3,
      teamA: qf[2].winnerTeam,
      teamB: qf[3].winnerTeam,
      date: officialPlayoffs?.sf?.[1]?.date || 'Dec 12 - 17:00 SGT',
      scoreA: officialPlayoffs?.sf?.[1]?.scoreA ?? null,
      scoreB: officialPlayoffs?.sf?.[1]?.scoreB ?? null,
      maps: officialPlayoffs?.sf?.[1]?.maps || '',
      mapsList: Array.isArray(officialPlayoffs?.sf?.[1]?.mapsList) ? officialPlayoffs.sf[1].mapsList : [],
      status: officialPlayoffs?.sf?.[1]?.status || 'scheduled',
      hltv: officialPlayoffs?.sf?.[1]?.hltv || null,
      officialWinnerId: officialPlayoffs?.sf?.[1]?.winnerId || null,
    },
  ];

  const sf = sfDefs.map((m) => resolveMatchMeta(m, customWinners[m.id]));

  const gfDef = {
    id: 'gf',
    round: 'Grand Final (Bo5)',
    bo: 5,
    teamA: sf[0].winnerTeam,
    teamB: sf[1].winnerTeam,
    date: officialPlayoffs?.gf?.date || 'Dec 13 - 18:00 SGT',
    scoreA: officialPlayoffs?.gf?.scoreA ?? null,
    scoreB: officialPlayoffs?.gf?.scoreB ?? null,
    maps: officialPlayoffs?.gf?.maps || '',
    mapsList: Array.isArray(officialPlayoffs?.gf?.mapsList) ? officialPlayoffs.gf.mapsList : [],
    status: officialPlayoffs?.gf?.status || 'scheduled',
    hltv: officialPlayoffs?.gf?.hltv || null,
    officialWinnerId: officialPlayoffs?.gf?.winnerId || null,
  };
  const gf = resolveMatchMeta(gfDef, customWinners.gf);

  const thirdDef = {
    id: 'thirdPlace',
    round: '3rd Place Decider',
    bo: 3,
    teamA: sf[0].loserTeam,
    teamB: sf[1].loserTeam,
    date: officialPlayoffs?.thirdPlace?.date || 'Dec 13 - 14:30 SGT',
    scoreA: officialPlayoffs?.thirdPlace?.scoreA ?? null,
    scoreB: officialPlayoffs?.thirdPlace?.scoreB ?? null,
    maps: officialPlayoffs?.thirdPlace?.maps || '',
    mapsList: Array.isArray(officialPlayoffs?.thirdPlace?.mapsList) ? officialPlayoffs.thirdPlace.mapsList : [],
    status: officialPlayoffs?.thirdPlace?.status || 'scheduled',
    hltv: officialPlayoffs?.thirdPlace?.hltv || null,
    officialWinnerId: officialPlayoffs?.thirdPlace?.winnerId || null,
  };
  const thirdPlace = resolveMatchMeta(thirdDef, customWinners.thirdPlace);

  return { seededTeams: qualified, qf, sf, gf, thirdPlace };
}

export function getPlayoffsArchiveSummary(bracket) {
  if (!bracket) return { isCompleted: false, isLive: false, championTeam: null, runnerUpTeam: null, thirdPlaceTeam: null };
  const gf = bracket.gf;
  const championTeam = gf?.winnerTeam || null;
  const runnerUpTeam = championTeam ? (gf.teamA?.id === championTeam.id ? gf.teamB : gf.teamA) : null;
  const thirdPlaceTeam = bracket.thirdPlace?.winnerTeam || null;
  const allMatches = [...(bracket.qf || []), ...(bracket.sf || []), bracket.thirdPlace, gf].filter(Boolean);
  const isLive = !championTeam && allMatches.some((m) => m.status === 'live');
  return {
    isCompleted: Boolean(championTeam && gf?.status === 'finished'),
    isLive,
    championTeam,
    runnerUpTeam,
    thirdPlaceTeam,
  };
}

/**
 * Evaluates User's Playoff Pick'Em predictions against the official Playoffs bracket:
 * CS2 Major format awards points for 2+ Quarterfinal winners, 1+ Semifinal winner, and the Grand Final Champion.
 */
export function evaluatePlayoffsPickem(picks, officialBracket) {
  const qfPicks = ['qf1', 'qf2', 'qf3', 'qf4'].map((id) => {
    const pickedId = picks?.qf?.[id] || null;
    const match = officialBracket?.qf?.find((m) => m.id === id);
    let state = pickedId ? 'pending' : 'empty';
    if (pickedId && match?.winnerId) {
      state = match.winnerId === pickedId ? 'hit' : 'miss';
    }
    return { id, pickedId, match, state };
  });

  const sfPicks = ['sf1', 'sf2'].map((id) => {
    const pickedId = picks?.sf?.[id] || null;
    const match = officialBracket?.sf?.find((m) => m.id === id);
    let state = pickedId ? 'pending' : 'empty';
    if (pickedId && match?.winnerId) {
      state = match.winnerId === pickedId ? 'hit' : 'miss';
    } else if (pickedId && officialBracket?.qf) {
      // Check if picked finalist was already eliminated in QF
      const qfPair = id === 'sf1' ? [officialBracket.qf[0], officialBracket.qf[1]] : [officialBracket.qf[2], officialBracket.qf[3]];
      const elim = qfPair.some((qm) => qm?.winnerId && (qm.teamA?.id === pickedId || qm.teamB?.id === pickedId) && qm.winnerId !== pickedId);
      if (elim) state = 'miss';
    }
    return { id, pickedId, match, state };
  });

  const gfPickedId = picks?.gf || null;
  let gfState = gfPickedId ? 'pending' : 'empty';
  if (gfPickedId && officialBracket?.gf?.winnerId) {
    gfState = officialBracket.gf.winnerId === gfPickedId ? 'hit' : 'miss';
  } else if (gfPickedId && officialBracket) {
    const anyElim = [...(officialBracket.qf || []), ...(officialBracket.sf || [])].some(
      (m) => m?.winnerId && (m.teamA?.id === gfPickedId || m.teamB?.id === gfPickedId) && m.winnerId !== gfPickedId,
    );
    if (anyElim) gfState = 'miss';
  }

  const qfHits = qfPicks.filter((p) => p.state === 'hit').length;
  const sfHits = sfPicks.filter((p) => p.state === 'hit').length;
  const gfHits = gfState === 'hit' ? 1 : 0;

  const qfPoint = qfHits >= 2;
  const sfPoint = sfHits >= 1;
  const gfPoint = gfHits >= 1;
  const pointsEarned = (qfPoint ? 1 : 0) + (sfPoint ? 1 : 0) + (gfPoint ? 1 : 0);

  const filledCount =
    qfPicks.filter((p) => p.pickedId).length +
    sfPicks.filter((p) => p.pickedId).length +
    (gfPickedId ? 1 : 0);

  return {
    qfPicks,
    sfPicks,
    gfPick: { id: 'gf', pickedId: gfPickedId, match: officialBracket?.gf, state: gfState },
    qfHits,
    sfHits,
    gfHits,
    qfPoint,
    sfPoint,
    gfPoint,
    pointsEarned,
    filledCount,
    totalRequired: 7,
  };
}

/**
 * Evaluates User's Pick'Em against resolved/simulated standings of a Swiss stage.
 * Valve Pick'Em Rules: 2x 3-0 picks, 6x Advance (3-1 or 3-2) picks, 2x 0-3 picks -> 5 points needed per stage.
 */
export function evaluateSwissPickem(picks, standings) {
  const byId = Object.fromEntries(standings.map((t) => [t.id, t]));
  const mapList = (arr, category) =>
    (arr || []).map((id) => {
      const team = byId[id];
      if (!team) return { id, state: 'pending' };
      if (category === 'threeZero') {
        if (team.wins === 3 && team.losses === 0) return { id, state: 'hit', team };
        if (team.losses > 0) return { id, state: 'miss', team };
        return { id, state: 'alive', team };
      }
      if (category === 'zeroThree') {
        if (team.losses === 3 && team.wins === 0) return { id, state: 'hit', team };
        if (team.wins > 0) return { id, state: 'miss', team };
        return { id, state: 'alive', team };
      }
      // Advance (in CS2 Major Pick'Em, 3-0 teams in the 6 advance slots do NOT score for Advance — only 3-1 or 3-2!)
      if (team.wins === 3 && team.losses >= 1) return { id, state: 'hit', team };
      if ((team.wins === 3 && team.losses === 0) || team.losses >= 3) return { id, state: 'miss', team };
      return { id, state: 'alive', team };
    });

  const threeZero = mapList(picks?.threeZero, 'threeZero');
  const advance = mapList(picks?.advance, 'advance');
  const zeroThree = mapList(picks?.zeroThree, 'zeroThree');
  const all = [...threeZero, ...advance, ...zeroThree];
  const hits = all.filter((x) => x.state === 'hit').length;
  const alive = all.filter((x) => x.state === 'alive').length;
  const missed = all.filter((x) => x.state === 'miss').length;
  const totalPicked = all.length;

  return {
    threeZero,
    advance,
    zeroThree,
    hits,
    alive,
    missed,
    totalPicked,
    pointEarned: hits >= 5,
    maxPossibleHits: hits + alive,
  };
}

/**
 * Evaluates all 11 CS2 Major Viewer Pass Coin Challenges (3-stage Major format: Singapore/Austin/Budapest):
 * 5 pre-stage lock/activation tasks + 6 live match result challenges.
 * Tiers: Bronze (1-3), Silver (4-7), Gold (8-10), Diamond (11).
 */
export function evaluateViewerPassCoin(coinTasks = {}, s1Eval, s2Eval, s3Eval, poEval, officialBracket = null, isS3Done = true) {
  const resolvePreTask = (explicitVal, autoCondition) =>
    typeof explicitVal === 'boolean' ? explicitVal : Boolean(autoCondition);

  const passActivated = resolvePreTask(coinTasks?.passActivated, true);
  const s1Placed = resolvePreTask(coinTasks?.s1Placed, (s1Eval?.totalPicked || 0) >= 10);
  const s2Placed = resolvePreTask(coinTasks?.s2Placed, (s2Eval?.totalPicked || 0) >= 10);
  const s3Placed = resolvePreTask(coinTasks?.s3Placed, (s3Eval?.totalPicked || 0) >= 10);
  const poPlaced = resolvePreTask(coinTasks?.poPlaced, (poEval?.filledCount || 0) >= 7);

  const qfUndecided = officialBracket?.qf ? officialBracket.qf.filter((m) => !m.winnerId).length : 4;
  const sfUndecided = officialBracket?.sf ? officialBracket.sf.filter((m) => !m.winnerId).length : 2;
  const gfDecided = Boolean(officialBracket?.gf?.winnerId);

  const challenges = [
    { id: 'passActivated', group: 'pre', done: passActivated, achievable: true, lockedMiss: false },
    { id: 's1Placed', group: 'pre', done: s1Placed, achievable: s1Placed, lockedMiss: !s1Placed },
    { id: 's2Placed', group: 'pre', done: s2Placed, achievable: s2Placed, lockedMiss: !s2Placed },
    { id: 's3Placed', group: 'pre', done: s3Placed, achievable: s3Placed, lockedMiss: !s3Placed },
    { id: 'poPlaced', group: 'pre', done: poPlaced, achievable: poPlaced || !officialBracket?.qf?.some((m) => m.winnerId), lockedMiss: !poPlaced && Boolean(officialBracket?.qf?.some((m) => m.winnerId)) },
    { id: 's1Correct', group: 'match', done: Boolean(s1Eval?.pointEarned), achievable: Boolean(s1Eval?.pointEarned), lockedMiss: !s1Eval?.pointEarned, score: `${s1Eval?.hits || 0}/10` },
    { id: 's2Correct', group: 'match', done: Boolean(s2Eval?.pointEarned), achievable: Boolean(s2Eval?.pointEarned), lockedMiss: !s2Eval?.pointEarned, score: `${s2Eval?.hits || 0}/10` },
    {
      id: 's3Correct',
      group: 'match',
      done: Boolean(s3Eval?.pointEarned),
      achievable: Boolean(s3Eval?.pointEarned) || (!isS3Done && (s3Eval?.maxPossibleHits || 0) >= 5),
      lockedMiss: Boolean(isS3Done) && !s3Eval?.pointEarned,
      score: `${s3Eval?.hits || 0}/10`,
    },
    {
      id: 'qfCorrect',
      group: 'match',
      done: Boolean(poEval?.qfPoint),
      achievable: Boolean(poEval?.qfPoint) || ((poEval?.qfHits || 0) + qfUndecided >= 2),
      lockedMiss: qfUndecided === 0 && !poEval?.qfPoint,
      score: `${poEval?.qfHits || 0}/4`,
    },
    {
      id: 'sfCorrect',
      group: 'match',
      done: Boolean(poEval?.sfPoint),
      achievable: Boolean(poEval?.sfPoint) || ((poEval?.sfHits || 0) + sfUndecided >= 1),
      lockedMiss: sfUndecided === 0 && !poEval?.sfPoint,
      score: `${poEval?.sfHits || 0}/2`,
    },
    {
      id: 'gfCorrect',
      group: 'match',
      done: Boolean(poEval?.gfPoint),
      achievable: Boolean(poEval?.gfPoint) || !gfDecided,
      lockedMiss: gfDecided && !poEval?.gfPoint,
      score: `${poEval?.gfHits || 0}/1`,
    },
  ];

  const completed = passActivated ? challenges.filter((c) => c.done).length : 0;
  const maxPossible = passActivated
    ? challenges.filter((c) => c.done || c.achievable).length
    : 0;

  const tierKey =
    completed >= 11 ? 'diamond' : completed >= 8 ? 'gold' : completed >= 4 ? 'silver' : completed >= 1 ? 'bronze' : 'none';
  const maxTierKey =
    maxPossible >= 11 ? 'diamond' : maxPossible >= 8 ? 'gold' : maxPossible >= 4 ? 'silver' : maxPossible >= 1 ? 'bronze' : 'none';

  let nextTier = null;
  if (completed < 1) nextTier = { key: 'bronze', target: 1, remaining: 1 };
  else if (completed < 4) nextTier = { key: 'silver', target: 4, remaining: 4 - completed };
  else if (completed < 8) nextTier = { key: 'gold', target: 8, remaining: 8 - completed };
  else if (completed < 11) nextTier = { key: 'diamond', target: 11, remaining: 11 - completed };

  const upgradesEarned = completed >= 11 ? 3 : completed >= 8 ? 2 : completed >= 4 ? 1 : 0;

  return {
    completed,
    total: 11,
    maxPossible,
    tierKey,
    maxTierKey,
    nextTier,
    upgradesEarned,
    resolvedTasks: { passActivated, s1Placed, s2Placed, s3Placed, poPlaced },
    challenges,
  };
}

/**
 * Fast Monte Carlo odds estimator for any remaining matches in the active Swiss stage.
 */
export function runStageMonteCarlo(teams, fixedMatches, iterations = 1000) {
  const counts = {};
  for (const t of teams) {
    counts[t.id] = { qualify: 0, threeZero: 0, zeroThree: 0 };
  }

  const strength = (seed) => 1 / Math.pow(Math.max(1, seed) + 2, 0.42);

  for (let iter = 0; iter < iterations; iter++) {
    let matches = [...fixedMatches];
    let guard = 0;
    while (guard < 6) {
      guard++;
      const { standings } = computeStageStandings(teams, matches);
      const active = standings.filter((t) => t.status === 'active');
      if (active.length === 0) {
        for (const s of standings) {
          if (s.wins === 3) counts[s.id].qualify += 1;
          if (s.wins === 3 && s.losses === 0) counts[s.id].threeZero += 1;
          if (s.losses === 3 && s.wins === 0) counts[s.id].zeroThree += 1;
        }
        break;
      }
      const maxRound = matches.reduce((mx, m) => Math.max(mx, m.round || 0), 0);
      const nextRound = generateNextSwissMatches(standings, maxRound + 1, 3);
      if (nextRound.length === 0) break;
      for (const nm of nextRound) {
        const sA = strength(standings.find((t) => t.id === nm.teamA)?.seed ?? 8);
        const sB = strength(standings.find((t) => t.id === nm.teamB)?.seed ?? 8);
        const pA = sA / (sA + sB);
        matches.push({
          ...nm,
          winnerId: Math.random() < pA ? nm.teamA : nm.teamB,
        });
      }
    }
  }

  const out = {};
  for (const t of teams) {
    out[t.id] = {
      qualifyPct: Math.round((counts[t.id].qualify / iterations) * 1000) / 10,
      threeZeroPct: Math.round((counts[t.id].threeZero / iterations) * 1000) / 10,
      zeroThreePct: Math.round((counts[t.id].zeroThree / iterations) * 1000) / 10,
    };
  }
  return out;
}
