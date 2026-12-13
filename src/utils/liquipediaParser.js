/**
 * Pure JavaScript Liquipedia MediaWiki Wikitext Parser for PGL Major Singapore 2026
 * Zero dependencies — runs cleanly in Cloudflare Pages Functions, Node.js CLI, and Browser.
 */

export const LIQUIPEDIA_TEAM_ALIASES = {
  '100t': '100t',
  '100 thieves': '100t',
  '1w': 'theone',
  '1win': 'theone',
  '1win team': 'theone',
  'the one': 'theone',
  '9z': '9z',
  '9z team': '9z',
  astralis: 'astralis',
  aurora: 'aurora',
  'aurora gaming': 'aurora',
  'bb team': 'betboom',
  betboom: 'betboom',
  'betboom team': 'betboom',
  chinggis: 'chinggis',
  'chinggis warriors': 'chinggis',
  dendele: 'dendele',
  ef: 'ef',
  'eternal fire': 'ef',
  falcons: 'falcons',
  'team falcons': 'falcons',
  faze: 'faze',
  'faze clan': 'faze',
  fq: 'flyquest',
  flyquest: 'flyquest',
  furia: 'furia',
  'furia esports': 'furia',
  fut: 'fut',
  'fut esports': 'fut',
  g2: 'g2',
  'g2 esports': 'g2',
  gosh: 'gosh',
  'gosh 2026': 'gosh',
  heroic: 'heroic',
  imp: 'imperial',
  imperial: 'imperial',
  'imperial esports': 'imperial',
  legacy: 'legacy',
  lvg: 'lynn',
  'lynn vision': 'lynn',
  m80: 'm80',
  mibr: 'mibr',
  mongolz: 'mongolz',
  'the mongolz': 'mongolz',
  mouz: 'mouz',
  navi: 'navi',
  'natus vincere': 'navi',
  nemiga: 'nemiga',
  'nemiga gaming': 'nemiga',
  nip: 'nip',
  'ninjas in pyjamas': 'nip',
  pvision: 'parivision',
  parivision: 'parivision',
  spirit: 'spirit',
  'team spirit': 'spirit',
  tl: 'liquid',
  liquid: 'liquid',
  'team liquid': 'liquid',
  vit: 'vitality',
  vitality: 'vitality',
  'team vitality': 'vitality',
  wildcard: 'wildcard',
};

export function resolveTeamAlias(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return LIQUIPEDIA_TEAM_ALIASES[cleaned] || null;
}

function cleanWikitext(str) {
  return String(str || '').replace(/<!--[\s\S]*?-->/g, '');
}

/**
 * Extracts balanced `{{...}}` template blocks matching prefix (e.g. `{{Match` or `{{Matchlist`).
 */
export function extractTemplateBlocks(rawText, templatePrefix) {
  const text = cleanWikitext(rawText);
  const blocks = [];
  let cursor = 0;
  const lower = text.toLowerCase();
  const target = `{{${templatePrefix.toLowerCase()}`;

  while (cursor < text.length) {
    const start = lower.indexOf(target, cursor);
    if (start < 0) break;
    const afterTarget = text[start + target.length];
    if (afterTarget && !/[\s|}\n\r]/.test(afterTarget)) {
      cursor = start + target.length;
      continue;
    }

    let depth = 0;
    let i = start;
    while (i < text.length) {
      if (text[i] === '{' && text[i + 1] === '{') {
        depth += 1;
        i += 2;
      } else if (text[i] === '}' && text[i + 1] === '}') {
        depth -= 1;
        i += 2;
        if (depth === 0) break;
      } else {
        i += 1;
      }
    }

    if (depth === 0) {
      blocks.push({ start, end: i, raw: text.slice(start, i) });
      cursor = i;
    } else {
      cursor = start + target.length;
    }
  }
  return blocks;
}

