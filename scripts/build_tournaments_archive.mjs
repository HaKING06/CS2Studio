import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'tournaments');
const WIKI_CACHE = 'C:/Users/halit/.gemini/antigravity/brain/48ef1436-455e-4deb-a20a-4449a5f99302/scratch/wiki_cache';
const SINGAPORE_JSON = path.join(ROOT, 'public', 'data', 'singapore2026.json');
const VERIFIED_AT = '2026-12-13';

fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Text normalization & canonical team registry
// ---------------------------------------------------------------------------
function cleanWikiText(raw) {
  let s = String(raw || '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  s = s.replace(/<ref[^>]*\/>/gi, '');
  s = s.replace(/\{\{0\}\}/g, '');
  s = s.replace(/\{\{FN\|[^{}]*\}\}/gi, '');
  s = s.replace(/\{\{efn\|[^{}]*\}\}/gi, '');
  s = s.replace(/\{\{small\|[^{}]*\}\}/gi, '');
  s = s.replace(/\{\{abbr\|([^|{}]+)\|[^{}]*\}\}/gi, '$1');
  s = s.replace(/\{\{nowrap\|([^{}]*)\}\}/gi, '$1');
  s = s.replace(/\{\{Proper name\|([^{}]*)\}\}/gi, '$1');
  s = s.replace(/\{\{[A-Z]{2,3}\|#\}\}/g, '');
  s = s.replace(/\{\{(?:flagicon|flag|Флаг[^|{}]*)(?:\|[^{}]*)?\}\}/gi, '');
  s = s.replace(/\{\{(?:yes N|yes|winDL)\|(?:res=[WL]\|)?([^{}]*)\}\}/gi, '$1');
  s = s.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, '$1');
  s = s.replace(/'''?/g, '');
  s = s.replace(/<small>[\s\S]*?<\/small>/gi, '');
  s = s.replace(/<br\s*\/?>/gi, ' ');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/gi, ' ');
  s = s.replace(/\(\d+\)\s*$/, '');
  return s.replace(/\s+/g, ' ').trim();
}

function splitTemplateParams(body) {
  const parts = [];
  let cur = '';
  let sq = 0;
  let cr = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    const next = body[i + 1];
    if (ch === '[' && next === '[') { sq++; cur += '[['; i++; continue; }
    if (ch === ']' && next === ']') { sq = Math.max(0, sq - 1); cur += ']]'; i++; continue; }
    if (ch === '{' && next === '{') { cr++; cur += '{{'; i++; continue; }
    if (ch === '}' && next === '}') { cr = Math.max(0, cr - 1); cur += '}}'; i++; continue; }
    if (ch === '|' && sq === 0 && cr === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts;
}

function parseNamedTemplate(block) {
  const inner = block.replace(/^\{\{/, '').replace(/\}\}$/, '');
  const parts = splitTemplateParams(inner);
  const map = {};
  for (let i = 1; i < parts.length; i++) {
    const eq = parts[i].indexOf('=');
    if (eq === -1) continue;
    const k = parts[i].slice(0, eq).trim().toLowerCase();
    const v = parts[i].slice(eq + 1).trim();
    map[k] = v;
  }
  return map;
}

function extractBalancedTemplates(text, templateNameRegex) {
  const results = [];
  const rx = new RegExp(`\\{\\{\\s*${templateNameRegex.source}`, 'gi');
  let m;
  while ((m = rx.exec(text)) !== null) {
    let depth = 0;
    let end = m.index;
    for (let i = m.index; i < text.length - 1; i++) {
      if (text[i] === '{' && text[i + 1] === '{') { depth++; i++; }
      else if (text[i] === '}' && text[i + 1] === '}') {
        depth--;
        i++;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end > m.index) {
      results.push({ index: m.index, raw: text.slice(m.index, end) });
      rx.lastIndex = end;
    }
  }
  return results;
}

const TEAM_CANON = new Map([
  ['furia', 'FURIA'],
  ['furia esports', 'FURIA'],
  ['natus vincere', 'Natus Vincere'],
  ['navi', 'Natus Vincere'],
  ["na'vi", 'Natus Vincere'],
  ['team vitality', 'Team Vitality'],
  ['vitality', 'Team Vitality'],
  ['team spirit', 'Team Spirit'],
  ['spirit', 'Team Spirit'],
  ['team falcons', 'Team Falcons'],
  ['falcons', 'Team Falcons'],
  ['falcons esports', 'Team Falcons'],
  ['faze clan', 'FaZe Clan'],
  ['faze', 'FaZe Clan'],
  ['g2 esports', 'G2 Esports'],
  ['g2', 'G2 Esports'],
  ['mouz', 'MOUZ'],
  ['mousesports', 'MOUZ'],
  ['the mongolz', 'The MongolZ'],
  ['themongolz', 'The MongolZ'],
  ['mongolz', 'The MongolZ'],
  ['the one', 'THE ONE'],
  ['1win', 'THE ONE'],
  ['1win (the one)', 'THE ONE'],
  ['aurora', 'Aurora Gaming'],
  ['aurora gaming', 'Aurora Gaming'],
  ['betboom', 'BetBoom Team'],
  ['betboom team', 'BetBoom Team'],
  ['eternal fire', 'Eternal Fire'],
  ['heroic', 'HEROIC'],
  ['team liquid', 'Team Liquid'],
  ['liquid', 'Team Liquid'],
  ['complexity', 'Complexity Gaming'],
  ['complexity gaming', 'Complexity Gaming'],
  ['imperial', 'Imperial Esports'],
  ['imperial esports', 'Imperial Esports'],
  ['pain', 'paiN Gaming'],
  ['pain gaming', 'paiN Gaming'],
  ['ninjas in pyjamas', 'Ninjas in Pyjamas'],
  ['nip', 'Ninjas in Pyjamas'],
  ['virtus.pro', 'Virtus.pro'],
  ['outsiders', 'Outsiders'],
  ['cloud 9', 'Cloud9'],
  ['cloud9', 'Cloud9'],
  ['gamerlegion', 'GamerLegion'],
  ['team gamerlegion', 'GamerLegion'],
  ['big clan', 'BIG'],
  ['big', 'BIG'],
  ['berlin international gaming', 'BIG'],
  ['og esports', 'OG'],
  ['og', 'OG'],
  ['nemiga', 'Nemiga Gaming'],
  ['nemiga gaming', 'Nemiga Gaming'],
  ['lynn vision', 'Lynn Vision Gaming'],
  ['lynn vision gaming', 'Lynn Vision Gaming'],
  ['flyquest', 'FlyQuest'],
  ['nrg', 'NRG'],
  ['nrg esports', 'NRG'],
  ['nrg sports', 'NRG'],
  ['sharks', 'Sharks Esports'],
  ['sharks esports', 'Sharks Esports'],
  ['sinners', 'SINNERS Esports'],
  ['sinners esports', 'SINNERS Esports'],
  ['gaimin gladiators', 'Gaimin Gladiators'],
  ['thunder downunder', 'THUNDER dOWNUNDER'],
  ['mibr', 'MIBR'],
  ['made in brazil', 'MIBR'],
  ['fnatic', 'Fnatic'],
  ['astralis', 'Astralis'],
  ['ence', 'ENCE'],
  ['ence esports', 'ENCE'],
  ['enc', 'ENCE'],
  ['apeks', 'Apeks'],
  ['saw', 'SAW'],
  ['ecstatic', 'ECSTATIC'],
  ['amkal', 'AMKAL ESPORTS'],
  ['amkal esports', 'AMKAL ESPORTS'],
  ['koi', 'KOI'],
  ['movistar koi', 'KOI'],
  ['legacy', 'Legacy'],
  ['b8', 'B8'],
  ['tyloo', 'TYLOO'],
  ['m80', 'M80'],
  ['wildcard', 'Wildcard'],
  ['wildcard gaming', 'Wildcard'],
  ['metizport', 'Metizport'],
  ['fluxo', 'Fluxo'],
  ['chinggis warriors', 'Chinggis Warriors'],
  ['passion ua', 'Passion UA'],
  ['rare atom', 'Rare Atom'],
  ['3dmax', '3DMAX'],
  ['9z', '9z Team'],
  ['9z team', '9z Team'],
  ['fut', 'FUT Esports'],
  ['fut esports', 'FUT Esports'],
  ['100t', '100 Thieves'],
  ['100 thieves', '100 Thieves'],
  ['parivision', 'PARIVISION'],
  ['red canids', 'RED Canids'],
  ['bestia', 'BESTIA'],
  ['the huns', 'The Huns Esports'],
  ['the huns esports', 'The Huns Esports'],
  ['gentle mates', 'Gentle Mates'],
  ['monte', 'Monte'],
  ['into the breach', 'Into the Breach'],
  ['bad news eagles', 'Bad News Eagles'],
  ['grayhound', 'Grayhound Gaming'],
  ['grayhound gaming', 'Grayhound Gaming'],
  ['forze', 'forZe'],
  ['forze esports', 'forZe'],
  ['00nation', '00 Nation'],
  ['00 nation', '00 Nation'],
  ['ihc', 'IHC Esports'],
  ['ihc esports', 'IHC Esports'],
  ['sprout', 'Sprout'],
  ['sprout esports', 'Sprout'],
  ['evil geniuses', 'Evil Geniuses'],
  ['copenhagen flames', 'Copenhagen Flames'],
  ['renegades', 'Renegades'],
  ['movistar riders', 'Movistar Riders'],
  ['entropiq', 'Entropiq'],
  ['godsent', 'GODSENT'],
  ['gambit', 'Gambit Esports'],
  ['gambit esports', 'Gambit Esports'],
  ['gambit gaming', 'Gambit Gaming'],
  ['gosh', 'GOSH'],
  ['dendele', 'DENDELE'],
  ['sk gaming', 'SK Gaming'],
  ['luminosity gaming', 'Luminosity Gaming'],
  ['luminosity', 'Luminosity Gaming'],
  ['team envyus', 'Team EnVyUs'],
  ['envyus', 'Team EnVyUs'],
  ['team envy', 'Team EnVyUs'],
  ['team ldlc', 'Team LDLC'],
  ['team ldlc.com', 'Team LDLC'],
  ['ldlc', 'Team LDLC'],
  ['ldlc.com', 'Team LDLC'],
  ['verygames', 'VeryGames'],
  ['lgb esports', 'LGB eSports'],
  ['clan-mystik', 'Clan-Mystik'],
  ['copenhagen wolves', 'Copenhagen Wolves'],
  ['recursive esports', 'Recursive eSports'],
  ['recursive', 'Recursive eSports'],
  ['astana dragons', 'Astana Dragons'],
  ['universal soldiers', 'Universal Soldiers'],
  ['reason gaming', 'Reason Gaming'],
  ['ibuypower', 'iBUYPOWER'],
  ['n!faculty', 'n!faculty'],
  ['xapso', 'Xapso'],
  ['titan', 'Titan'],
  ['hellraisers', 'HellRaisers'],
  ['team dignitas', 'Team Dignitas'],
  ['dignitas', 'Team Dignitas'],
  ['vox eminor', 'Vox Eminor'],
  ['flipsid3 tactics', 'FlipSid3 Tactics'],
  ['flipsid3', 'FlipSid3 Tactics'],
  ['team solomid', 'Team SoloMid'],
  ['tsm', 'Team SoloMid'],
  ['counter logic gaming', 'Counter Logic Gaming'],
  ['counter logic g.', 'Counter Logic Gaming'],
  ['clg', 'Counter Logic Gaming'],
  ['penta sports', 'PENTA Sports'],
  ['penta', 'PENTA Sports'],
  ['keyd stars', 'Keyd Stars'],
  ['bravado gaming', 'Bravado Gaming'],
  ['planetkey dynamics', 'Planetkey Dynamics'],
  ['myxmg', 'myXMG'],
  ['esc gaming', 'ESC Gaming'],
  ['epsilon esports', 'Epsilon eSports'],
  ['london conspiracy', 'London Conspiracy'],
  ['mts gamegod wolf', 'MTS GameGod Wolf'],
  ['team wolf', 'MTS GameGod Wolf'],
  ['dat team', 'dAT Team'],
  ['team ebettle', 'Team eBettle'],
  ['team immunity', 'Team Immunity'],
  ['immunity', 'Team Immunity'],
  ['team kinguin', 'Team Kinguin'],
  ['kinguin', 'Team Kinguin'],
  ['vexed gaming', 'Vexed Gaming'],
  ['splyce', 'Splyce'],
  ['north', 'North'],
  ['optic gaming', 'OpTic Gaming'],
  ['immortals', 'Immortals'],
  ['vega squadron', 'Vega Squadron'],
  ['quantum bellator fire', 'Quantum Bellator Fire'],
  ['space soldiers', 'Space Soldiers'],
  ['avangar', 'AVANGAR'],
  ['misfits', 'Misfits Gaming'],
  ['misfits gaming', 'Misfits Gaming'],
  ['flash gaming', 'Flash Gaming'],
  ['winstrike team', 'Winstrike Team'],
  ['winstrike', 'Winstrike Team'],
  ['rogue', 'Rogue'],
  ['cr4zy', 'CR4ZY'],
  ['dreameaters', 'DreamEaters'],
  ['syman gaming', 'Syman Gaming'],
  ['intz esports', 'INTZ eSports'],
  ['intz', 'INTZ eSports'],
  ['vici gaming', 'ViCi Gaming'],
  ['espada', 'ESPADA'],
  ['gen.g', 'Gen.G'],
  ['gen.g esports', 'Gen.G'],
  ['boom esports', 'BOOM Esports'],
]);

function normTeam(raw, opts = {}) {
  let c = cleanWikiText(raw);
  if (!c) return '';
  c = c.replace(/\s*\[\d+\]\s*$/g, '').replace(/\s*\(\d+\)\s*$/g, '').trim();
  const lower = c.toLowerCase();
  if (opts.preserveMousesports && (lower === 'mousesports' || lower === 'mouz')) return 'mousesports';
  if (opts.preserveGambitGaming && (lower === 'gambit gaming' || lower === 'gambit esports' || lower === 'gambit')) return 'Gambit Gaming';
  return TEAM_CANON.get(lower) || c;
}

function slugifyTeam(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function normMapName(raw) {
  const c = cleanWikiText(raw).replace(/^de_/i, '');
  if (/^dust\s*2$|^dust\s*ii$/i.test(c)) return 'Dust II';
  if (/^cbble$|^cobblestone$/i.test(c)) return 'Cobblestone';
  return c;
}

function getSection(wikitext, startRx, nextRxs = []) {
  const s = wikitext.search(startRx);
  if (s === -1) return '';
  let end = wikitext.length;
  for (const nrx of nextRxs) {
    const idx = wikitext.slice(s + 10).search(nrx);
    if (idx !== -1 && s + 10 + idx < end) end = s + 10 + idx;
  }
  return wikitext.slice(s, end);
}

// ---------------------------------------------------------------------------
// Universal Parsers (Playoffs, {{Esports match}}, EN Swiss, DE Swiss, EN Cross-Table, RU Cross-Table, GSL)
// ---------------------------------------------------------------------------
function parsePlayoffsBracket(section, stageId, opts = {}) {
  const matches = [];
  const roundLabels = { 1: 'Quarterfinals', 2: 'Semifinals', 3: 'Grand Final' };

  const round8 = extractBalancedTemplates(section, /Round8/i)[0];
  if (round8) {
    const parts = splitTemplateParams(round8.raw.replace(/^\{\{/, '').replace(/\}\}$/, '')).slice(1).map((x) => x.trim());
    const cleanParts = parts.filter((p) => !p.includes('='));
    let idx = 0;
    let mid = 0;
    for (const rd of [{ r: 1, count: 4 }, { r: 2, count: 2 }, { r: 3, count: 1 }]) {
      for (let k = 0; k < rd.count; k++) {
        const dt = cleanWikiText(cleanParts[idx++]);
        const t1 = normTeam(cleanParts[idx++], opts);
        const s1 = Number(cleanWikiText(cleanParts[idx++]));
        const t2 = normTeam(cleanParts[idx++], opts);
        const s2 = Number(cleanWikiText(cleanParts[idx++]));
        mid++;
        matches.push({
          id: `${stageId}-m${mid}`,
          stageId,
          round: rd.r,
          group: null,
          pool: null,
          matchLabel: roundLabels[rd.r],
          bo: 3,
          teamA: slugifyTeam(t1),
          teamAName: t1,
          teamB: slugifyTeam(t2),
          teamBName: t2,
          scoreA: s1,
          scoreB: s2,
          winnerId: s1 > s2 ? slugifyTeam(t1) : s2 > s1 ? slugifyTeam(t2) : null,
          maps: [],
          date: dt || null,
          hltvUrl: null,
        });
      }
    }
    return matches;
  }

  const br = extractBalancedTemplates(section, /(?:8TeamBracket|Turnierplan8-3|8-3TeamBracket)/i)[0];
  if (!br) return matches;
  const p = parseNamedTemplate(br.raw);

  let mid = 0;
  for (const rd of [
    { r: 1, pairs: [[1, 2], [3, 4], [5, 6], [7, 8]] },
    { r: 2, pairs: [[1, 2], [3, 4]] },
    { r: 3, pairs: [[1, 2]] },
  ]) {
    for (const [iA, iB] of rd.pairs) {
      const rawA = p[`rd${rd.r}-team${iA}`];
      const rawB = p[`rd${rd.r}-team${iB}`];
      if (!rawA || !rawB) continue;
      const tA = normTeam(rawA, opts);
      const tB = normTeam(rawB, opts);
      if (!tA || !tB) continue;

      let scoreA = 0;
      let scoreB = 0;
      const maps = [];
      const aggA = cleanWikiText(p[`rd${rd.r}-score${iA}-agg`] ?? p[`rd${rd.r}-score${iA}`] ?? '');
      const aggB = cleanWikiText(p[`rd${rd.r}-score${iB}-agg`] ?? p[`rd${rd.r}-score${iB}`] ?? '');

      for (let leg = 1; leg <= 5; leg++) {
        const la = cleanWikiText(p[`rd${rd.r}-score${iA}-${leg}`] ?? '');
        const lb = cleanWikiText(p[`rd${rd.r}-score${iB}-${leg}`] ?? '');
        if (/^\d+$/.test(la) && /^\d+$/.test(lb)) {
          const na = Number(la);
          const nb = Number(lb);
          maps.push({ map: `Map ${leg}`, scoreA: na, scoreB: nb });
          if (na > nb) scoreA++;
          else if (nb > na) scoreB++;
        }
      }

      if (/^\d+$/.test(aggA) && /^\d+$/.test(aggB)) {
        scoreA = Number(aggA);
        scoreB = Number(aggB);
      }
      let winnerId = scoreA > scoreB ? slugifyTeam(tA) : scoreB > scoreA ? slugifyTeam(tB) : null;
      if (opts.forfeitWinners) {
        const key = `${slugifyTeam(tA)}|${slugifyTeam(tB)}`;
        if (opts.forfeitWinners[key]) {
          winnerId = opts.forfeitWinners[key];
          if (winnerId === slugifyTeam(tB) && scoreA > scoreB) {
            scoreA = 1;
            scoreB = 2;
          }
        }
      }

      mid++;
      matches.push({
        id: `${stageId}-m${mid}`,
        stageId,
        round: rd.r,
        group: null,
        pool: null,
        matchLabel: roundLabels[rd.r],
        bo: scoreA >= 3 || scoreB >= 3 ? 5 : 3,
        teamA: slugifyTeam(tA),
        teamAName: tA,
        teamB: slugifyTeam(tB),
        teamBName: tB,
        scoreA,
        scoreB,
        winnerId,
        maps,
        date: null,
        hltvUrl: null,
      });
    }
  }
  return matches;
}

function parseEsportsMatchSection(section, stageId, format, opts = {}) {
  const matches = [];
  const parts = section.split(/(?=^===+\s*[^=])/m);
  let currentRound = null;
  let currentLabel = null;
  let mid = 0;

  for (const part of parts) {
    const hMatch = part.match(/^===+\s*([^=]+?)\s*===+/);
    if (hMatch) {
      const h = hMatch[1].trim();
      if (/showmatch/i.test(h)) {
        currentLabel = '__SKIP__';
        continue;
      }
      const rm = h.match(/^Round\s+(\d+)/i);
      if (rm) {
        currentRound = Number(rm[1]);
        currentLabel = `Round ${currentRound}`;
      } else if (/Quarterfinal/i.test(h)) {
        currentRound = 1;
        currentLabel = 'Quarterfinals';
      } else if (/Semifinal/i.test(h)) {
        currentRound = 2;
        currentLabel = 'Semifinals';
      } else if (/Third[- ]place/i.test(h)) {
        currentRound = 3;
        currentLabel = 'Third-Place Decider';
      } else if (/^(?:Grand\s+)?Final/i.test(h)) {
        currentRound = 3;
        currentLabel = 'Grand Final';
      }
    }
    if (currentLabel === '__SKIP__') continue;

    const blocks = extractBalancedTemplates(part, /Esports match/i);
    for (const blk of blocks) {
      const f = parseNamedTemplate(blk.raw);
      const t1 = normTeam(f.team1, opts);
      const t2 = normTeam(f.team2, opts);
      const s1 = Number(cleanWikiText(f.team1score));
      const s2 = Number(cleanWikiText(f.team2score));
      if (!t1 || !t2 || Number.isNaN(s1) || Number.isNaN(s2)) continue;

      const pool = cleanWikiText(f.match || '').replace(/-/g, '–');
      const dateStr = [cleanWikiText(f.date), cleanWikiText(f.year)].filter(Boolean).join(', ');
      const hltvUrl = String(f.recap || '').match(/https?:\/\/www\.hltv\.org\/matches\/[^\s\]]+/i)?.[0] || null;

      const maps = [];
      for (let mi = 1; mi <= 5; mi++) {
        const mp = normMapName(f[`map${mi}`] || '');
        const m1 = cleanWikiText(f[`map${mi}team1score`] || '');
        const m2 = cleanWikiText(f[`map${mi}team2score`] || '');
        if (mp && /^\d+$/.test(m1) && /^\d+$/.test(m2) && !/^not played$/i.test(mp)) {
          maps.push({ map: mp, scoreA: Number(m1), scoreB: Number(m2) });
        }
      }

      const bo = currentLabel === 'Grand Final' && (s1 >= 3 || s2 >= 3) ? 5 : s1 + s2 > 1 || maps.length > 1 ? 3 : 1;
      mid++;
      matches.push({
        id: `${stageId}-m${mid}`,
        stageId,
        round: currentRound,
        group: null,
        pool: format === 'swiss' ? pool || null : null,
        matchLabel: currentLabel,
        bo,
        teamA: slugifyTeam(t1),
        teamAName: t1,
        teamB: slugifyTeam(t2),
        teamBName: t2,
        scoreA: s1,
        scoreB: s2,
        winnerId: s1 > s2 ? slugifyTeam(t1) : s2 > s1 ? slugifyTeam(t2) : null,
        maps,
        date: dateStr || null,
        hltvUrl,
      });
    }
  }
  return matches;
}

function parseEnWikiSwissTable(section, stageId, opts = {}) {
  const matches = [];
  const roundBlocks = section.split(/(?=!\s*colspan\s*=\s*"?[45]"?\s*\|\s*Round\s+\d+\s+matches)/i);
  let mid = 0;

  for (const blk of roundBlocks) {
    const rm = blk.match(/Round\s+(\d+)\s+matches/i);
    if (!rm) continue;
    const roundNum = Number(rm[1]);
    const roundMap = new Map();
    const rows = blk.split(/\n\|-/).slice(1);
    for (const row of rows) {
      const trimmed = row.trim();
      if (/^!/.test(trimmed) || /colspan\s*=/i.test(trimmed)) continue;
      const lines = row
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('|') && !l.startsWith('|}'));
      const cells = [];
      for (const line of lines) {
        for (const piece of line.slice(1).split('||')) {
          const p = piece.trim();
          const pipeIdx = p.indexOf('|');
          const hasStyle = /^\s*(?:style|rowspan|colspan|align|class|width)\s*=/i.test(p);
          cells.push(hasStyle && pipeIdx !== -1 ? p.slice(pipeIdx + 1).trim() : p);
        }
      }
      if (cells.length < 4) continue;
      const is4Col = cells.length === 4;
      const tA = normTeam(cells[0], opts);
      const sARaw = cleanWikiText(cells[1]);
      const midCell = is4Col ? '' : cells[2];
      const sBRaw = cleanWikiText(is4Col ? cells[2] : cells[3]);
      const tB = normTeam(is4Col ? cells[3] : cells[4], opts);
      if (!tA || !tB || !/^\d+$/.test(sARaw) || !/^\d+$/.test(sBRaw)) continue;

      const nA = Number(sARaw);
      const nB = Number(sBRaw);
      const hltvUrl = midCell.match(/https?:\/\/(?:www\.)?hltv\.org\/matches\/[^\s\]]+/i)?.[0] || null;
      const mapLabel = normMapName(midCell);
      const isBo3Series = (nA <= 2 && nB <= 2 && Math.max(nA, nB) === 2) || /best of 3|bo3|series/i.test(mapLabel);
      const idA = slugifyTeam(tA);
      const idB = slugifyTeam(tB);
      const pairKey = [idA, idB].sort().join('|');

      const existing = roundMap.get(pairKey);
      if (existing) {
        // Multi-map Bo3 listed as consecutive rows (e.g., StarLadder Berlin 2019)
        const alignedA = existing.teamA === idA ? nA : nB;
        const alignedB = existing.teamA === idA ? nB : nA;
        if (!isBo3Series && mapLabel && !/^map$/i.test(mapLabel)) {
          existing.maps.push({ map: mapLabel, scoreA: alignedA, scoreB: alignedB });
        }
        if (alignedA > alignedB) existing.scoreA++;
        else if (alignedB > alignedA) existing.scoreB++;
        existing.bo = 3;
        existing.winnerId =
          existing.scoreA > existing.scoreB ? existing.teamA : existing.scoreB > existing.scoreA ? existing.teamB : null;
        if (!existing.hltvUrl && hltvUrl) existing.hltvUrl = hltvUrl;
      } else {
        const maps = !isBo3Series && mapLabel && !/^map$/i.test(mapLabel) ? [{ map: mapLabel, scoreA: nA, scoreB: nB }] : [];
        const seriesA = isBo3Series ? nA : nA > nB ? 1 : 0;
        const seriesB = isBo3Series ? nB : nB > nA ? 1 : 0;
        mid++;
        const entry = {
          id: `${stageId}-m${mid}`,
          stageId,
          round: roundNum,
          group: null,
          pool: null,
          matchLabel: `Round ${roundNum}`,
          bo: isBo3Series ? 3 : 1,
          teamA: idA,
          teamAName: tA,
          teamB: idB,
          teamBName: tB,
          scoreA: seriesA,
          scoreB: seriesB,
          winnerId: seriesA > seriesB ? idA : seriesB > seriesA ? idB : null,
          maps,
          date: null,
          hltvUrl,
        };
        roundMap.set(pairKey, entry);
        matches.push(entry);
      }
    }
  }
  return matches;
}

function parseDeWikiSwissSection(section, stageId, opts = {}) {
  const matches = [];
  const parts = section.split(/(?=^={3,4}\s*Runde\s+\d+\s*={3,4})/m);
  let mid = 0;

  for (const part of parts) {
    const rm = part.match(/^={3,4}\s*Runde\s+(\d+)\s*={3,4}/i);
    if (!rm) continue;
    const roundNum = Number(rm[1]);
    const rows = part.split(/\n\|-/).slice(1);

    for (const row of rows) {
      const joined = row
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('|') && !l.startsWith('|}'))
        .join(' ');
      if (!joined) continue;
      const rawCells = joined.slice(1).split('||');
      if (rawCells.length < 3) continue;
      const stripCell = (c) => {
        const s = c.trim();
        if (/^(?:style|class|align|width|rowspan|colspan)\s*=/i.test(s)) {
          const i = s.indexOf('|');
          if (i !== -1) return s.slice(i + 1).trim();
        }
        return s;
      };
      const tA = normTeam(stripCell(rawCells[0]), opts);
      const scoreRaw = stripCell(rawCells[1]);
      const tB = normTeam(stripCell(rawCells[2]), opts);
      const poolRaw = rawCells[3] ? cleanWikiText(stripCell(rawCells[3])).replace(/-/g, '–') : null;
      if (!tA || !tB) continue;

      const cleanedScore = scoreRaw
        .replace(/\{\{0\}\}/g, '')
        .replace(/'''?/g, '')
        .replace(/&nbsp;/gi, '');
      const mapPairs = [...cleanedScore.matchAll(/(\d+)\s*[:–-]\s*(\d+)/g)].map((m, i) => ({
        map: `Map ${i + 1}`,
        scoreA: Number(m[1]),
        scoreB: Number(m[2]),
      }));
      if (mapPairs.length === 0) continue;

      const isSingleSeriesScore = mapPairs.length === 1 && Math.max(mapPairs[0].scoreA, mapPairs[0].scoreB) <= 2;
      const isBo3 = mapPairs.length > 1 || isSingleSeriesScore;
      let sA = 0;
      let sB = 0;
      if (isSingleSeriesScore) {
        sA = mapPairs[0].scoreA;
        sB = mapPairs[0].scoreB;
      } else {
        for (const mp of mapPairs) {
          if (mp.scoreA > mp.scoreB) sA++;
          else if (mp.scoreB > mp.scoreA) sB++;
        }
      }

      mid++;
      matches.push({
        id: `${stageId}-m${mid}`,
        stageId,
        round: roundNum,
        group: null,
        pool: poolRaw && /^\d–\d$/.test(poolRaw) ? poolRaw : null,
        matchLabel: `Round ${roundNum}`,
        bo: isBo3 ? 3 : 1,
        teamA: slugifyTeam(tA),
        teamAName: tA,
        teamB: slugifyTeam(tB),
        teamBName: tB,
        scoreA: sA,
        scoreB: sB,
        winnerId: sA > sB ? slugifyTeam(tA) : sB > sA ? slugifyTeam(tB) : null,
        maps: isSingleSeriesScore ? [] : mapPairs,
        date: null,
        hltvUrl: null,
      });
    }
  }
  return matches;
}

// Robust Swiss Cross-Table parser (handles 2017–2019 EN Wikipedia AND 2021 Stockholm RU Wikipedia!)
function parseSwissCrossTable(section, stageId, opts = {}) {
  const tableMatch = section.match(/\{\|\s*class="wikitable"[\s\S]*?(?:Round 1|1-й раунд)[\s\S]*?\n\|\}/i);
  if (!tableMatch) return [];
  const table = tableMatch[0];
  const isRu = /1-й раунд/i.test(table);
  const rows = table.split(/\n\|-/).slice(1);
  const seenPairs = new Map();
  let mid = 0;

  const stripStyle = (line) => {
    const s = line.replace(/^[|!]\s*/, '').trim();
    if (/^(?:style|rowspan|colspan|align|width|class|scope)\s*=/i.test(s)) {
      const i = s.indexOf('|');
      if (i !== -1) return s.slice(i + 1).trim();
    }
    return s;
  };

  for (const row of rows) {
    // Split into individual cells (each starting with `\n|` or `\n!` but not `|}` or `|-`)
    const rawCells = [];
    const lines = row.split('\n');
    let cur = '';
    for (const line of lines) {
      const tr = line.trim();
      if (!tr || tr === '|}') continue;
      if (tr.startsWith('|') || tr.startsWith('!')) {
        if (cur) rawCells.push(cur);
        cur = tr;
      } else if (cur) {
        cur += '\n' + tr;
      }
    }
    if (cur) rawCells.push(cur);

    // Filter out header rows
    if (rawCells.length < 7) continue;
    if (rawCells.every((c) => c.startsWith('!'))) continue;

    // Determine where Team cell is (skip Place cell if present)
    let teamIdx = 0;
    const c0 = rawCells[0];
    if (
      c0.startsWith('!') ||
      /rowspan\s*=/i.test(c0) ||
      /^\d+(?:[–-]\d+)?$/.test(cleanWikiText(stripStyle(c0)))
    ) {
      teamIdx = 1;
    }

    const teamName = normTeam(stripStyle(rawCells[teamIdx]), opts);
    if (!teamName || /^(?:Place|Pos|Team|Teams|Record|Команда|Место)$/i.test(teamName)) continue;

    // Find index where Round 1 cell begins:
    // EN tables: [Team, Record, RD, R1, R2, R3, R4, R5] -> teamIdx + 3
    // RU tables: [Team, Pts, Record, Buchholz, R1, R2, R3, R4, R5] -> teamIdx + 4
    let rStart = isRu ? teamIdx + 4 : teamIdx + 3;
    // Auto-detect first Round cell by checking where a score / win-loss / background color starts
    for (let k = teamIdx + 1; k < Math.min(rawCells.length, teamIdx + 6); k++) {
      const ck = rawCells[k];
      if (/background:|#D0F0C0|#FFCCCC|#DDF5DD|#FBD5D5|hltv\.org|High match|Low match/i.test(ck)) {
        rStart = k;
        break;
      }
    }

    for (let r = 1; r <= 5; r++) {
      const rawCell = rawCells[rStart + r - 1];
      if (!rawCell) continue;
      if (/Qualified|Eliminated|New Legends|New Champions|Playoffs|Прошла|Выбыла|colspan/i.test(rawCell)) continue;
      const isWin = /#D0F0C0|#DDF5DD|#aaffaa|#90EE90|#cfe|#dfd/i.test(rawCell);
      const isLoss = /#FFCCCC|#FBD5D5|#ffaaaa|#fdd|#fcc/i.test(rawCell);
      if (!isWin && !isLoss) continue;

      const body = stripStyle(rawCell);
      const hltvUrl = body.match(/https?:\/\/(?:www\.)?hltv\.org\/[^\s\]|}<]+/i)?.[0] || null;
      const withoutRefs = body
        .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
        .replace(/<ref[^>]*\/>/gi, '')
        .replace(/<small>[\s\S]*?<\/small>/gi, '')
        .replace(/\{\{small\|[^{}]*\}\}/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '');

      // Extract score (either `[url 16–9]` or plain `16:11` / `2–0` / `2-1`)
      const linkScoreM = withoutRefs.match(/\[https?:\/\/[^\s\]]+\s+(\d+)\s*[:–-]\s*(\d+)\]/);
      const strippedLinks = withoutRefs.replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, '$1');
      const scoreMatch = linkScoreM || strippedLinks.match(/\b(\d{1,2})\s*[:–-]\s*(\d{1,2})\b/);
      if (!scoreMatch) continue;
      const num1 = Number(scoreMatch[1]);
      const num2 = Number(scoreMatch[2]);

      const mapMatch = strippedLinks.match(/''([A-Za-z0-9 ]+?)''\s*$/);
      const mapName = mapMatch ? normMapName(mapMatch[1]) : null;

      // Extract opponent name cleanly (line/segment before score)
      const oppLines = strippedLinks
        .replace(/\b\d{1,2}\s*[:–-]\s*\d{1,2}\b/g, '\n')
        .split(/<br\s*\/?>|\n/i)
        .map((x) => cleanWikiText(x))
        .filter(
          (x) =>
            x &&
            !/^\d+[:–-]\d+$/.test(x) &&
            !/^(?:High|Mid|Low)\s+match$/i.test(x) &&
            (!mapName || x.toLowerCase() !== mapName.toLowerCase()),
        );
      const oppName = normTeam(oppLines[0] || '', opts);
      if (!oppName || oppName === teamName) continue;

      const tId = slugifyTeam(teamName);
      const oId = slugifyTeam(oppName);
      const pairKey = `r${r}:${[tId, oId].sort().join('|')}`;
      if (seenPairs.has(pairKey)) continue;

      const hi = Math.max(num1, num2);
      const lo = Math.min(num1, num2);
      const isBo3 = hi <= 2;
      const tScore = isWin ? (isBo3 ? hi : 1) : (isBo3 ? lo : 0);
      const oScore = isWin ? (isBo3 ? lo : 0) : (isBo3 ? hi : 1);
      const maps = !isBo3 && mapName ? [{ map: mapName, scoreA: isWin ? hi : lo, scoreB: isWin ? lo : hi }] : [];

      mid++;
      seenPairs.set(pairKey, {
        id: `${stageId}-m${mid}`,
        stageId,
        round: r,
        group: null,
        pool: null,
        matchLabel: `Round ${r}`,
        bo: isBo3 ? 3 : 1,
        teamA: tId,
        teamAName: teamName,
        teamB: oId,
        teamBName: oppName,
        scoreA: tScore,
        scoreB: oScore,
        winnerId: isWin ? tId : oId,
        maps,
        date: null,
        hltvUrl,
      });
    }
  }
  return [...seenPairs.values()];
}

