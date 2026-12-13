/**
 * Read-only "Tahminlerim / My Saved Picks" archive viewer for PGL Major Singapore 2026.
 *
 * Strictly read-only:
 *  - Reads localStorage['cs2studio_singapore2026_v1'] if present; NEVER writes, modifies, or deletes user data.
 *  - Issues ZERO network requests.
 *  - Compares saved Stage 1, Stage 2, Stage 3, and Playoff picks against the frozen official results.
 */

import {
  PLAYOFFS_OFFICIAL,
  SINGAPORE_TEAMS,
  STAGE_1_OFFICIAL_MATCHES,
  STAGE_1_TEAMS,
  STAGE_2_OFFICIAL_MATCHES,
  STAGE_2_TEAMS,
  STAGE_3_OFFICIAL_MATCHES,
  STAGE_3_TEAMS,
} from '../utils/singaporeMajorData.js';
import {
  buildPlayoffsBracket,
  computeStageStandings,
  evaluatePlayoffsPickem,
  evaluateSwissPickem,
} from '../utils/swissEngine.js';

const MAJOR_STORAGE_KEY = 'cs2studio_singapore2026_v1';

function fmt(tpl, vars = {}) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
}

function teamDisplayName(id) {
  return SINGAPORE_TEAMS[id]?.name || String(id || '—');
}

function hasAnyPick(pickems) {
  if (!pickems || typeof pickems !== 'object') return false;
  for (const st of ['stage1', 'stage2', 'stage3']) {
    const s = pickems[st];
    if (!s) continue;
    if ((s.threeZero?.length || 0) + (s.advance?.length || 0) + (s.zeroThree?.length || 0) > 0) {
      return true;
    }
  }
  const po = pickems.playoffs;
  if (po) {
    if (po.gf) return true;
    if (po.qf && Object.values(po.qf).some(Boolean)) return true;
    if (po.sf && Object.values(po.sf).some(Boolean)) return true;
  }
  return false;
}

function renderBadgeRow(label, items) {
  const wrap = el('div', 'flex flex-col gap-1.5');
  wrap.appendChild(el('span', 'text-[11px] font-mono uppercase tracking-wider text-zinc-500', label));
  const list = el('div', 'flex flex-wrap gap-1.5');
  if (!items || items.length === 0) {
    list.appendChild(el('span', 'text-xs text-zinc-600 font-mono', '—'));
  } else {
    for (const item of items) {
      const isHit = item.state === 'hit';
      const pill = el(
        'span',
        `inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-mono ${
          isHit
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            : 'border-zinc-800 bg-zinc-900/80 text-zinc-400'
        }`,
      );
      pill.appendChild(el('span', isHit ? 'text-emerald-400 font-bold' : 'text-rose-400/80', isHit ? '✓' : '✕'));
      pill.appendChild(el('span', 'text-zinc-100', teamDisplayName(item.pickedId || item.id)));
      if (item.team && typeof item.team.wins === 'number') {
        pill.appendChild(el('span', 'text-[10px] text-zinc-500', `${item.team.wins}–${item.team.losses}`));
      }
      list.appendChild(pill);
    }
  }
  wrap.appendChild(list);
  return wrap;
}