function parseTopLevelParams(templateRaw) {
  const inner = templateRaw.slice(2, -2);
  const params = {};
  let depth = 0;
  let current = '';

  const pushPart = (part) => {
    const eqIdx = part.indexOf('=');
    if (eqIdx > 0) {
      const k = part.slice(0, eqIdx).trim().toLowerCase();
      const v = part.slice(eqIdx + 1).trim();
      params[k] = v;
    }
  };

  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '{' && inner[i + 1] === '{') {
      depth += 1;
      current += '{{';
      i += 1;
    } else if (inner[i] === '}' && inner[i + 1] === '}') {
      depth -= 1;
      current += '}}';
      i += 1;
    } else if (inner[i] === '[' && inner[i + 1] === '[') {
      depth += 1;
      current += '[[';
      i += 1;
    } else if (inner[i] === ']' && inner[i + 1] === ']') {
      depth -= 1;
      current += ']]';
      i += 1;
    } else if (inner[i] === '|' && depth === 0) {
      pushPart(current);
      current = '';
    } else {
      current += inner[i];
    }
  }
  pushPart(current);
  return params;
}

function parseOpponentId(oppValue) {
  const m = String(oppValue || '').match(/\{\{TeamOpponent\|([^|}]+)/i);
  if (!m) return null;
  return resolveTeamAlias(m[1]);
}

function num(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function parseMapBlock(mapRaw) {
  if (!mapRaw || !mapRaw.includes('{{Map')) return null;
  const p = parseTopLevelParams(mapRaw);
  const finished = String(p.finished || '').toLowerCase();
  if (finished === 'skip') return null;

  const mapName = (p.map || '').trim();
  const hasScores = p.t1t !== undefined || p.t1ct !== undefined || p.t2t !== undefined || p.t2ct !== undefined;
  if (!mapName && !hasScores) return null;

  let s1 = num(p.t1t) + num(p.t1ct);
  let s2 = num(p.t2t) + num(p.t2ct);
  for (let ot = 1; ot <= 5; ot++) {
    s1 += num(p[`o${ot}t1t`]) + num(p[`o${ot}t1ct`]);
    s2 += num(p[`o${ot}t2t`]) + num(p[`o${ot}t2ct`]);
  }

  return {
    map: mapName || 'TBD',
    finished: finished === 'true',
    s1,
    s2,
    winner: finished === 'true' && s1 !== s2 ? (s1 > s2 ? 1 : 2) : null,
  };
}

function parseSingleMatch(matchRaw, prefix, index, roundNum = 1, boDefault = 3, poolLabel = '') {
  const p = parseTopLevelParams(matchRaw);
  const teamA = parseOpponentId(p.opponent1);
  const teamB = parseOpponentId(p.opponent2);
  if (!teamA || !teamB) return null;

  const maps = [];
  let maxMapIndex = 0;
  for (let i = 1; i <= 5; i++) {
    const rawMap = p[`map${i}`];
    if (rawMap) {
      maxMapIndex = i;
      const parsed = parseMapBlock(rawMap);
      if (parsed) maps.push(parsed);
    }
  }

  const finishedFlag = String(p.finished || '').toLowerCase() === 'true';
  let scoreA = 0;
  let scoreB = 0;
  let completedMaps = 0;

  for (const m of maps) {
    if (m.finished && m.winner === 1) {
      scoreA += 1;
      completedMaps += 1;
    } else if (m.finished && m.winner === 2) {
      scoreB += 1;
      completedMaps += 1;
    }
  }

  const explicitWinner = p.winner === '1' ? teamA : p.winner === '2' ? teamB : null;
  let winnerId = explicitWinner;
  if (!winnerId && finishedFlag && scoreA !== scoreB) {
    winnerId = scoreA > scoreB ? teamA : teamB;
  }

  const bo = maxMapIndex <= 1 && maps.length <= 1 && p.map2 === undefined ? 1 : boDefault;
  const dateClean = String(p.date || '')
    .replace(/\{\{Abbr\/SGT\}\}/gi, 'SGT')
    .replace(/([A-Za-z]+ \d{1,2}), \d{4}/, (_, md) => md.slice(0, 3) + md.slice(md.indexOf(' ')))
    .trim();

  const mapsSummary = maps.length
    ? maps
        .filter((m) => m.finished || m.s1 > 0 || m.s2 > 0)
        .map((m) => `${m.map} ${m.s1}–${m.s2}`)
        .join(', ')
    : '';

  const hasActiveRounds = maps.some((m) => m.s1 > 0 || m.s2 > 0);
  const isLive = !finishedFlag && !winnerId && (completedMaps > 0 || hasActiveRounds);

  return {
    id: `${prefix}-${index}`,
    round: roundNum,
    pool: poolLabel || (roundNum === 1 ? '0-0' : ''),
    bo,
    teamA,
    teamB,
    winnerId: winnerId || null,
    scoreA: finishedFlag || completedMaps > 0 || hasActiveRounds ? scoreA : null,
    scoreB: finishedFlag || completedMaps > 0 || hasActiveRounds ? scoreB : null,
    maps: mapsSummary || (finishedFlag ? `${scoreA}–${scoreB}` : ''),
    mapsList: maps.map((m) => ({
      map: m.map,
      s1: m.s1,
      s2: m.s2,
      finished: m.finished,
      winner: m.winner,
    })),
    date: dateClean || '',
    status: winnerId ? 'finished' : isLive ? 'live' : 'scheduled',
    hltv: p.hltv ? String(p.hltv).trim() : null,
  };
}

/**
 * Parses a Liquipedia Swiss stage page (`Stage_1`, `Stage_2`, `Stage_3`) into clean CS2Studio match objects.
 */
export function parseLiquipediaSwissStage(wikitext, stageKey = 'stage3') {
  const prefixMap = { stage1: 's1', stage2: 's2', stage3: 's3' };
  const prefix = prefixMap[stageKey] || 'sx';
  const matchlists = extractTemplateBlocks(wikitext, 'Matchlist');
  const matches = [];
  let counter = 1;

  for (const ml of matchlists) {
    const mlParams = parseTopLevelParams(ml.raw);
    const secStr = `${mlParams.matchsection || ''} ${mlParams.title || ''}`;
    const roundM = secStr.match(/Round\s*(\d+)/i);
    const roundNum = roundM ? Number(roundM[1]) : 1;

    let poolLabel = '';
    if (/High/i.test(mlParams.title || '')) {
      poolLabel = roundNum === 2 ? '1-0' : roundNum === 3 ? '2-0' : roundNum === 4 ? '2-1' : '';
    } else if (/Mid/i.test(mlParams.title || '')) {
      poolLabel = '1-1';
    } else if (/Low/i.test(mlParams.title || '')) {
      poolLabel = roundNum === 2 ? '0-1' : roundNum === 3 ? '0-2' : roundNum === 4 ? '1-2' : '';
    } else if (roundNum === 1) {
      poolLabel = '0-0';
    } else if (roundNum === 5) {
      poolLabel = '2-2';
    }

    const innerMatches = extractTemplateBlocks(ml.raw, 'Match');
    for (const m of innerMatches) {
      const parsed = parseSingleMatch(m.raw, `${prefix}-r${roundNum}`, counter++, roundNum, 3, poolLabel);
      if (parsed) matches.push(parsed);
    }
  }

  return matches;
}

/**
 * Parses `PGL/2026/Singapore/Playoffs` bracket wikitext into `{ qf, sf, gf, thirdPlace }`.
 */
export function parseLiquipediaPlayoffs(rawWikitext) {
  const wikitext = cleanWikitext(rawWikitext);
  const bracketBlocks = extractTemplateBlocks(wikitext, 'Bracket');
  if (!bracketBlocks.length) return { qf: [], sf: [], gf: null, thirdPlace: null };

  const params = parseTopLevelParams(bracketBlocks[0].raw);
  const parseSlot = (key, bo) => {
    const raw = params[key];
    if (!raw || !raw.includes('{{Match')) return null;
    return parseSingleMatch(raw, 'po', key.toLowerCase(), key.startsWith('r1') ? 1 : key.startsWith('r2') ? 2 : 3, bo, key.toUpperCase());
  };

  return {
    qf: [parseSlot('r1m1', 3), parseSlot('r1m2', 3), parseSlot('r1m3', 3), parseSlot('r1m4', 3)],
    sf: [parseSlot('r2m1', 3), parseSlot('r2m2', 3)],
    gf: parseSlot('r3m1', 5),
    thirdPlace: parseSlot('rxmtp', 3),
  };
}

function matchProgressRank(m) {
  if (!m) return 0;
  if (m.status === 'finished' || m.winnerId) return 3;
  if (m.status === 'live') return 2;
  return 1;
}

function matchRoundTotal(m) {
  if (!m) return 0;
  const mapRounds = Array.isArray(m.mapsList)
    ? m.mapsList.reduce((acc, mp) => acc + Number(mp?.s1 || 0) + Number(mp?.s2 || 0), 0)
    : 0;
  const seriesScore = Number(m.scoreA || 0) + Number(m.scoreB || 0);
  return seriesScore * 100 + mapRounds;
}

/**
 * Prevents older/incomplete fetches or fallbacks from downgrading finished or further-progressed match state.
 */
export function mergeMatchNonRegressive(prev, next) {
  if (!prev) return next || null;
  if (!next) return prev;
  if (prev.teamA && next.teamA && prev.teamA !== next.teamA) return next;
  if (prev.teamB && next.teamB && prev.teamB !== next.teamB) return next;

  const prevRank = matchProgressRank(prev);
  const nextRank = matchProgressRank(next);
  if (nextRank < prevRank) return prev;
  if (nextRank > prevRank) return next;

  if (prevRank === 3) {
    const prevMaps = Array.isArray(prev.mapsList) ? prev.mapsList.length : 0;
    const nextMaps = Array.isArray(next.mapsList) ? next.mapsList.length : 0;
    if (prevMaps > nextMaps && !next.maps) return prev;
    if (matchRoundTotal(prev) > matchRoundTotal(next)) return prev;
    return next;
  }

  return matchRoundTotal(next) >= matchRoundTotal(prev) ? next : prev;
}

export function mergePlayoffsNonRegressive(prevPo, nextPo) {
  if (!prevPo) return nextPo || { qf: [], sf: [], gf: null, thirdPlace: null };
  if (!nextPo) return prevPo;

  const qf = [0, 1, 2, 3].map((idx) => mergeMatchNonRegressive(prevPo.qf?.[idx], nextPo.qf?.[idx]));
  const sf = [0, 1].map((idx) => mergeMatchNonRegressive(prevPo.sf?.[idx], nextPo.sf?.[idx]));
  const gf = mergeMatchNonRegressive(prevPo.gf, nextPo.gf);
  const thirdPlace = mergeMatchNonRegressive(prevPo.thirdPlace, nextPo.thirdPlace);

  return { qf, sf, gf, thirdPlace };
}

export function mergeStageMatchesNonRegressive(prevList, nextList) {
  if (!Array.isArray(prevList) || prevList.length === 0) return Array.isArray(nextList) ? nextList : [];
  if (!Array.isArray(nextList) || nextList.length === 0) return prevList;
  const prevByPair = new Map(prevList.map((m) => [`${m.round}:${m.teamA}:${m.teamB}`, m]));
  return nextList.map((nm) => mergeMatchNonRegressive(prevByPair.get(`${nm.round}:${nm.teamA}:${nm.teamB}`), nm));
}

export function mergeMajorPayloadsNonRegressive(prevPayload, nextPayload) {
  if (!prevPayload) return nextPayload;
  if (!nextPayload) return prevPayload;

  const prevRevPo = Number(prevPayload.revisions?.playoffs || 0);
  const nextRevPo = Number(nextPayload.revisions?.playoffs || 0);
  const prevTs = Date.parse(prevPayload.syncedAt || 0) || 0;
  const nextTs = Date.parse(nextPayload.syncedAt || 0) || 0;

  return {
    ...prevPayload,
    ...nextPayload,
    syncedAt: nextTs >= prevTs ? nextPayload.syncedAt : prevPayload.syncedAt,
    revisions: {
      stage1: Math.max(Number(prevPayload.revisions?.stage1 || 0), Number(nextPayload.revisions?.stage1 || 0)) || null,
      stage2: Math.max(Number(prevPayload.revisions?.stage2 || 0), Number(nextPayload.revisions?.stage2 || 0)) || null,
      stage3: Math.max(Number(prevPayload.revisions?.stage3 || 0), Number(nextPayload.revisions?.stage3 || 0)) || null,
      playoffs: Math.max(prevRevPo, nextRevPo) || null,
    },
    stage1Matches: mergeStageMatchesNonRegressive(prevPayload.stage1Matches, nextPayload.stage1Matches),
    stage2Matches: mergeStageMatchesNonRegressive(prevPayload.stage2Matches, nextPayload.stage2Matches),
    stage3Matches: mergeStageMatchesNonRegressive(prevPayload.stage3Matches, nextPayload.stage3Matches),
    playoffs: mergePlayoffsNonRegressive(prevPayload.playoffs, nextPayload.playoffs),
  };
}