function parseClassicGslGroups(section, stageId, opts = {}) {
  const matches = [];
  const groupLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  let mid = 0;

  for (const gl of groupLetters) {
    const startRx = new RegExp(`===\\s*Group\\s+${gl}\\s*===`, 'i');
    const idx = section.search(startRx);
    if (idx === -1) continue;
    const nextIdx = section.slice(idx + 10).search(/===\s*Group\s+[A-H]\s*===|==\s*(?:Playoffs|Group stage 2)/i);
    const gSec = nextIdx !== -1 ? section.slice(idx, idx + 10 + nextIdx) : section.slice(idx);

    const gMatches = [];

    if (/'''Opening matches'''/i.test(gSec)) {
      const boxParts = gSec.split(/(?='''(?:Opening matches|Winners['’]?\s+match|Elimination match|Decider match)''')/i);
      let label = 'Opening Match';
      for (const bp of boxParts) {
        if (/Opening matches/i.test(bp)) label = 'Opening Match';
        else if (/Winners/i.test(bp)) label = "Winners' Match";
        else if (/Elimination/i.test(bp)) label = 'Elimination Match';
        else if (/Decider/i.test(bp)) label = 'Decider Match';

        const tables = bp.match(/\{\|[\s\S]*?\|\}/g) || [];
        for (const tb of tables) {
          if (/class="wikitable"/i.test(tb)) continue;
          const cells = tb
            .split('\n')
            .map((l) => l.trim())
            .filter((l) => l.startsWith('|') && !l.startsWith('|-') && !l.startsWith('|}'));
          if (cells.length < 4) continue;
          const stripS = (c) => {
            const s = c.slice(1).trim();
            const i = s.indexOf('|');
            return /^\s*(?:style|width|align)/i.test(s) && i !== -1 ? s.slice(i + 1).trim() : s;
          };
          const tA = normTeam(stripS(cells[1]), opts);
          const scoreCell = stripS(cells[2]);
          const tB = normTeam(stripS(cells[3]), opts);
          const sm = cleanWikiText(scoreCell).match(/(\d+)\s*[–-]\s*(\d+)/);
          if (!tA || !tB || !sm) continue;
          const nA = Number(sm[1]);
          const nB = Number(sm[2]);
          const hltvUrl = scoreCell.match(/https?:\/\/(?:www\.)?hltv\.org\/[^\s\]]+/i)?.[0] || null;
          const mapM = scoreCell.match(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/);
          const mapName = mapM ? normMapName(mapM[1]) : null;
          gMatches.push({ tA, tB, nA, nB, mapName, label, hltvUrl });
        }
      }
    } else {
      const matchTable = gSec.match(/\{\|\s*class="wikitable"[\s\S]*?Group\s+[A-H]\s+(?:matches|Scores)[\s\S]*?\n\|\}/i);
      if (matchTable) {
        const rows = matchTable[0].split(/\n\|-/).slice(1);
        for (const row of rows) {
          if (/^\s*!/.test(row.trim()) || /colspan\s*=/i.test(row)) continue;
          const lines = row
            .split('\n')
            .map((l) => l.trim())
            .filter((l) => l.startsWith('|') && !l.startsWith('|}'));
          const cells = [];
          for (const line of lines) {
            for (const piece of line.slice(1).split('||')) {
              const p = piece.trim();
              const pipeIdx = p.indexOf('|');
              const hasStyle = /^\s*(?:style|rowspan|colspan|align|class|width)\s*=/i.test(p);
              cells.push(hasStyle && pipeIdx !== -1 ? p.slice(pipeIdx + 1).trim() : p);
            }
          }
          if (cells.length < 4) continue;
          const is4 = cells.length === 4;
          const tA = normTeam(cells[0], opts);
          const sA = cleanWikiText(cells[1]);
          const midC = is4 ? '' : cells[2];
          const sB = cleanWikiText(is4 ? cells[2] : cells[3]);
          const tB = normTeam(is4 ? cells[3] : cells[4], opts);
          if (!tA || !tB || !/^\d+$/.test(sA) || !/^\d+$/.test(sB)) continue;
          const hltvUrl = midC.match(/https?:\/\/(?:www\.)?hltv\.org\/[^\s\]]+/i)?.[0] || null;
          const mapName = midC ? normMapName(midC) : null;
          gMatches.push({ tA, tB, nA: Number(sA), nB: Number(sB), mapName, label: null, hltvUrl });
        }
      }
    }

    const grouped = [];
    for (const gm of gMatches) {
      const idA = slugifyTeam(gm.tA);
      const idB = slugifyTeam(gm.tB);
      const prev = grouped[grouped.length - 1];
      if (prev && ((prev.teamA === idA && prev.teamB === idB) || (prev.teamA === idB && prev.teamB === idA)) && Math.max(gm.nA, gm.nB) > 2) {
        const alignedA = prev.teamA === idA ? gm.nA : gm.nB;
        const alignedB = prev.teamA === idA ? gm.nB : gm.nA;
        if (gm.mapName) prev.maps.push({ map: gm.mapName, scoreA: alignedA, scoreB: alignedB });
        if (alignedA > alignedB) prev.scoreA++;
        else if (alignedB > alignedA) prev.scoreB++;
        prev.bo = 3;
        prev.winnerId = prev.scoreA > prev.scoreB ? prev.teamA : prev.teamB;
      } else {
        const isSeriesScore = Math.max(gm.nA, gm.nB) <= 2;
        const sA = isSeriesScore ? gm.nA : gm.nA > gm.nB ? 1 : 0;
        const sB = isSeriesScore ? gm.nB : gm.nB > gm.nA ? 1 : 0;
        mid++;
        grouped.push({
          id: `${stageId}-m${mid}`,
          stageId,
          round: null,
          group: `Group ${gl}`,
          pool: null,
          matchLabel: gm.label,
          bo: isSeriesScore && Math.max(gm.nA, gm.nB) === 2 ? 3 : 1,
          teamA: idA,
          teamAName: gm.tA,
          teamB: idB,
          teamBName: gm.tB,
          scoreA: sA,
          scoreB: sB,
          winnerId: sA > sB ? idA : sB > sA ? idB : null,
          maps: !isSeriesScore && gm.mapName ? [{ map: gm.mapName, scoreA: gm.nA, scoreB: gm.nB }] : [],
          date: null,
          hltvUrl: gm.hltvUrl,
        });
      }
    }

    const gWL = new Map();
    const getG = (id) => {
      if (!gWL.has(id)) gWL.set(id, { w: 0, l: 0 });
      return gWL.get(id);
    };
    for (const m of grouped) {
      const a = getG(m.teamA);
      const b = getG(m.teamB);
      if (!m.matchLabel) {
        if (a.w === 0 && a.l === 0 && b.w === 0 && b.l === 0) m.matchLabel = 'Opening Match';
        else if (a.w === 1 && a.l === 0 && b.w === 1 && b.l === 0) m.matchLabel = "Winners' Match";
        else if (a.w === 0 && a.l === 1 && b.w === 0 && b.l === 1) m.matchLabel = 'Elimination Match';
        else m.matchLabel = 'Decider Match';
      }
      if (m.winnerId === m.teamA) { a.w++; b.l++; }
      else if (m.winnerId === m.teamB) { b.w++; a.l++; }
    }

    matches.push(...grouped);
  }
  return matches;
}