export function mountSingaporeArchivePicks() {
  const host = document.getElementById('singapore-my-picks-body');
  if (!host) return;

  let ui = {};
  try {
    ui = JSON.parse(host.dataset.ui || '{}');
  } catch {
    ui = {};
  }

  let saved = null;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MAJOR_STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && hasAnyPick(parsed.pickems)) {
        saved = parsed;
      }
    }
  } catch {
    saved = null;
  }

  host.textContent = '';

  if (!saved) {
    const emptyBox = el(
      'div',
      'rounded-xl border border-zinc-800/90 bg-zinc-950/70 px-4 py-4 text-sm text-zinc-400 leading-relaxed',
      ui.myPicksEmpty || 'No saved Singapore 2026 predictions were found in this browser.',
    );
    host.appendChild(emptyBox);
    return;
  }

  const s1Standings = computeStageStandings(STAGE_1_TEAMS, STAGE_1_OFFICIAL_MATCHES).standings;
  const s2Standings = computeStageStandings(STAGE_2_TEAMS, STAGE_2_OFFICIAL_MATCHES).standings;
  const s3Standings = computeStageStandings(STAGE_3_TEAMS, STAGE_3_OFFICIAL_MATCHES).standings;
  const officialBracket = buildPlayoffsBracket(s3Standings, {}, PLAYOFFS_OFFICIAL);

  const s1Eval = evaluateSwissPickem(saved.pickems?.stage1, s1Standings);
  const s2Eval = evaluateSwissPickem(saved.pickems?.stage2, s2Standings);
  const s3Eval = evaluateSwissPickem(saved.pickems?.stage3, s3Standings);
  const poEval = evaluatePlayoffsPickem(saved.pickems?.playoffs, officialBracket);

  if (saved.savedAt) {
    try {
      const d = new Date(saved.savedAt);
      if (!Number.isNaN(d.getTime())) {
        const formatted = d.toLocaleDateString(document.documentElement.lang || undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
        host.appendChild(
          el(
            'p',
            'text-xs font-mono text-zinc-500 mb-3',
            fmt(ui.myPicksSavedAt || 'Saved locally on {date}', { date: formatted }),
          ),
        );
      }
    } catch {
      // ignore date parse error
    }
  }

  const grid = el('div', 'grid grid-cols-1 md:grid-cols-2 gap-4');

  const swissStages = [
    { title: ui.stage1Label || 'Stage 1', ev: s1Eval },
    { title: ui.stage2Label || 'Stage 2', ev: s2Eval },
    { title: ui.stage3Label || 'Stage 3', ev: s3Eval },
  ];

  for (const st of swissStages) {
    if (st.ev.totalPicked === 0) continue;
    const card = el('div', 'rounded-xl border border-zinc-800/90 bg-zinc-950/75 p-4 flex flex-col gap-3');
    const hdr = el('div', 'flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5');
    hdr.appendChild(el('h3', 'text-sm font-semibold text-zinc-100', st.title));
    const badgeWrap = el('div', 'flex items-center gap-2');
    badgeWrap.appendChild(
      el(
        'span',
        'text-xs font-mono text-zinc-300',
        fmt(ui.myPicksCorrect || '{hits}/{total} correct', { hits: st.ev.hits, total: st.ev.totalPicked }),
      ),
    );
    badgeWrap.appendChild(
      el(
        'span',
        `rounded-md border px-2 py-0.5 text-[11px] font-mono ${
          st.ev.pointEarned
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            : 'border-zinc-700 bg-zinc-900 text-zinc-400'
        }`,
        st.ev.pointEarned ? ui.myPicksStagePass || 'Passed (5+)' : ui.myPicksStageMiss || 'Missed (<5)',
      ),
    );
    hdr.appendChild(badgeWrap);
    card.appendChild(hdr);
    card.appendChild(renderBadgeRow(ui.myPicksCat30 || '3–0', st.ev.threeZero));
    card.appendChild(renderBadgeRow(ui.myPicksCatAdv || 'Advance (3–1 / 3–2)', st.ev.advance));
    card.appendChild(renderBadgeRow(ui.myPicksCat03 || '0–3', st.ev.zeroThree));
    grid.appendChild(card);
  }

  if (poEval.filledCount > 0) {
    const poCard = el('div', 'rounded-xl border border-zinc-800/90 bg-zinc-950/75 p-4 flex flex-col gap-3');
    const hdr = el('div', 'flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5');
    hdr.appendChild(el('h3', 'text-sm font-semibold text-zinc-100', ui.playoffsLabel || 'Playoffs'));
    hdr.appendChild(
      el(
        'span',
        'text-xs font-mono text-amber-300',
        fmt(ui.myPicksPlayoffsSummary || 'Playoffs: {pts}/3', {
          pts: poEval.pointsEarned,
          qf: poEval.qfHits,
          sf: poEval.sfHits,
          gf: poEval.gfHits,
        }),
      ),
    );
    poCard.appendChild(hdr);
    poCard.appendChild(
      renderBadgeRow(
        ui.myPicksCatQf || 'Quarterfinals',
        poEval.qfPicks.filter((p) => p.pickedId),
      ),
    );
    poCard.appendChild(
      renderBadgeRow(
        ui.myPicksCatSf || 'Semifinals',
        poEval.sfPicks.filter((p) => p.pickedId),
      ),
    );
    poCard.appendChild(
      renderBadgeRow(ui.myPicksCatGf || 'Champion', poEval.gfPick?.pickedId ? [poEval.gfPick] : []),
    );
    grid.appendChild(poCard);
  }

  host.appendChild(grid);
}