// ---------------------------------------------------------------------------
// Match-Backed Elimination Derivation + Team Registry Assembly
// ---------------------------------------------------------------------------
function deriveArchiveStructures(stages, matches, opts = {}) {
  const teamNames = new Map();
  const teamFirstStage = new Map();
  for (const m of matches) {
    if (!teamNames.has(m.teamA)) teamNames.set(m.teamA, m.teamAName);
    if (!teamNames.has(m.teamB)) teamNames.set(m.teamB, m.teamBName);
    if (!teamFirstStage.has(m.teamA)) teamFirstStage.set(m.teamA, m.stageId);
    if (!teamFirstStage.has(m.teamB)) teamFirstStage.set(m.teamB, m.stageId);
  }

  // Track which teams appear in later stages (handles historical reinstatements like Team Liquid at Boston 2018 9th-place decider!)
  const stageIndexMap = new Map(stages.map((s, i) => [s.id, i]));
  const maxStageByTeam = new Map();
  for (const m of matches) {
    const si = stageIndexMap.get(m.stageId) ?? 0;
    maxStageByTeam.set(m.teamA, Math.max(maxStageByTeam.get(m.teamA) ?? -1, si));
    maxStageByTeam.set(m.teamB, Math.max(maxStageByTeam.get(m.teamB) ?? -1, si));
  }

  const eliminations = [];

  for (let si = 0; si < stages.length; si++) {
    const st = stages[si];
    const stMatches = matches.filter((m) => m.stageId === st.id);
    if (st.format === 'swiss') {
      const wl = new Map();
      const getWL = (id) => {
        if (!wl.has(id)) wl.set(id, { w: 0, l: 0 });
        return wl.get(id);
      };
      const sorted = [...stMatches].sort((a, b) => (a.round || 0) - (b.round || 0));
      for (const m of sorted) {
        const recA = getWL(m.teamA);
        const recB = getWL(m.teamB);
        if (!m.pool) m.pool = `${recA.w}–${recA.l}`;
        if (m.winnerId === m.teamA) {
          recA.w++;
          recB.l++;
          if (recB.l === 3 && (maxStageByTeam.get(m.teamB) ?? si) === si) {
            eliminations.push({
              teamId: m.teamB,
              stageId: st.id,
              stageName: st.name,
              format: 'swiss',
              round: m.round,
              group: null,
              record: `${recB.w}–${recB.l}`,
              matchLabel: `Round ${m.round} (${recB.w}–${recB.l})`,
              eliminatedBy: m.teamA,
              seriesScore: `${m.scoreB}–${m.scoreA}`,
              matchId: m.id,
              outcome: 'eliminated',
            });
          }
        } else if (m.winnerId === m.teamB) {
          recB.w++;
          recA.l++;
          if (recA.l === 3 && (maxStageByTeam.get(m.teamA) ?? si) === si) {
            eliminations.push({
              teamId: m.teamA,
              stageId: st.id,
              stageName: st.name,
              format: 'swiss',
              round: m.round,
              group: null,
              record: `${recA.w}–${recA.l}`,
              matchLabel: `Round ${m.round} (${recA.w}–${recA.l})`,
              eliminatedBy: m.teamB,
              seriesScore: `${m.scoreA}–${m.scoreB}`,
              matchId: m.id,
              outcome: 'eliminated',
            });
          }
        }
      }
      st.teamCount = wl.size;
      st.advancingCount = [...wl.values()].filter((r) => r.w === 3).length;
      st.eliminatedCount = eliminations.filter((e) => e.stageId === st.id).length;
    } else if (st.format === 'gsl') {
      const seenTeams = new Set();
      if (st.eliminatesTeams !== false) {
        const gLoss = new Map();
        const gWin = new Map();
        for (const m of stMatches) {
          seenTeams.add(m.teamA);
          seenTeams.add(m.teamB);
          const loserId = m.winnerId === m.teamA ? m.teamB : m.winnerId === m.teamB ? m.teamA : null;
          if (!loserId) continue;
          gWin.set(m.winnerId, (gWin.get(m.winnerId) || 0) + 1);
          const losses = (gLoss.get(loserId) || 0) + 1;
          gLoss.set(loserId, losses);
          const threshold = st.eliminationLossThreshold === 1 ? 1 : 2;
          if (losses === threshold && (maxStageByTeam.get(loserId) ?? si) === si) {
            const lScore = loserId === m.teamA ? m.scoreA : m.scoreB;
            const wScore = loserId === m.teamA ? m.scoreB : m.scoreA;
            eliminations.push({
              teamId: loserId,
              stageId: st.id,
              stageName: st.name,
              format: 'gsl',
              round: null,
              group: m.group,
              record: `${gWin.get(loserId) || 0}–${losses}`,
              matchLabel: `${m.group} · ${m.matchLabel}`,
              eliminatedBy: m.winnerId,
              seriesScore: `${lScore}–${wScore}`,
              matchId: m.id,
              outcome: 'eliminated',
            });
          }
        }
        st.teamCount = seenTeams.size;
        st.eliminatedCount = eliminations.filter((e) => e.stageId === st.id).length;
        st.advancingCount = Math.max(0, st.teamCount - st.eliminatedCount);
      } else {
        for (const m of stMatches) {
          seenTeams.add(m.teamA);
          seenTeams.add(m.teamB);
        }
        st.teamCount = seenTeams.size;
        st.advancingCount = 4;
        st.eliminatedCount = 0;
      }
    } else if (st.format === 'single_elim') {
      const seenTeams = new Set();
      for (const m of stMatches) {
        seenTeams.add(m.teamA);
        seenTeams.add(m.teamB);
        if (m.matchLabel === 'Third-Place Decider') continue;
        const loserId = m.winnerId === m.teamA ? m.teamB : m.winnerId === m.teamB ? m.teamA : null;
        if (!loserId) continue;
        const loserScore = loserId === m.teamA ? m.scoreA : m.scoreB;
        const winnerScore = loserId === m.teamA ? m.scoreB : m.scoreA;
        const isFinal = m.matchLabel === 'Grand Final';
        eliminations.push({
          teamId: loserId,
          stageId: st.id,
          stageName: st.name,
          format: 'single_elim',
          round: m.round,
          group: null,
          record: null,
          matchLabel: m.matchLabel,
          eliminatedBy: m.winnerId,
          seriesScore: `${loserScore}–${winnerScore}`,
          matchId: m.id,
          outcome: isFinal ? 'runner_up' : 'eliminated',
        });
        if (isFinal) {
          eliminations.push({
            teamId: m.winnerId,
            stageId: st.id,
            stageName: st.name,
            format: 'single_elim',
            round: m.round,
            group: null,
            record: null,
            matchLabel: 'Grand Final',
            eliminatedBy: null,
            seriesScore: `${winnerScore}–${loserScore}`,
            matchId: m.id,
            outcome: 'champion',
          });
        }
      }
      st.teamCount = seenTeams.size;
      st.advancingCount = 1;
      st.eliminatedCount = Math.max(0, seenTeams.size - 1);
    }
  }

  // Sort eliminations from Champion -> Runner-up -> Semifinals -> Quarterfinals -> Latest Stage -> Earliest Stage
  const elimRank = (e) => {
    if (e.outcome === 'champion') return 0;
    if (e.outcome === 'runner_up') return 1;
    const si = stageIndexMap.get(e.stageId) ?? 0;
    const base = (stages.length - si) * 100;
    if (e.format === 'single_elim') {
      return e.matchLabel === 'Semifinals' ? 2 : 3;
    }
    // Within Swiss, 2-3 higher than 1-3 higher than 0-3
    const wins = e.record ? Number(e.record.split('–')[0] || 0) : 0;
    return base + (10 - wins);
  };
  eliminations.sort((a, b) => elimRank(a) - elimRank(b) || a.teamId.localeCompare(b.teamId));

  const elimByTeam = new Map(eliminations.map((e) => [e.teamId, e]));
  const teams = [...teamNames.entries()]
    .map(([id, name]) => {
      const el = elimByTeam.get(id);
      return {
        id,
        name,
        entryStageId: teamFirstStage.get(id) || stages[0]?.id || null,
        outcome: el?.outcome || 'eliminated',
        eliminatedStageId: el?.stageId || null,
      };
    })
    .sort((a, b) => {
      const ea = elimByTeam.get(a.id);
      const eb = elimByTeam.get(b.id);
      return (ea ? elimRank(ea) : 9999) - (eb ? elimRank(eb) : 9999) || a.name.localeCompare(b.name);
    });

  // Clean internal teamAName/teamBName redundant strings from matches? Keep clean & self-contained!
  const cleanMatches = matches.map(({ teamAName, teamBName, ...rest }) => rest);

  return { teams, matches: cleanMatches, eliminations };
}

// ---------------------------------------------------------------------------
// Official In-Game Content Factory (100% Primary-Source Valve Verified)
// ---------------------------------------------------------------------------
function makeMajorInGameItems({
  slug,
  shortName,
  year,
  hasStickerCapsule,
  hasDirectShopStickers = false,
  hasViewerPass,
  hasPickEm,
  hasSouvenir,
  valveUrl,
  valveDate,
  extras = [],
}) {
  const items = [];
  if (hasViewerPass) {
    items.push({
      kind: 'viewer_pass',
      title: `${shortName} Viewer Pass`,
      detail: 'Upgradable Event Coin, active Pick’Em rewards, team graffiti during event, and Souvenir Token progression.',
      valveReleaseDate: valveDate,
      valveSourceUrl: valveUrl,
    });
  }
  if (hasPickEm) {
    items.push({
      kind: 'pickem',
      title: `${shortName} Pick’Em Challenge`,
      detail: year >= 2024
        ? 'Stage-by-stage tournament predictions inside the in-game Major Hub (free Prime picks; Viewer Pass required for coin upgrades).'
        : hasViewerPass
          ? 'Integrated Pick’Em predictions tied to the Viewer Pass Event Coin challenges.'
          : 'Sticker-based Pick’Em Challenge awarding Bronze, Silver, or Gold Pick’Em Trophies.',
      valveReleaseDate: valveDate,
      valveSourceUrl: valveUrl,
    });
  }
  if (hasStickerCapsule) {
    items.push({
      kind: 'sticker_capsule',
      title: year >= 2015 ? `${shortName} Team & Autograph Sticker Capsules` : `${shortName} Team Sticker Capsules`,
      detail: year >= 2015
        ? 'Randomized team logo and player autograph sticker capsules with 50% of proceeds shared with participating teams and players.'
        : 'First-era team logo sticker capsules supporting participating teams.',
      valveReleaseDate: valveDate,
      valveSourceUrl: valveUrl,
    });
  }
  if (hasDirectShopStickers) {
    items.push({
      kind: 'major_shop_stickers',
      title: `${shortName} Direct Major Shop Stickers (No Capsules)`,
      detail: slug === 'pgl-major-singapore-2026'
        ? 'Valve replaced randomized capsules with fixed-price direct purchases for Team and Player Autograph stickers (Paper, Foil, Holo, Gold) in the Major Shop.'
        : 'Valve replaced randomized capsules with token-redeemed direct purchases in the Cologne 2026 Major Shop (Event Series, Champions Autographs, and Ranked Series).',
      valveReleaseDate: valveDate,
      valveSourceUrl: valveUrl,
    });
  }
  if (hasSouvenir) {
    items.push({
      kind: 'souvenir',
      title: slug === 'pgl-major-singapore-2026'
        ? `${shortName} Craftable Souvenirs`
        : slug === 'iem-cologne-major-2026'
          ? `${shortName} Souvenir-O-Matic & Highlight Souvenir Charms`
          : `${shortName} Souvenir Packages`,
      detail: slug === 'pgl-major-singapore-2026'
        ? 'Fixed-price craftable Souvenirs tied to completed tournament matches and weapon rarity.'
        : slug === 'iem-cologne-major-2026'
          ? 'Souvenir-O-Matic match crafting plus Playoff & stage Highlight Souvenir Charms in the Major Shop.'
          : hasViewerPass
            ? 'Match-specific Souvenir Packages redeemable via Souvenir Tokens from completed Major matches.'
            : 'Map-collection Souvenir Packages dropped to GOTV and linked-Twitch spectators during live matches.',
      valveReleaseDate: valveDate,
      valveSourceUrl: valveUrl,
    });
  }
  for (const ex of extras) items.push(ex);

  return {
    hasStickerCapsule: Boolean(hasStickerCapsule),
    hasDirectShopStickers: Boolean(hasDirectShopStickers),
    hasViewerPass: Boolean(hasViewerPass),
    hasPickEm: Boolean(hasPickEm),
    hasSouvenir: Boolean(hasSouvenir),
    availabilityNoteKey: 'historical_unverified',
    items,
  };
}

// ---------------------------------------------------------------------------
// Singapore 2026 builder from verified Liquipedia JSON
// ---------------------------------------------------------------------------
function buildSingaporeMatches() {
  const raw = JSON.parse(fs.readFileSync(SINGAPORE_JSON, 'utf8'));
  const teamLabelMap = {
    mouz: 'MOUZ', vitality: 'Team Vitality', aurora: 'Aurora Gaming', furia: 'FURIA',
    spirit: 'Team Spirit', betboom: 'BetBoom Team', falcons: 'Team Falcons', legacy: 'Legacy',
    fut: 'FUT Esports', g2: 'G2 Esports', theone: 'THE ONE', nip: 'Ninjas in Pyjamas',
    astralis: 'Astralis', nemiga: 'Nemiga Gaming', '100t': '100 Thieves', navi: 'Natus Vincere',
    mongolz: 'The MongolZ', mibr: 'MIBR', flyquest: 'FlyQuest', liquid: 'Team Liquid',
    ef: 'Eternal Fire', parivision: 'PARIVISION', lynn: 'Lynn Vision Gaming',
    imperial: 'Imperial Esports', m80: 'M80', wildcard: 'Wildcard', heroic: 'HEROIC',
    chinggis: 'Chinggis Warriors', '9z': '9z Team', faze: 'FaZe Clan', gosh: 'GOSH', dendele: 'DENDELE',
  };
  const mapSwiss = (arr, stageId) =>
    arr.map((m, i) => {
      const tA = teamLabelMap[m.teamA] || m.teamA;
      const tB = teamLabelMap[m.teamB] || m.teamB;
      return {
        id: `${stageId}-m${i + 1}`,
        stageId,
        round: m.round,
        group: null,
        pool: (m.pool || '').replace('-', '–') || null,
        matchLabel: `Round ${m.round}`,
        bo: m.bo || 1,
        teamA: slugifyTeam(tA),
        teamAName: tA,
        teamB: slugifyTeam(tB),
        teamBName: tB,
        scoreA: m.scoreA,
        scoreB: m.scoreB,
        winnerId: m.winnerId ? slugifyTeam(teamLabelMap[m.winnerId] || m.winnerId) : null,
        maps: (m.mapsList || []).filter((x) => x.finished).map((x) => ({ map: normMapName(x.map), scoreA: x.s1, scoreB: x.s2 })),
        date: m.date || null,
        hltvUrl: m.hltv ? `https://www.hltv.org/matches/${m.hltv}/match` : null,
      };
    });
  const po = raw.playoffs;
  const poList = [
    ...(po.qf || []).map((m) => ({ ...m, label: 'Quarterfinals', r: 1 })),
    ...(po.sf || []).map((m) => ({ ...m, label: 'Semifinals', r: 2 })),
    ...(po.thirdPlace ? [{ ...po.thirdPlace, label: 'Third-Place Decider', r: 3 }] : []),
    ...(po.gf ? [{ ...po.gf, label: 'Grand Final', r: 3 }] : []),
  ].map((m, i) => {
    const tA = teamLabelMap[m.teamA] || m.teamA;
    const tB = teamLabelMap[m.teamB] || m.teamB;
    return {
      id: `playoffs-m${i + 1}`,
      stageId: 'playoffs',
      round: m.r,
      group: null,
      pool: null,
      matchLabel: m.label,
      bo: m.bo || 3,
      teamA: slugifyTeam(tA),
      teamAName: tA,
      teamB: slugifyTeam(tB),
      teamBName: tB,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      winnerId: m.winnerId ? slugifyTeam(teamLabelMap[m.winnerId] || m.winnerId) : null,
      maps: (m.mapsList || []).filter((x) => x.finished).map((x) => ({ map: normMapName(x.map), scoreA: x.s1, scoreB: x.s2 })),
      date: m.date || null,
      hltvUrl: m.hltv ? `https://www.hltv.org/matches/${m.hltv}/match` : null,
    };
  });
  return {
    revisions: raw.revisions,
    stages: [
      { id: 'stage-1', name: 'Stage 1', format: 'swiss', dates: '2026-11-24 – 2026-11-27' },
      { id: 'stage-2', name: 'Stage 2', format: 'swiss', dates: '2026-11-28 – 2026-12-01' },
      { id: 'stage-3', name: 'Stage 3', format: 'swiss', dates: '2026-12-02 – 2026-12-06' },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2026-12-10 – 2026-12-13' },
    ],
    matches: [...mapSwiss(raw.stage1Matches, 'stage-1'), ...mapSwiss(raw.stage2Matches, 'stage-2'), ...mapSwiss(raw.stage3Matches, 'stage-3'), ...poList],
  };
}

// ---------------------------------------------------------------------------
// Complete Verified Catalog Specification (All 25 Official Valve Majors + 2020 RMR)
// ---------------------------------------------------------------------------
const MAJOR_SPECS = [
  {
    slug: 'pgl-major-singapore-2026',
    canonicalPageKey: 'singapore-major',
    name: 'PGL Major Singapore 2026',
    shortName: 'Singapore 2026',
    game: 'CS2',
    era: 'cs2',
    organizer: 'PGL',
    city: 'Singapore',
    country: 'Singapore',
    venue: 'Singapore Indoor Stadium',
    startDate: '2026-11-24',
    endDate: '2026-12-13',
    year: 2026,
    prizePoolUsd: 1250000,
    mvp: 'Danil "molodoy" Golubenko',
    custom: buildSingaporeMatches,
    inGame: {
      hasStickerCapsule: false,
      hasDirectShopStickers: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2026-11-17',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/1849827110421973',
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — The Cobbled Road to Singapore',
        url: 'https://store.steampowered.com/news/app/730/view/1849827110421973',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — Grand Finals Preview',
        url: 'https://store.steampowered.com/news/app/730/view/1851729137123967',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Liquipedia Counter-Strike — PGL Major Singapore 2026 (CC-BY-SA 3.0)',
        url: 'https://liquipedia.net/counterstrike/PGL/2026/Singapore',
        license: 'CC-BY-SA 3.0',
        supports: ['scores_and_eliminations', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      '1win competed under the official broadcast and Valve tournament name THE ONE in Singapore due to local gambling-sponsorship regulations.',
      'Valve did not sell randomized sticker capsules for Singapore 2026; team logos and player autographs were sold directly at fixed prices in the Major Shop.',
      'Third-place decider (G2 Esports 2–1 THE ONE) determined 3rd and 4th place; both teams were eliminated from title contention in the Semifinals.',
    ],
  },
  {
    slug: 'iem-cologne-major-2026',
    name: 'IEM Cologne Major 2026',
    shortName: 'Cologne 2026',
    game: 'CS2',
    era: 'cs2',
    organizer: 'ESL',
    city: 'Cologne',
    country: 'Germany',
    venue: 'Lanxess Arena',
    startDate: '2026-06-02',
    endDate: '2026-06-21',
    year: 2026,
    prizePoolUsd: 1250000,
    file: 'IEM_Cologne_Major_2026.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/IEM_Cologne_Major_2026',
    mode: 'esports',
    stages: [
      { id: 'stage-1', name: 'Stage 1', format: 'swiss', dates: '2026-06-02 – 2026-06-05', rx: /==\s*Stage 1\s*==/i },
      { id: 'stage-2', name: 'Stage 2', format: 'swiss', dates: '2026-06-06 – 2026-06-09', rx: /==\s*Stage 2\s*==/i },
      { id: 'stage-3', name: 'Stage 3', format: 'swiss', dates: '2026-06-11 – 2026-06-14', rx: /==\s*Stage 3\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2026-06-18 – 2026-06-21', rx: /==\s*Playoffs stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: false,
      hasDirectShopStickers: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2026-05-22',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/1833334318570412',
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — IEM Cologne 2026',
        url: 'https://store.steampowered.com/news/app/730/view/1833334318570412',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — Team Falcons’ Finale',
        url: 'https://store.steampowered.com/news/app/730/view/1836506165564136',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'First Valve Major to replace randomized sticker capsules with the direct-purchase Major Shop (Event Series, Champions Autographs, and Ranked Series stickers) and Souvenir-O-Matic crafting.',
    ],
  },
  {
    slug: 'starladder-budapest-major-2025',
    name: 'StarLadder Budapest Major 2025',
    shortName: 'Budapest 2025',
    game: 'CS2',
    era: 'cs2',
    organizer: 'StarLadder',
    city: 'Budapest',
    country: 'Hungary',
    venue: 'MTK Sportpark & MVM Dome',
    startDate: '2025-11-24',
    endDate: '2025-12-14',
    year: 2025,
    prizePoolUsd: 1250000,
    file: 'StarLadder_Budapest_Major_2025.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/StarLadder_Budapest_Major_2025',
    mode: 'esports',
    stages: [
      { id: 'stage-1', name: 'Stage 1', format: 'swiss', dates: '2025-11-24 – 2025-11-27', rx: /==\s*Stage 1\s*==/i },
      { id: 'stage-2', name: 'Stage 2', format: 'swiss', dates: '2025-11-29 – 2025-12-02', rx: /==\s*Stage 2\s*==/i },
      { id: 'stage-3', name: 'Stage 3', format: 'swiss', dates: '2025-12-04 – 2025-12-07', rx: /==\s*Stage 3\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2025-12-11 – 2025-12-14', rx: /==\s*Playoffs stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2025-11-12',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/1816215235365195',
      extras: [
        {
          kind: 'extra',
          title: 'Budapest 2025 Sticker Slabs & Playoff Souvenir Charms',
          detail: 'Introduced removable Sticker Slab weapon charms alongside Budapest Champions Autograph Capsule and Playoff Highlight Souvenir Charms.',
          valveReleaseDate: '2025-11-12',
          valveSourceUrl: 'https://store.steampowered.com/news/app/730/view/1816215235365196',
        },
      ],
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — The StarLadder Budapest Major 2025',
        url: 'https://store.steampowered.com/news/app/730/view/1816215235365195',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — The Year of the Bees',
        url: 'https://store.steampowered.com/news/app/730/view/1819386365092528',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'First Counter-Strike Major Championship to feature a Best-of-Five (Bo5) Grand Final.',
    ],
  },
  {
    slug: 'blast-tv-austin-major-2025',
    name: 'BLAST.tv Austin Major 2025',
    shortName: 'Austin 2025',
    game: 'CS2',
    era: 'cs2',
    organizer: 'BLAST',
    city: 'Austin',
    country: 'United States',
    venue: 'Moody Center',
    startDate: '2025-06-03',
    endDate: '2025-06-22',
    year: 2025,
    prizePoolUsd: 1250000,
    file: 'Blast_Austin_Major_2025.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/Blast_Austin_Major_2025',
    mode: 'en_swiss',
    stages: [
      { id: 'stage-1', name: 'Stage 1', format: 'swiss', dates: '2025-06-03 – 2025-06-06', rx: /==\s*Stage 1\s*==/i },
      { id: 'stage-2', name: 'Stage 2', format: 'swiss', dates: '2025-06-07 – 2025-06-10', rx: /==\s*Stage 2\s*==/i },
      { id: 'stage-3', name: 'Stage 3', format: 'swiss', dates: '2025-06-12 – 2025-06-15', rx: /==\s*Stage 3\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2025-06-19 – 2025-06-22', rx: /==\s*Playoffs stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2025-05-23',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/1800357164422450',
      extras: [
        {
          kind: 'extra',
          title: 'First-Ever Playoff Highlight Souvenir Charms',
          detail: 'Playoff Souvenir Packages debuted attached Souvenir Charms replaying match highlights.',
          valveReleaseDate: '2025-07-02',
          valveSourceUrl: 'https://store.steampowered.com/news/app/730/view/1803527891716519',
        },
      ],
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — BLAST.TV Austin Major 2025',
        url: 'https://store.steampowered.com/news/app/730/view/1800357164422450',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — BLAST.tv Austin Major Champions',
        url: 'https://store.steampowered.com/news/app/730/view/1803527891716519',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'First Counter-Strike Major expanded to 32 teams across three Swiss stages (Stage 1, Stage 2, Stage 3) plus Playoffs.',
    ],
  },
  {
    slug: 'perfect-world-shanghai-major-2024',
    name: 'Perfect World Shanghai Major 2024',
    shortName: 'Shanghai 2024',
    game: 'CS2',
    era: 'cs2',
    organizer: 'Perfect World',
    city: 'Shanghai',
    country: 'China',
    venue: 'Shanghai World Expo Exhibition & Convention Center / SPD Bank Oriental Sports Center',
    startDate: '2024-11-30',
    endDate: '2024-12-15',
    year: 2024,
    prizePoolUsd: 1250000,
    file: 'Perfect_World_Shanghai_Major_2024.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/Perfect_World_Shanghai_Major_2024',
    mode: 'en_swiss',
    stages: [
      { id: 'opening-stage', name: 'Opening Stage', format: 'swiss', dates: '2024-11-30 – 2024-12-03', rx: /==\s*Opening stage\s*==/i },
      { id: 'elimination-stage', name: 'Elimination Stage', format: 'swiss', dates: '2024-12-05 – 2024-12-08', rx: /==\s*Elimination stage\s*==/i },
      { id: 'playoff-stage', name: 'Playoff Stage', format: 'single_elim', dates: '2024-12-12 – 2024-12-15', rx: /==\s*Playoffs stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2024-11-27',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/1784506358992443',
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — Shanghai 2024 Major',
        url: 'https://store.steampowered.com/news/app/730/view/1784506358992443',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — Champions of Shanghai',
        url: 'https://store.steampowered.com/news/app/730/view/1786409468859768',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'pgl-major-copenhagen-2024',
    name: 'PGL Major Copenhagen 2024',
    shortName: 'Copenhagen 2024',
    game: 'CS2',
    era: 'cs2',
    organizer: 'PGL',
    city: 'Copenhagen',
    country: 'Denmark',
    venue: 'Royal Arena',
    startDate: '2024-03-17',
    endDate: '2024-03-31',
    year: 2024,
    prizePoolUsd: 1250000,
    file: 'de_copenhagen_2024.json',
    wikiUrl: 'https://de.wikipedia.org/wiki/PGL_Major:_Kopenhagen_2024',
    mode: 'de_swiss',
    endRx: /==\s*Preisgeldverteilung\s*==/i,
    stages: [
      { id: 'opening-stage', name: 'Opening Stage', format: 'swiss', dates: '2024-03-17 – 2024-03-20', rx: /==\s*Opening-Stage\s*==/i },
      { id: 'elimination-stage', name: 'Elimination Stage', format: 'swiss', dates: '2024-03-21 – 2024-03-24', rx: /==\s*Elimination-Stage\s*==/i },
      { id: 'playoff-stage', name: 'Playoff Stage', format: 'single_elim', dates: '2024-03-28 – 2024-03-31', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2024-03-14',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/7309977427433574998',
    },
    extraSources: [
      {
        name: 'Valve Counter-Strike 2 Official Announcement — PGL Copenhagen 2024',
        url: 'https://store.steampowered.com/news/app/730/view/7309977427433574998',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve Counter-Strike 2 Official Announcement — PGL Copenhagen 2024: Stickers!',
        url: 'https://store.steampowered.com/news/app/730/view/5686430301716254696',
        license: 'Official Publisher Notice',
        supports: ['in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Wikipedia (EN) — PGL Major Copenhagen 2024 (Standings Cross-Check)',
        url: 'https://en.wikipedia.org/wiki/PGL_Major_Copenhagen_2024',
        license: 'CC-BY-SA 4.0',
        supports: ['cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'Inaugural Counter-Strike 2 Major Championship; introduced free Prime Pick’Em picks alongside the paid Viewer Pass.',
    ],
  },
  {
    slug: 'blast-tv-paris-major-2023',
    name: 'BLAST.tv Paris Major 2023',
    shortName: 'Paris 2023',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'BLAST',
    city: 'Paris',
    country: 'France',
    venue: 'Accor Arena',
    startDate: '2023-05-08',
    endDate: '2023-05-21',
    year: 2023,
    prizePoolUsd: 1250000,
    file: 'de_BLAST_tv_Major__Paris_2023.json',
    wikiUrl: 'https://de.wikipedia.org/wiki/BLAST.tv_Major:_Paris_2023',
    mode: 'de_swiss',
    endRx: /==\s*Preisgeldverteilung\s*==/i,
    stages: [
      { id: 'challengers-stage', name: 'Challengers Stage', format: 'swiss', dates: '2023-05-08 – 2023-05-11', rx: /==\s*Challengers-Stage\s*==/i },
      { id: 'legends-stage', name: 'Legends Stage', format: 'swiss', dates: '2023-05-13 – 2023-05-16', rx: /==\s*Legends-Stage\s*==/i },
      { id: 'champions-stage', name: 'Champions Stage', format: 'single_elim', dates: '2023-05-18 – 2023-05-21', rx: /==\s*Champions-Stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2023-05-05',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/5138087875081246097',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Official Announcement — The Paris 2023 Major',
        url: 'https://store.steampowered.com/news/app/730/view/5138087875081246097',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve CS:GO Official Announcement — Team Vitality - Major Champions!',
        url: 'https://store.steampowered.com/news/app/730/view/5151601211224048072',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['Final Counter-Strike: Global Offensive Major Championship before the transition to Counter-Strike 2.'],
  },
  {
    slug: 'iem-rio-major-2022',
    name: 'IEM Rio Major 2022',
    shortName: 'Rio 2022',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'ESL',
    city: 'Rio de Janeiro',
    country: 'Brazil',
    venue: 'Riocentro & Jeunesse Arena',
    startDate: '2022-10-31',
    endDate: '2022-11-13',
    year: 2022,
    prizePoolUsd: 1250000,
    file: 'de_IEM_Major__Rio_2022.json',
    wikiUrl: 'https://de.wikipedia.org/wiki/IEM_Major:_Rio_2022',
    mode: 'de_swiss',
    endRx: /==\s*Preisgeldverteilung\s*==/i,
    stages: [
      { id: 'challengers-stage', name: 'Challengers Stage', format: 'swiss', dates: '2022-10-31 – 2022-11-03', rx: /==\s*Challengers-Stage\s*==/i },
      { id: 'legends-stage', name: 'Legends Stage', format: 'swiss', dates: '2022-11-05 – 2022-11-08', rx: /==\s*Legends-Stage\s*==/i },
      { id: 'champions-stage', name: 'Champions Stage', format: 'single_elim', dates: '2022-11-10 – 2022-11-13', rx: /==\s*Champions-Stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2022-10-21',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/4714731755417443101',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Official Announcement — 2022 IEM Rio Major items are now available',
        url: 'https://store.steampowered.com/news/app/730/view/4714731755417443101',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'pgl-major-antwerp-2022',
    name: 'PGL Major Antwerp 2022',
    shortName: 'Antwerp 2022',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'PGL',
    city: 'Antwerp',
    country: 'Belgium',
    venue: 'Antwerps Sportpaleis',
    startDate: '2022-05-09',
    endDate: '2022-05-22',
    year: 2022,
    prizePoolUsd: 1000000,
    file: 'PGL_Major_Antwerp_2022.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/PGL_Major_Antwerp_2022',
    mode: 'en_swiss',
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2022-05-09 – 2022-05-12', rx: /==\s*New Challengers Stage\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2022-05-14 – 2022-05-17', rx: /==\s*New Legends Stage\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2022-05-19 – 2022-05-22', rx: /==\s*New Champions Stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2022-05-03',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/4292505348841601752',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Official Announcement — PGL Antwerp 2022 Champions!',
        url: 'https://store.steampowered.com/news/app/730/view/4292505348841601752',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'pgl-major-stockholm-2021',
    name: 'PGL Major Stockholm 2021',
    shortName: 'Stockholm 2021',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'PGL',
    city: 'Stockholm',
    country: 'Sweden',
    venue: 'Avicii Arena',
    startDate: '2021-10-26',
    endDate: '2021-11-07',
    year: 2021,
    prizePoolUsd: 2000000,
    file: 'de_stockholm_2021.json',
    wikiUrl: 'https://de.wikipedia.org/wiki/PGL_Major:_Stockholm_2021',
    mode: 'de_swiss',
    endRx: /==\s*Preisgeldverteilung\s*==/i,
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2021-10-26 – 2021-10-29', rx: /==\s*Challengers Stage\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2021-10-30 – 2021-11-02', rx: /==\s*Legends Stage\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2021-11-04 – 2021-11-07', file: 'PGL_Major_Stockholm_2021.json', rx: /==\s*New Champions Stage\s*==/i, endRx: /==\s*Final standings\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2021-10-21',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/4103335143107243030',
      extras: [
        {
          kind: 'extra',
          title: 'Stockholm 2021 Team Patches',
          detail: 'Introduced official Major Team Patch Packs alongside Team Sticker Capsules and Playoff/Champions Autograph Capsules.',
          valveReleaseDate: '2021-10-21',
          valveSourceUrl: 'https://store.steampowered.com/news/app/730/view/4103335143107243030',
        },
      ],
    },
    extraSources: [
      {
        name: 'Valve CS:GO Official Announcement — The Major is Back',
        url: 'https://store.steampowered.com/news/app/730/view/4103335143107243030',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Valve CS:GO Official Announcement — PGL Stockholm 2021 Champions!',
        url: 'https://store.steampowered.com/news/app/730/view/4186653626163191931',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Wikipedia (EN) — PGL Major Stockholm 2021 (Playoffs Cross-Check)',
        url: 'https://en.wikipedia.org/wiki/PGL_Major_Stockholm_2021',
        license: 'CC-BY-SA 4.0',
        supports: ['scores_and_eliminations', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'starladder-berlin-major-2019',
    name: 'StarLadder Berlin Major 2019',
    shortName: 'Berlin 2019',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'StarLadder',
    city: 'Berlin',
    country: 'Germany',
    venue: 'Verti Music Hall & Mercedes-Benz Arena',
    startDate: '2019-08-23',
    endDate: '2019-09-08',
    year: 2019,
    prizePoolUsd: 1000000,
    file: 'de_berlin_2019.json',
    wikiUrl: 'https://de.wikipedia.org/wiki/StarLadder_Major:_Berlin_2019',
    mode: 'de_swiss',
    endRx: /==\s*Preisgeldverteilung\s*==/i,
    opts: { preserveMousesports: true },
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2019-08-23 – 2019-08-26', rx: /==\s*Challengers Stage-Teilnehmer\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2019-08-28 – 2019-09-01', rx: /==\s*Legends Stage-Teilnehmer\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2019-09-05 – 2019-09-08', file: 'StarLadder_Major__Berlin_2019.json', rx: /==\s*New Champions stage\s*==/i, endRx: /==\s*Final standings\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2019-08-14',
      valveUrl: 'https://blog.counter-strike.net/index.php/2019/08/25190/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Berlin 2019 Viewer Pass & Stickers',
        url: 'https://blog.counter-strike.net/index.php/2019/08/25190/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Wikipedia (EN) — StarLadder Major: Berlin 2019 (Playoffs Cross-Check)',
        url: 'https://en.wikipedia.org/wiki/StarLadder_Major:_Berlin_2019',
        license: 'CC-BY-SA 4.0',
        supports: ['scores_and_eliminations', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'iem-katowice-major-2019',
    name: 'IEM Katowice Major 2019',
    shortName: 'Katowice 2019',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'ESL',
    city: 'Katowice',
    country: 'Poland',
    venue: 'ESL Arena, ICC & Spodek Arena',
    startDate: '2019-02-13',
    endDate: '2019-03-03',
    year: 2019,
    prizePoolUsd: 1000000,
    file: 'IEM_Katowice_Major_2019.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/IEM_Katowice_Major_2019',
    mode: 'cross_swiss',
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2019-02-13 – 2019-02-17', rx: /==\s*New Challengers stage\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2019-02-20 – 2019-02-24', rx: /==\s*New Legends stage\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2019-02-28 – 2019-03-03', rx: /==\s*New Champions stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: true,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2019-02-06',
      valveUrl: 'https://blog.counter-strike.net/index.php/2019/02/22937/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Katowice 2019 Viewer Pass Debut',
        url: 'https://blog.counter-strike.net/index.php/2019/02/22937/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major to introduce the paid Viewer Pass and upgradable Event Coin.'],
  },
  {
    slug: 'faceit-major-london-2018',
    name: 'FACEIT Major: London 2018',
    shortName: 'London 2018',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'FACEIT',
    city: 'London',
    country: 'United Kingdom',
    venue: 'Twickenham Stadium & SSE Arena, Wembley',
    startDate: '2018-09-05',
    endDate: '2018-09-23',
    year: 2018,
    prizePoolUsd: 1000000,
    file: 'FACEIT_Major__London_2018.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/FACEIT_Major:_London_2018',
    mode: 'cross_swiss',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2018-09-05 – 2018-09-09', rx: /==\s*New Challengers stage\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2018-09-12 – 2018-09-16', rx: /==\s*New Legends stage\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2018-09-20 – 2018-09-23', rx: /==\s*New Champions stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2018-08-29',
      valveUrl: 'https://blog.counter-strike.net/index.php/2018/08/20917/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — London 2018 Stickers & Pick’Em Challenge',
        url: 'https://blog.counter-strike.net/index.php/2018/08/20917/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'eleague-major-boston-2018',
    name: 'ELEAGUE Major: Boston 2018',
    shortName: 'Boston 2018',
    game: 'CS:GO',
    era: 'csgo-modern',
    organizer: 'ELEAGUE',
    city: 'Atlanta & Boston',
    country: 'United States',
    venue: 'ELEAGUE Arena & Agganis Arena',
    startDate: '2018-01-12',
    endDate: '2018-01-28',
    year: 2018,
    prizePoolUsd: 1000000,
    file: 'ELEAGUE_Major__Boston_2018.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ELEAGUE_Major:_Boston_2018',
    mode: 'cross_swiss',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'new-challengers-stage', name: 'New Challengers Stage', format: 'swiss', dates: '2018-01-12 – 2018-01-15', rx: /==\s*New Challengers stage\s*==/i },
      { id: 'new-legends-stage', name: 'New Legends Stage', format: 'swiss', dates: '2018-01-19 – 2018-01-22', rx: /==\s*New Legends stage\s*==/i },
      { id: 'new-champions-stage', name: 'New Champions Stage', format: 'single_elim', dates: '2018-01-26 – 2018-01-28', rx: /==\s*New Champions stage\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2017-12-19',
      valveUrl: 'https://blog.counter-strike.net/index.php/2017/12/19801/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Boston 2018 Team & Autograph Stickers',
        url: 'https://blog.counter-strike.net/index.php/2017/12/19801/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'First 24-team Major integrating the former Offline Qualifier as the New Challengers Stage. After 100 Thieves withdrew due to visa issues, Team Liquid won the 9th-place decider among 2–3 Challengers teams to advance to the New Legends Stage.',
    ],
  },
  {
    slug: 'pgl-major-krakow-2017',
    name: 'PGL Major Kraków 2017',
    shortName: 'Kraków 2017',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'PGL',
    city: 'Kraków',
    country: 'Poland',
    venue: 'TAURON Arena Kraków',
    startDate: '2017-07-16',
    endDate: '2017-07-23',
    year: 2017,
    prizePoolUsd: 1000000,
    file: 'PGL_Major__Krak_w_2017.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/PGL_Major:_Krak%C3%B3w_2017',
    mode: 'cross_swiss',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'swiss', dates: '2017-07-16 – 2017-07-19', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2017-07-21 – 2017-07-23', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2017-07-07',
      valveUrl: 'https://blog.counter-strike.net/index.php/2017/07/19015/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Kraków 2017 Stickers, Graffiti & Pick’Em',
        url: 'https://blog.counter-strike.net/index.php/2017/07/19015/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'eleague-major-atlanta-2017',
    name: 'ELEAGUE Major: Atlanta 2017',
    shortName: 'Atlanta 2017',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ELEAGUE',
    city: 'Atlanta',
    country: 'United States',
    venue: 'ELEAGUE Arena & Fox Theatre',
    startDate: '2017-01-22',
    endDate: '2017-01-29',
    year: 2017,
    prizePoolUsd: 1000000,
    file: 'ELEAGUE_Major_2017.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ELEAGUE_Major_2017',
    mode: 'cross_swiss',
    opts: { preserveMousesports: true, preserveGambitGaming: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'swiss', dates: '2017-01-22 – 2017-01-25', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2017-01-27 – 2017-01-29', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2017-01-12',
      valveUrl: 'https://blog.counter-strike.net/index.php/2017/01/17580/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Atlanta 2017 Team Stickers, Graffiti & Pick’Em',
        url: 'https://blog.counter-strike.net/index.php/2017/01/17580/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major to use the 16-team Swiss Group Stage format.'],
  },
  {
    slug: 'esl-one-cologne-2016',
    name: 'ESL One: Cologne 2016',
    shortName: 'Cologne 2016',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ESL',
    city: 'Cologne',
    country: 'Germany',
    venue: 'Lanxess Arena',
    startDate: '2016-07-05',
    endDate: '2016-07-10',
    year: 2016,
    prizePoolUsd: 1000000,
    file: 'ESL_One_Cologne_2016.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ESL_One_Cologne_2016',
    mode: 'gsl',
    opts: { preserveMousesports: true, preserveGambitGaming: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2016-07-05 – 2016-07-07', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2016-07-08 – 2016-07-10', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2016-06-24',
      valveUrl: 'https://blog.counter-strike.net/index.php/2016/06/14908/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Cologne 2016 Team & Autograph Stickers',
        url: 'https://blog.counter-strike.net/index.php/2016/06/14908/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'mlg-major-championship-columbus-2016',
    name: 'MLG Major Championship: Columbus 2016',
    shortName: 'Columbus 2016',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'MLG',
    city: 'Columbus',
    country: 'United States',
    venue: 'MLG Arena & Nationwide Arena',
    startDate: '2016-03-29',
    endDate: '2016-04-03',
    year: 2016,
    prizePoolUsd: 1000000,
    file: 'MLG_Major_Championship__Columbus.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/MLG_Major_Championship:_Columbus',
    mode: 'gsl',
    opts: { preserveMousesports: true, preserveGambitGaming: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2016-03-29 – 2016-03-31', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2016-04-01 – 2016-04-03', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2016-03-17',
      valveUrl: 'https://blog.counter-strike.net/index.php/2016/03/13825/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — MLG Columbus 2016 Stickers & Pick’Em',
        url: 'https://blog.counter-strike.net/index.php/2016/03/13825/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major with a $1,000,000 prize pool and first Major hosted in North America.'],
  },
  {
    slug: 'dreamhack-open-cluj-napoca-2015',
    name: 'DreamHack Open Cluj-Napoca 2015',
    shortName: 'Cluj-Napoca 2015',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'DreamHack',
    city: 'Cluj-Napoca',
    country: 'Romania',
    venue: 'Sala Polivalentă',
    startDate: '2015-10-28',
    endDate: '2015-11-01',
    year: 2015,
    prizePoolUsd: 250000,
    file: 'DreamHack_Open_Cluj-Napoca_2015.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/DreamHack_Open_Cluj-Napoca_2015',
    mode: 'gsl',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2015-10-28 – 2015-10-30', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2015-10-31 – 2015-11-01', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2015-10-20',
      valveUrl: 'https://blog.counter-strike.net/index.php/2015/10/12796/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Cluj-Napoca 2015 Team & Autograph Stickers',
        url: 'https://blog.counter-strike.net/index.php/2015/10/12796/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'esl-one-cologne-2015',
    name: 'ESL One: Cologne 2015',
    shortName: 'Cologne 2015',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ESL',
    city: 'Cologne',
    country: 'Germany',
    venue: 'Lanxess Arena',
    startDate: '2015-08-20',
    endDate: '2015-08-23',
    year: 2015,
    prizePoolUsd: 250000,
    file: 'ESL_One_Cologne_2015.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ESL_One_Cologne_2015',
    mode: 'gsl',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'group-stage-1', name: 'Group Stage 1', format: 'gsl', eliminatesTeams: false, dates: '2015-08-20', rx: /==\s*Group stage 1\s*==/i },
      { id: 'group-stage-2', name: 'Group Stage 2', format: 'gsl', eliminationLossThreshold: 1, dates: '2015-08-21', rx: /==\s*Group stage 2\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2015-08-22 – 2015-08-23', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2015-08-14',
      valveUrl: 'https://blog.counter-strike.net/index.php/2015/08/12292/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Cologne 2015 Player Autographs Debut',
        url: 'https://blog.counter-strike.net/index.php/2015/08/12292/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major to introduce Player Autograph Sticker Capsules; used a two-phase re-drawn group stage (Group Stage 1 & Group Stage 2).'],
  },
  {
    slug: 'esl-one-katowice-2015',
    name: 'ESL One: Katowice 2015',
    shortName: 'Katowice 2015',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ESL',
    city: 'Katowice',
    country: 'Poland',
    venue: 'Spodek Arena',
    startDate: '2015-03-12',
    endDate: '2015-03-15',
    year: 2015,
    prizePoolUsd: 250000,
    file: 'ESL_One_Katowice_2015.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ESL_One_Katowice_2015',
    mode: 'gsl',
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2015-03-12', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2015-03-13 – 2015-03-15', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2015-02-26',
      valveUrl: 'https://blog.counter-strike.net/index.php/2015/02/11460/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — Katowice 2015 Stickers & Pick’Em Challenge',
        url: 'https://blog.counter-strike.net/index.php/2015/02/11460/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [],
  },
  {
    slug: 'dreamhack-winter-2014',
    name: 'DreamHack Winter 2014',
    shortName: 'DreamHack Winter 2014',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'DreamHack',
    city: 'Jönköping',
    country: 'Sweden',
    venue: 'Elmia Convention Center',
    startDate: '2014-11-27',
    endDate: '2014-11-29',
    year: 2014,
    prizePoolUsd: 250000,
    file: 'DreamHack_Winter_2014.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/DreamHack_Winter_2014',
    mode: 'gsl',
    opts: { forfeitWinners: { 'fnatic|team-ldlc': 'team-ldlc', 'team-ldlc|fnatic': 'team-ldlc' } },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2014-11-27', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2014-11-28 – 2014-11-29', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2014-11-21',
      valveUrl: 'https://blog.counter-strike.net/index.php/2014/11/10886/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — DreamHack 2014 Stickers & Pick’Em Challenge',
        url: 'https://blog.counter-strike.net/index.php/2014/11/10886/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['In the Quarterfinals against Team LDLC, Fnatic forfeited the match prior to the ordered Overpass replay following the boost controversy, advancing Team LDLC.'],
  },
  {
    slug: 'esl-one-cologne-2014',
    name: 'ESL One: Cologne 2014',
    shortName: 'Cologne 2014',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ESL',
    city: 'Cologne',
    country: 'Germany',
    venue: 'Koelnmesse (Gamescom)',
    startDate: '2014-08-14',
    endDate: '2014-08-17',
    year: 2014,
    prizePoolUsd: 250000,
    file: 'ESL_One_Cologne_2014.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/ESL_One_Cologne_2014',
    mode: 'gsl',
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2014-08-14 – 2014-08-15', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2014-08-16 – 2014-08-17', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: true,
      hasSouvenir: true,
      valveDate: '2014-08-04',
      valveUrl: 'https://blog.counter-strike.net/index.php/2014/08/10025/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — ESL One Cologne 2014 Pick’Em Challenge Debut',
        url: 'https://blog.counter-strike.net/index.php/2014/08/10025/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major to introduce the in-game Pick’Em Challenge.'],
  },
  {
    slug: 'ems-one-katowice-2014',
    name: 'EMS One Katowice 2014',
    shortName: 'Katowice 2014',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'ESL',
    city: 'Katowice',
    country: 'Poland',
    venue: 'Spodek Arena',
    startDate: '2014-03-13',
    endDate: '2014-03-16',
    year: 2014,
    prizePoolUsd: 250000,
    file: 'EMS_One_Katowice_2014.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/EMS_One_Katowice_2014',
    mode: 'gsl',
    opts: { preserveMousesports: true },
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2014-03-13 – 2014-03-14', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2014-03-14 – 2014-03-16', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: true,
      hasViewerPass: false,
      hasPickEm: false,
      hasSouvenir: true,
      valveDate: '2014-03-06',
      valveUrl: 'https://store.steampowered.com/news/app/730/view/3819571008275480443',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Update — EMS One Katowice 2014 Sticker Capsules Debut',
        url: 'https://store.steampowered.com/news/app/730/view/3819571008275480443',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['First Valve Major to introduce purchasable Team Sticker Capsules (Legends & Challengers). No Pick’Em Challenge existed yet.'],
  },
  {
    slug: 'dreamhack-winter-2013',
    name: 'DreamHack Winter 2013',
    shortName: 'DreamHack Winter 2013',
    game: 'CS:GO',
    era: 'csgo-classic',
    organizer: 'DreamHack',
    city: 'Jönköping',
    country: 'Sweden',
    venue: 'Elmia Convention Center',
    startDate: '2013-11-28',
    endDate: '2013-11-30',
    year: 2013,
    prizePoolUsd: 250000,
    file: 'DreamHack_Winter_2013.json',
    wikiUrl: 'https://en.wikipedia.org/wiki/DreamHack_Winter_2013',
    mode: 'gsl',
    stages: [
      { id: 'group-stage', name: 'Group Stage', format: 'gsl', dates: '2013-11-28 – 2013-11-29', rx: /==\s*Group stage\s*==/i },
      { id: 'playoffs', name: 'Playoffs', format: 'single_elim', dates: '2013-11-28 – 2013-11-30', rx: /==\s*Playoffs\s*==/i },
    ],
    inGame: {
      hasStickerCapsule: false,
      hasViewerPass: false,
      hasPickEm: false,
      hasSouvenir: true,
      valveDate: '2013-11-27',
      valveUrl: 'https://blog.counter-strike.net/index.php/2013/11/8199/',
    },
    extraSources: [
      {
        name: 'Valve CS:GO Blog — DreamHack Winter 2013 Souvenir Packages Debut',
        url: 'https://blog.counter-strike.net/index.php/2013/11/8199/',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: ['Inaugural Valve-sponsored CS:GO Major Championship. Featured Souvenir Packages only (no team sticker capsules, Pick’Em, or Viewer Pass).'],
  },
];

// Official Valve Non-Major In-Game Content Event: 2020 Regional Major Rankings (2020 RMR)
function build2020RmrEvent() {
  const legends = ['Team Vitality', 'HEROIC', 'Ninjas in Pyjamas', 'Team Spirit', 'Natus Vincere', 'Evil Geniuses', '100 Thieves', 'FURIA'];
  const challengers = ['Astralis', 'BIG', 'Fnatic', 'G2 Esports', 'OG', 'GODSENT', 'Team Liquid', 'Nemiga Gaming'];
  const contenders = ['FaZe Clan', 'North', 'Virtus.pro', 'ESPADA', 'Gen.G', 'BOOM Esports', 'Renegades', 'TYLOO'];
  const teams = [
    ...legends.map((name) => ({ id: slugifyTeam(name), name, entryStageId: 'rmr-2020-standings', outcome: 'qualified_tier', tierLabel: 'Legends Capsule', eliminatedStageId: null })),
    ...challengers.map((name) => ({ id: slugifyTeam(name), name, entryStageId: 'rmr-2020-standings', outcome: 'qualified_tier', tierLabel: 'Challengers Capsule', eliminatedStageId: null })),
    ...contenders.map((name) => ({ id: slugifyTeam(name), name, entryStageId: 'rmr-2020-standings', outcome: 'qualified_tier', tierLabel: 'Contenders Capsule', eliminatedStageId: null })),
  ];

  return {
    event: {
      slug: '2020-rmr',
      canonicalPageKey: 'tournaments',
      name: '2020 CS:GO Regional Major Rankings (2020 RMR)',
      shortName: '2020 RMR',
      game: 'CS:GO',
      era: 'csgo-modern',
      isMajor: false,
      eventType: 'valve_in_game_event',
      organizer: 'Valve Regional Major Rankings Circuit',
      city: 'Regional (6 Regions)',
      country: 'Global / Online',
      venue: 'Six Regional Online RMR Circuits',
      startDate: '2020-04-22',
      endDate: '2020-10-25',
      year: 2020,
      prizePoolUsd: null,
      teamCount: 24,
      status: 'completed',
      championId: null,
      championName: null,
      runnerUpId: null,
      runnerUpName: null,
      finalSeriesScore: null,
      finalMaps: null,
      thirdPlaceWinnerId: null,
      thirdPlaceScore: null,
      mvp: null,
      coverImage: '/assets/editorial/tournaments/era-csgo-modern.webp',
      coverThumb: '/assets/editorial/tournaments/era-csgo-modern-sm.webp',
      lastVerifiedAt: VERIFIED_AT,
    },
    stages: [
      {
        id: 'rmr-2020-standings',
        name: '2020 Regional Major Rankings (Legends / Challengers / Contenders)',
        format: 'regional_rmr',
        dates: '2020-04-22 – 2020-10-25',
        teamCount: 24,
        advancingCount: 24,
        eliminatedCount: 0,
        summaryNote: 'Because ESL One Rio 2020 was cancelled due to COVID-19, no single LAN Major or Major champion was crowned in 2020. Valve honored the top 24 teams across the six regional ranking circuits (Europe, CIS, North America, South America, Asia, Oceania) with official 2020 RMR Sticker Capsules on January 27, 2021.',
      },
    ],
    teams,
    matches: [],
    eliminations: [],
    inGameItems: {
      hasStickerCapsule: true,
      hasDirectShopStickers: false,
      hasViewerPass: false,
      hasPickEm: false,
      hasSouvenir: false,
      availabilityNoteKey: 'historical_unverified',
      items: [
        {
          kind: 'sticker_capsule',
          title: '2020 RMR Legends, Challengers & Contenders Sticker Capsules',
          detail: 'Official Valve team sticker capsules (Paper, Holo, Foil, Gold) released on January 27, 2021 for the 24 teams that earned Fall 2020 Major invitation status; 50% of proceeds went directly to teams. No Viewer Pass, Pick’Em, or Souvenir Packages were issued.',
          valveReleaseDate: '2021-01-27',
          valveSourceUrl: 'https://store.steampowered.com/news/app/730/view/4050393736336158349',
        },
      ],
    },
    sources: [
      {
        name: 'Valve CS:GO Official Announcement — 2021 RMR Update (2020 RMR Sticker Capsules)',
        url: 'https://store.steampowered.com/news/app/730/view/4050393736336158349',
        license: 'Official Publisher Notice',
        supports: ['official_status', 'in_game_items'],
        verifiedAt: VERIFIED_AT,
      },
      {
        name: 'Counter-Strike Official Blog — 2020 RMR Final Standings',
        url: 'https://blog.counter-strike.net/index.php/2020-eu-rmr-standings/',
        license: 'Official Publisher Notice',
        supports: ['scores_and_eliminations', 'cross_check'],
        verifiedAt: VERIFIED_AT,
      },
    ],
    notes: [
      'Non-Major Valve in-game content program: ESL One Rio 2020 was cancelled, so this event has no single tournament champion or single knockout bracket.',
      'Included specifically because Valve released official tournament-linked 2020 RMR Sticker Capsules directly tied to the 2020 regional qualification standings.',
    ],
  };
}

// ---------------------------------------------------------------------------
// Execute build & write normalized per-event JSON files + index manifest
// ---------------------------------------------------------------------------
function loadWiki(fn) {
  return JSON.parse(fs.readFileSync(path.join(WIKI_CACHE, fn), 'utf8'));
}

const manifest = [];
let builtPerfect = 0;
const issues = [];

for (const sp of MAJOR_SPECS) {
  let stages, rawMatches, wikiMeta = null;
  if (sp.custom) {
    ({ stages, matches: rawMatches } = sp.custom());
  } else {
    wikiMeta = loadWiki(sp.file);
    stages = sp.stages.map(({ id, name, format, dates, eliminatesTeams, eliminationLossThreshold }) => ({
      id,
      name,
      format,
      dates,
      ...(eliminatesTeams === false ? { eliminatesTeams: false } : {}),
      ...(eliminationLossThreshold ? { eliminationLossThreshold } : {}),
    }));
    rawMatches = [];
    for (let i = 0; i < sp.stages.length; i++) {
      const st = sp.stages[i];
      const stageWiki = st.file ? loadWiki(st.file) : wikiMeta;
      const nextRxs = st.endRx
        ? [st.endRx]
        : i + 1 < sp.stages.length && !st.file
          ? [sp.stages[i + 1].rx]
          : [sp.endRx || /==\s*Final standings\s*==/i];
      const sec = getSection(stageWiki.wikitext, st.rx, nextRxs);
      if (sp.mode === 'esports') rawMatches.push(...parseEsportsMatchSection(sec, st.id, st.format, sp.opts));
      else if (st.format === 'single_elim') rawMatches.push(...parsePlayoffsBracket(sec, st.id, sp.opts));
      else if (sp.mode === 'en_swiss') rawMatches.push(...parseEnWikiSwissTable(sec, st.id, sp.opts));
      else if (sp.mode === 'de_swiss') rawMatches.push(...parseDeWikiSwissSection(sec, st.id, sp.opts));
      else if (sp.mode === 'cross_swiss') rawMatches.push(...parseSwissCrossTable(sec, st.id, sp.opts));
      else if (sp.mode === 'gsl') rawMatches.push(...parseClassicGslGroups(sec, st.id, sp.opts));
    }
  }

  const { teams, matches, eliminations } = deriveArchiveStructures(stages, rawMatches, sp.opts);
  const champEl = eliminations.find((e) => e.outcome === 'champion');
  const ruEl = eliminations.find((e) => e.outcome === 'runner_up');
  const gfMatch = matches.find((m) => m.matchLabel === 'Grand Final');
  const tpMatch = matches.find((m) => m.matchLabel === 'Third-Place Decider');
  const teamMap = new Map(teams.map((t) => [t.id, t]));

  const elimIds = new Set(eliminations.map((e) => e.teamId));
  const missingTeams = teams.filter((t) => !elimIds.has(t.id)).map((t) => t.id);
  const dupCount = eliminations.length - elimIds.size;

  const isClean = missingTeams.length === 0 && dupCount === 0 && Boolean(champEl) && Boolean(gfMatch);
  if (!isClean) {
    issues.push({ slug: sp.slug, teams: teams.length, matches: matches.length, elims: eliminations.length, missingTeams, dupCount });
  } else {
    builtPerfect++;
  }

  const coverBase = sp.era === 'cs2' ? 'era-cs2' : sp.era === 'csgo-modern' ? 'era-csgo-modern' : 'era-csgo-classic';
  const sources = [
    ...(sp.extraSources || []),
    ...(sp.wikiUrl
      ? [
          {
            name: `Wikipedia — ${sp.name} (rev ${wikiMeta?.revid || 'verified'})`,
            url: sp.wikiUrl,
            revid: wikiMeta?.revid || null,
            license: 'CC-BY-SA 4.0',
            supports: ['scores_and_eliminations'],
            verifiedAt: VERIFIED_AT,
          },
        ]
      : []),
  ];

  const finalMapsStr =
    gfMatch && gfMatch.maps?.length
      ? gfMatch.maps.map((mp) => `${mp.map} ${mp.scoreA}–${mp.scoreB}`).join(', ')
      : null;

  const payload = {
    event: {
      slug: sp.slug,
      canonicalPageKey: sp.canonicalPageKey || 'tournaments',
      name: sp.name,
      shortName: sp.shortName,
      game: sp.game,
      era: sp.era,
      isMajor: true,
      eventType: 'valve_major',
      organizer: sp.organizer,
      city: sp.city,
      country: sp.country,
      venue: sp.venue,
      startDate: sp.startDate,
      endDate: sp.endDate,
      year: sp.year,
      prizePoolUsd: sp.prizePoolUsd,
      teamCount: teams.length,
      status: 'completed',
      championId: champEl?.teamId || null,
      championName: champEl ? teamMap.get(champEl.teamId)?.name || null : null,
      runnerUpId: ruEl?.teamId || null,
      runnerUpName: ruEl ? teamMap.get(ruEl.teamId)?.name || null : null,
      finalSeriesScore: champEl?.seriesScore || null,
      finalMaps: finalMapsStr,
      thirdPlaceWinnerId: tpMatch?.winnerId || null,
      thirdPlaceWinnerName: tpMatch?.winnerId ? teamMap.get(tpMatch.winnerId)?.name || null : null,
      thirdPlaceScore: tpMatch
        ? tpMatch.winnerId === tpMatch.teamA
          ? `${tpMatch.scoreA}–${tpMatch.scoreB}`
          : `${tpMatch.scoreB}–${tpMatch.scoreA}`
        : null,
      mvp: sp.mvp || null,
      coverImage: `/assets/editorial/tournaments/${coverBase}.webp`,
      coverThumb: `/assets/editorial/tournaments/${coverBase}-sm.webp`,
      lastVerifiedAt: VERIFIED_AT,
    },
    stages: stages.map(({ eliminatesTeams, eliminationLossThreshold, ...s }) => s),
    teams,
    matches,
    eliminations,
    inGameItems: makeMajorInGameItems({ slug: sp.slug, shortName: sp.shortName, year: sp.year, ...sp.inGame }),
    sources,
    notes: sp.notes || [],
  };

  fs.writeFileSync(path.join(OUT_DIR, `${sp.slug}.json`), JSON.stringify(payload, null, 2) + '\n', 'utf8');
  manifest.push({
    slug: payload.event.slug,
    canonicalPageKey: payload.event.canonicalPageKey,
    name: payload.event.name,
    shortName: payload.event.shortName,
    game: payload.event.game,
    era: payload.event.era,
    isMajor: payload.event.isMajor,
    eventType: payload.event.eventType,
    organizer: payload.event.organizer,
    city: payload.event.city,
    country: payload.event.country,
    venue: payload.event.venue,
    startDate: payload.event.startDate,
    endDate: payload.event.endDate,
    year: payload.event.year,
    prizePoolUsd: payload.event.prizePoolUsd,
    teamCount: payload.event.teamCount,
    matchCount: payload.matches.length,
    stageCount: payload.stages.length,
    championId: payload.event.championId,
    championName: payload.event.championName,
    runnerUpName: payload.event.runnerUpName,
    finalSeriesScore: payload.event.finalSeriesScore,
    coverImage: payload.event.coverImage,
    coverThumb: payload.event.coverThumb,
    lastVerifiedAt: payload.event.lastVerifiedAt,
    inGameFlags: {
      stickerCapsule: payload.inGameItems.hasStickerCapsule,
      directShopStickers: payload.inGameItems.hasDirectShopStickers,
      viewerPass: payload.inGameItems.hasViewerPass,
      pickEm: payload.inGameItems.hasPickEm,
      souvenir: payload.inGameItems.hasSouvenir,
    },
  });
}

// Add 2020 RMR (Valve Non-Major In-Game Content Program)
const rmr2020 = build2020RmrEvent();
fs.writeFileSync(path.join(OUT_DIR, '2020-rmr.json'), JSON.stringify(rmr2020, null, 2) + '\n', 'utf8');
manifest.push({
  slug: rmr2020.event.slug,
  canonicalPageKey: rmr2020.event.canonicalPageKey,
  name: rmr2020.event.name,
  shortName: rmr2020.event.shortName,
  game: rmr2020.event.game,
  era: rmr2020.event.era,
  isMajor: false,
  eventType: rmr2020.event.eventType,
  organizer: rmr2020.event.organizer,
  city: rmr2020.event.city,
  country: rmr2020.event.country,
  venue: rmr2020.event.venue,
  startDate: rmr2020.event.startDate,
  endDate: rmr2020.event.endDate,
  year: rmr2020.event.year,
  prizePoolUsd: null,
  teamCount: rmr2020.event.teamCount,
  matchCount: 0,
  stageCount: 1,
  championId: null,
  championName: null,
  runnerUpName: null,
  finalSeriesScore: null,
  coverImage: rmr2020.event.coverImage,
  coverThumb: rmr2020.event.coverThumb,
  lastVerifiedAt: rmr2020.event.lastVerifiedAt,
  inGameFlags: {
    stickerCapsule: true,
    directShopStickers: false,
    viewerPass: false,
    pickEm: false,
    souvenir: false,
  },
});

// Sort manifest newest first by endDate descending
manifest.sort((a, b) => b.endDate.localeCompare(a.endDate));
fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log(`Built ${manifest.length} events (${builtPerfect}/${MAJOR_SPECS.length} Majors 100% clean + 1 Valve 2020 RMR).`);
if (issues.length > 0) {
  console.log('ISSUES:', JSON.stringify(issues, null, 2));
}
