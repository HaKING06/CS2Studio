import {
  MAJOR_META,
  SINGAPORE_TEAMS,
  STAGE_1_OFFICIAL_MATCHES,
  STAGE_1_OFFICIAL_RESULTS,
  STAGE_1_TEAMS,
  STAGE_2_OFFICIAL_MATCHES,
  STAGE_2_OFFICIAL_RESULTS,
  STAGE_2_TEAMS,
  STAGE_3_OFFICIAL_MATCHES,
  STAGE_3_TEAMS,
} from '../utils/singaporeMajorData.js';
import {
  buildPlayoffsBracket,
  computeStageStandings,
  evaluateSwissPickem,
  generateNextSwissMatches,
  runStageMonteCarlo,
} from '../utils/swissEngine.js';
import { notify, t } from './clientBridge.js';

const MAJOR_STORAGE_KEY = 'cs2studio_singapore2026_v1';

const DEFAULT_USER_MAJOR_STATE = {
  activeTab: 'stage3', // 'stage1' | 'stage2' | 'stage3' | 'playoffs'
  sandboxUnlocked: false,
  pickems: {
    stage1: {
      threeZero: ['nip', 'flyquest'],
      advance: ['ef', 'liquid', 'parivision', '100t', 'heroic', 'm80'],
      zeroThree: ['gosh', 'dendele'],
    },
    stage2: {
      threeZero: ['g2', 'fut'],
      advance: ['navi', 'astralis', 'theone', 'nip', 'mongolz', 'nemiga'],
      zeroThree: ['imperial', 'lynn'],
    },
    stage3: {
      threeZero: ['furia', 'vitality'],
      advance: ['mouz', 'spirit', 'g2', 'fut', 'falcons', 'navi'],
      zeroThree: ['astralis', 'nemiga'],
    },
    playoffs: {
      qf: {},
      sf: {},
      gf: null,
    },
  },
  simRound5Winners: {}, // { matchId: teamId }
  simSandboxOverrides: {}, // { matchId: winnerId } when sandboxUnlocked
  simPlayoffWinners: {}, // { qf1: 'furia', ... }
};

function loadMajorState() {
  if (typeof localStorage === 'undefined') return structuredClone(DEFAULT_USER_MAJOR_STATE);
  try {
    const raw = localStorage.getItem(MAJOR_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_USER_MAJOR_STATE);
    const p = JSON.parse(raw);
    return {
      activeTab: p.activeTab || 'stage3',
      sandboxUnlocked: Boolean(p.sandboxUnlocked),
      pickems: {
        stage1: { ...DEFAULT_USER_MAJOR_STATE.pickems.stage1, ...(p.pickems?.stage1 || {}) },
        stage2: { ...DEFAULT_USER_MAJOR_STATE.pickems.stage2, ...(p.pickems?.stage2 || {}) },
        stage3: { ...DEFAULT_USER_MAJOR_STATE.pickems.stage3, ...(p.pickems?.stage3 || {}) },
        playoffs: {
          qf: { ...(p.pickems?.playoffs?.qf || {}) },
          sf: { ...(p.pickems?.playoffs?.sf || {}) },
          gf: p.pickems?.playoffs?.gf || null,
        },
      },
      simRound5Winners: { ...(p.simRound5Winners || {}) },
      simSandboxOverrides: { ...(p.simSandboxOverrides || {}) },
      simPlayoffWinners: { ...(p.simPlayoffWinners || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_USER_MAJOR_STATE);
  }
}

function saveMajorState(state) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(MAJOR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota issues
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function createTeamLogoImg(team, sizeClass = 'w-5 h-5') {
  const img = el('img', `${sizeClass} object-contain shrink-0 select-none pointer-events-none`);
  img.src = team.logo;
  img.alt = team.name;
  img.loading = 'lazy';
  return img;
}

function stageResultsToStandings(teams, results) {
  const resMap = Object.fromEntries(results.map((r) => [r.id, r]));
  return teams
    .map((team) => {
      const r = resMap[team.id] || { finalRecord: '0-3', qualified: false, note: '' };
      const [w, l] = r.finalRecord.split('-').map(Number);
      return {
        ...team,
        wins: w,
        losses: l,
        buchholz: 0,
        note: r.note,
        status: r.qualified ? 'qualified' : 'eliminated',
        pastOpponents: [],
      };
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'qualified' ? -1 : 1;
      const d = (b.wins - b.losses) - (a.wins - a.losses);
      return d !== 0 ? d : a.seed - b.seed;
    });
}

export function mountSingaporeMajorPage() {
  const rootEl = document.getElementById('singapore-major-root');
  if (!rootEl) return;

  const state = loadMajorState();
  const persist = () => saveMajorState(state);

  let activePickSlot = 'advance'; // 'threeZero' | 'advance' | 'zeroThree'
  let mcCache = null;

  const stageTabs = document.querySelectorAll('[data-major-tab]');
  const slotBtns = document.querySelectorAll('[data-pick-slot]');
  const sandboxToggle = document.getElementById('major-sandbox-toggle');
  const clearPicksBtn = document.getElementById('btn-clear-picks');
  const resetSimBtn = document.getElementById('btn-reset-sim');
  const autoFillBtn = document.getElementById('btn-autofill-picks');
  const runMcBtn = document.getElementById('btn-run-mc');

  const coinSummaryEl = document.getElementById('major-coin-summary');
  const pickemHudEl = document.getElementById('major-pickem-comparison');
  const rosterTrayEl = document.getElementById('major-team-tray');
  const roundsBoardEl = document.getElementById('major-rounds-board');
  const impactStripEl = document.getElementById('major-impact-insights');
  const standingsBodyEl = document.getElementById('major-standings-body');
  const bracketEl = document.getElementById('major-playoffs-bracket');
  const swissPanelWrap = document.getElementById('major-swiss-container');
  const playoffsPanelWrap = document.getElementById('major-playoffs-container');
  const stageHeaderTitleEl = document.getElementById('major-stage-heading');
  const stageHeaderSubEl = document.getElementById('major-stage-subheading');

  function getResolvedStage3() {
    const baseMatches = STAGE_3_OFFICIAL_MATCHES.map((m) => {
      if (state.sandboxUnlocked && state.simSandboxOverrides[m.id]) {
        return { ...m, winnerId: state.simSandboxOverrides[m.id], isSandboxOverride: true };
      }
      return m;
    });

    // Determine if all 30 matches of Rounds 1-4 are resolved, then pair Round 5 dynamically via Buchholz
    const r4 = computeStageStandings(STAGE_3_TEAMS, baseMatches);
    const activePool = r4.standings.filter((t) => t.status === 'active');
    const r5Pairings = activePool.length > 0 ? generateNextSwissMatches(r4.standings, 5, 3) : [];

    const r5Resolved = r5Pairings.map((m) => {
      const w = state.simRound5Winners[m.id];
      const winnerId = w === m.teamA || w === m.teamB ? w : null;
      return { ...m, winnerId, date: 'Dec 6 · R5 Decider' };
    });

    const allMatches = [...baseMatches, ...r5Resolved.filter((m) => m.winnerId)];
    const finalEval = computeStageStandings(STAGE_3_TEAMS, allMatches);
    return {
      r4Standings: r4.standings,
      r5Pairings: r5Resolved,
      matches: [...baseMatches, ...r5Resolved],
      standings: finalEval.standings,
    };
  }

  function getCurrentStageContext() {
    if (state.activeTab === 'stage1') {
      return {
        key: 'stage1',
        title: t('singapore.stage1Title') || 'Stage 1 — Opening Swiss (Nov 24–27)',
        subtitle: t('singapore.completedStageHint') || 'Completed official tournament stage. Compare your historical picks against official results.',
        teams: STAGE_1_TEAMS,
        standings: stageResultsToStandings(STAGE_1_TEAMS, STAGE_1_OFFICIAL_RESULTS),
        matches: STAGE_1_OFFICIAL_MATCHES,
        r5Pairings: [],
        isInteractiveSwiss: false,
      };
    }
    if (state.activeTab === 'stage2') {
      return {
        key: 'stage2',
        title: t('singapore.stage2Title') || 'Stage 2 — Elimination Swiss (Nov 28–Dec 1)',
        subtitle: t('singapore.completedStageHint') || 'Completed official tournament stage. Top 8 advanced to Stage 3 Legends.',
        teams: STAGE_2_TEAMS,
        standings: stageResultsToStandings(STAGE_2_TEAMS, STAGE_2_OFFICIAL_RESULTS),
        matches: STAGE_2_OFFICIAL_MATCHES,
        r5Pairings: [],
        isInteractiveSwiss: false,
      };
    }
    const s3 = getResolvedStage3();
    return {
      key: state.activeTab === 'playoffs' ? 'playoffs' : 'stage3',
      title: state.activeTab === 'playoffs'
        ? (t('singapore.playoffsTitle') || 'Champions Stage — Singapore Indoor Stadium (Dec 10–13)')
        : (t('singapore.stage3Title') || 'Stage 3 — Live Elimination Swiss (Dec 2–6)'),
      subtitle: state.activeTab === 'playoffs'
        ? (t('singapore.playoffsDesc') || 'Quarterfinals (Bo3), Semifinals (Bo3) & Bo5 Grand Final generated live from Stage 3 Buchholz seeds.')
        : (t('singapore.stage3Desc') || 'Rounds 1–4 verified (Dec 2–5). Click Round 5 winners below to simulate Quarterfinal matchups & your Pick’Em survival!'),
      teams: STAGE_3_TEAMS,
      standings: s3.standings,
      r4Standings: s3.r4Standings,
      matches: s3.matches,
      r5Pairings: s3.r5Pairings,
      isInteractiveSwiss: true,
    };
  }

  function togglePickTeam(stageKey, teamId) {
    if (stageKey === 'playoffs') return;
    const picks = state.pickems[stageKey];
    const inThreeZero = picks.threeZero.includes(teamId);
    const inAdv = picks.advance.includes(teamId);
    const inZeroThree = picks.zeroThree.includes(teamId);

    // If already in active slot, remove it
    if (picks[activePickSlot].includes(teamId)) {
      picks[activePickSlot] = picks[activePickSlot].filter((id) => id !== teamId);
      persist();
      renderAll();
      return;
    }

    // Remove from any other slot first
    if (inThreeZero) picks.threeZero = picks.threeZero.filter((x) => x !== teamId);
    if (inAdv) picks.advance = picks.advance.filter((x) => x !== teamId);
    if (inZeroThree) picks.zeroThree = picks.zeroThree.filter((x) => x !== teamId);

    const limit = activePickSlot === 'advance' ? 6 : 2;
    if (picks[activePickSlot].length >= limit) {
      picks[activePickSlot].shift();
    }
    picks[activePickSlot].push(teamId);
    persist();
    renderAll();
  }

  function renderCoinSummary(s3Standings) {
    if (!coinSummaryEl) return;
    const s1Eval = evaluateSwissPickem(state.pickems.stage1, stageResultsToStandings(STAGE_1_TEAMS, STAGE_1_OFFICIAL_RESULTS));
    const s2Eval = evaluateSwissPickem(state.pickems.stage2, stageResultsToStandings(STAGE_2_TEAMS, STAGE_2_OFFICIAL_RESULTS));
    const s3Eval = evaluateSwissPickem(state.pickems.stage3, s3Standings);
    const bracket = buildPlayoffsBracket(s3Standings, state.simPlayoffWinners);
    const champPick = state.pickems.playoffs.gf;
    const champHit = bracket.gf.winnerId && champPick === bracket.gf.winnerId;
    const points =
      (s1Eval.pointEarned ? 1 : 0) +
      (s2Eval.pointEarned ? 1 : 0) +
      (s3Eval.pointEarned ? 1 : 0) +
      (champHit ? 1 : 0);

    const tierLabel =
      points >= 4 ? '💎 DIAMOND' : points === 3 ? '🥇 GOLD' : points === 2 ? '🥈 SILVER' : '🥉 BRONZE';

    const items = [
      { label: 'S1 Pick’Em', score: `${s1Eval.hits}/5`, ok: s1Eval.pointEarned },
      { label: 'S2 Pick’Em', score: `${s2Eval.hits}/5`, ok: s2Eval.pointEarned },
      { label: 'S3 Live', score: `${s3Eval.hits}/5 (${s3Eval.alive} live)`, ok: s3Eval.pointEarned },
      { label: 'Coin Tier', score: tierLabel, ok: points >= 3 },
    ];

    coinSummaryEl.replaceChildren(
      ...items.map((item) => {
        const box = el(
          'div',
          `px-3.5 py-2.5 rounded-xl border ${
            item.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-[#11161f] border-white/[0.07] text-slate-300'
          }`,
        );
        box.appendChild(el('div', 'text-[10px] font-mono uppercase tracking-wider text-slate-400', item.label));
        box.appendChild(el('div', 'text-sm font-mono font-bold mt-0.5', item.score));
        return box;
      }),
    );
  }

  function renderPickemPanel(ctx) {
    if (!pickemHudEl || !rosterTrayEl) return;
    if (ctx.key === 'playoffs') {
      rosterTrayEl.replaceChildren(
        el('div', 'col-span-full text-xs text-slate-400 py-3 px-2', t('singapore.playoffsPickHint') || 'Click teams directly inside the Quarterfinals, Semifinals & Grand Final bracket below to save your Champions Stage Pick’Em & simulate the Singapore trophy path.'),
      );
      const userChamp = state.pickems.playoffs.gf ? SINGAPORE_TEAMS[state.pickems.playoffs.gf] : null;
      const bracket = buildPlayoffsBracket(ctx.standings, state.simPlayoffWinners);
      const simChamp = bracket.gf.winnerTeam ? SINGAPORE_TEAMS[bracket.gf.winnerTeam.id] : null;

      const wrap = el('div', 'space-y-3');
      const row = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
      const cardYou = el('div', 'p-3.5 rounded-xl bg-[#0d1118] border border-white/[0.07]');
      cardYou.appendChild(el('div', 'text-[10px] font-mono uppercase text-amber-400 mb-1.5', t('singapore.yourChampPick') || 'Your Champion Pick'));
      if (userChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(userChamp, 'w-6 h-6'), el('span', 'font-bold text-sm text-white', userChamp.name));
        cardYou.appendChild(line);
      } else {
        cardYou.appendChild(el('span', 'text-xs text-slate-500', 'Not selected yet'));
      }

      const cardSim = el('div', 'p-3.5 rounded-xl bg-[#0d1118] border border-white/[0.07]');
      cardSim.appendChild(el('div', 'text-[10px] font-mono uppercase text-emerald-400 mb-1.5', t('singapore.simChampResult') || 'Projected Bracket Winner'));
      if (simChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(simChamp, 'w-6 h-6'), el('span', 'font-bold text-sm text-white', simChamp.name));
        cardSim.appendChild(line);
      } else {
        cardSim.appendChild(el('span', 'text-xs text-slate-500', 'Finish R5 + Bracket'));
      }
      row.append(cardYou, cardSim);
      wrap.appendChild(row);
      pickemHudEl.replaceChildren(wrap);
      return;
    }

    const stageKey = ctx.key;
    const picks = state.pickems[stageKey];
    const evalResult = evaluateSwissPickem(picks, ctx.standings);

    // Build comparison summary cards (3-0, Advance 6, 0-3)
    const buckets = [
      { id: 'threeZero', title: '2× 3–0 (Undefeated)', entries: evalResult.threeZero, max: 2, ring: 'border-amber-400/40' },
      { id: 'advance', title: '6× Advance (3–1 / 3–2)', entries: evalResult.advance, max: 6, ring: 'border-emerald-400/35' },
      { id: 'zeroThree', title: '2× 0–3 (Winless Exit)', entries: evalResult.zeroThree, max: 2, ring: 'border-rose-400/35' },
    ];

    const summaryBar = el('div', 'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]');
    const leftTitle = el('div', 'flex items-center gap-2');
    leftTitle.appendChild(el('span', 'text-xs font-semibold text-slate-200', t('singapore.pickemVsReality') || 'Your Pick’Em vs Live Reality'));
    const pill = el(
      'span',
      `px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${
        evalResult.pointEarned
          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
          : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
      }`,
      `${evalResult.hits} / 5 ${evalResult.pointEarned ? '✓ SECURED' : `(${evalResult.alive} ALIVE)`}`,
    );
    leftTitle.appendChild(pill);
    summaryBar.appendChild(leftTitle);

    const nodes = [summaryBar];
    for (const bucket of buckets) {
      const sec = el('div', 'space-y-1.5');
      sec.appendChild(
        el('div', 'flex items-center justify-between text-[11px] font-mono text-slate-400', `${bucket.title} · ${bucket.entries.length}/${bucket.max}`),
      );
      const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-1.5');
      if (bucket.entries.length === 0) {
        grid.appendChild(el('div', 'col-span-full text-[11px] text-slate-500 py-1.5 px-2.5 rounded-lg border border-dashed border-white/10', 'Click teams from roster to pick'));
      } else {
        for (const item of bucket.entries) {
          const team = SINGAPORE_TEAMS[item.id] || item.team;
          if (!team) continue;
          const tStanding = item.team;
          const recordStr = tStanding ? `${tStanding.wins}-${tStanding.losses}` : '—';
          const statusStyle =
            item.state === 'hit'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
              : item.state === 'miss'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300/90 opacity-80'
                : 'bg-amber-500/10 border-amber-500/35 text-amber-200';
          const stateBadge =
            item.state === 'hit' ? '✓ HIT' : item.state === 'miss' ? '✗ BUST' : '⚡ LIVE';

          const chip = el('button', `pickem-chip flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left cursor-pointer ${statusStyle}`);
          chip.type = 'button';
          chip.title = 'Click to remove from Pick’Em';
          chip.addEventListener('click', () => {
            picks[bucket.id] = picks[bucket.id].filter((x) => x !== item.id);
            persist();
            renderAll();
          });

          const left = el('div', 'flex items-center gap-2 min-w-0');
          left.append(createTeamLogoImg(team, 'w-5 h-5'), el('span', 'text-xs font-semibold truncate', team.short));

          const right = el('div', 'flex items-center gap-1.5 shrink-0 font-mono text-[10px]');
          right.append(el('span', 'text-slate-300', recordStr), el('span', 'font-bold', stateBadge));
          chip.append(left, right);
          grid.appendChild(chip);
        }
      }
      sec.appendChild(grid);
      nodes.push(sec);
    }

    pickemHudEl.replaceChildren(...nodes);

    // Render 16-Team Selection Tray
    rosterTrayEl.replaceChildren(
      ...ctx.standings.map((st) => {
        const team = SINGAPORE_TEAMS[st.id] || st;
        const in30 = picks.threeZero.includes(st.id);
        const inAdv = picks.advance.includes(st.id);
        const in03 = picks.zeroThree.includes(st.id);
        const badge = in30 ? '3-0' : inAdv ? 'ADV' : in03 ? '0-3' : '';
        const isCurrentSlot = picks[activePickSlot]?.includes(st.id);

        const btn = el(
          'button',
          `pickem-chip flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
            badge
              ? isCurrentSlot
                ? 'bg-amber-500/18 border-amber-400/70 text-white'
                : 'bg-slate-800/70 border-white/15 text-slate-200'
              : 'bg-[#0d1118] border-white/[0.06] hover:border-amber-400/40 text-slate-300'
          }`,
        );
        btn.type = 'button';
        btn.addEventListener('click', () => togglePickTeam(stageKey, st.id));

        const left = el('div', 'flex items-center gap-2 min-w-0');
        left.append(
          createTeamLogoImg(team, 'w-5 h-5'),
          el('div', 'min-w-0'),
        );
        left.lastChild.append(
          el('div', 'text-xs font-semibold truncate text-slate-100', st.short),
          el('div', 'text-[10px] font-mono text-slate-400', `${st.wins}-${st.losses} · BH ${st.buchholz >= 0 ? `+${st.buchholz}` : st.buchholz}`),
        );

        btn.appendChild(left);
        if (badge) {
          const bColor =
            badge === '3-0'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : badge === '0-3'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
          btn.appendChild(el('span', `text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${bColor}`, badge));
        }
        return btn;
      }),
    );
  }

  function renderWhatIfImpacts(ctx) {
    if (!impactStripEl) return;
    if (!ctx.isInteractiveSwiss || ctx.r5Pairings.length === 0) {
      impactStripEl.classList.add('hidden');
      return;
    }
    impactStripEl.classList.remove('hidden');

    const baseMatches = STAGE_3_OFFICIAL_MATCHES.map((m) =>
      state.sandboxUnlocked && state.simSandboxOverrides[m.id]
        ? { ...m, winnerId: state.simSandboxOverrides[m.id] }
        : m,
    );

    const cards = ctx.r5Pairings.map((m) => {
      const teamA = SINGAPORE_TEAMS[m.teamA];
      const teamB = SINGAPORE_TEAMS[m.teamB];

      const testOutcome = (winner) => {
        const altR5 = ctx.r5Pairings.map((rm) => ({
          ...rm,
          winnerId: rm.id === m.id ? winner.id : (rm.winnerId || rm.teamA),
        }));
        const res = computeStageStandings(STAGE_3_TEAMS, [...baseMatches, ...altR5]);
        const br = buildPlayoffsBracket(res.standings);
        const wSeed = br.seededTeams.find((t) => t.id === winner.id);
        const qfMatch = br.qf.find((q) => q.teamA?.id === winner.id || q.teamB?.id === winner.id);
        const opp = qfMatch?.teamA?.id === winner.id ? qfMatch?.teamB : qfMatch?.teamA;
        const evalP = evaluateSwissPickem(state.pickems.stage3, res.standings);
        return {
          seedNum: wSeed?.playoffSeed || '?',
          oppShort: opp?.short || 'TBD',
          pickemHits: evalP.hits,
        };
      };

      const impA = testOutcome(teamA);
      const impB = testOutcome(teamB);

      const card = el('div', 'p-3.5 rounded-xl bg-[#0d1118] border border-white/[0.07] space-y-2');
      card.appendChild(el('div', 'text-[10px] font-mono uppercase tracking-wider text-amber-400', `Round 5 Decider · ${teamA.short} vs ${teamB.short}`));

      for (const [team, imp] of [[teamA, impA], [teamB, impB]]) {
        const isPicked = m.winnerId === team.id;
        const row = el(
          'button',
          `w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
            isPicked
              ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-200'
              : 'bg-[#141a24] border-white/[0.06] hover:border-amber-400/45 text-slate-300'
          }`,
        );
        row.type = 'button';
        row.addEventListener('click', () => {
          state.simRound5Winners[m.id] = team.id;
          persist();
          renderAll();
        });

        const left = el('div', 'flex items-center gap-2 min-w-0');
        left.append(
          createTeamLogoImg(team, 'w-4 h-4'),
          el('span', 'text-xs font-semibold truncate', `${team.short} wins → QF #${imp.seedNum} vs ${imp.oppShort}`),
        );
        row.append(left, el('span', 'text-[10px] font-mono text-slate-400 shrink-0', `${imp.pickemHits}/5 Pick`));
        card.appendChild(row);
      }
      return card;
    });

    impactStripEl.replaceChildren(...cards);
  }

  function renderRoundsBoard(ctx) {
    if (!roundsBoardEl) return;
    const byRound = new Map();
    for (const m of ctx.matches) {
      if (!byRound.has(m.round)) byRound.set(m.round, []);
      byRound.get(m.round).push(m);
    }

    const roundCols = Array.from(byRound.entries())
      .sort((a, b) => b[0] - a[0]) // Latest round first (Round 5 & 4 right at top!)
      .map(([roundNum, matches]) => {
        const col = el('div', 'space-y-2.5');
        const isLiveR5 = roundNum === 5 && ctx.key === 'stage3';
        const header = el('div', 'flex items-center justify-between px-1');
        header.append(
          el('span', 'font-display text-lg uppercase font-bold tracking-wider text-slate-100', `Round ${roundNum}`),
          el(
            'span',
            `text-[10px] font-mono px-2 py-0.5 rounded-full border ${
              isLiveR5
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-white/[0.04] border-white/[0.08] text-slate-400'
            }`,
            isLiveR5 ? 'SIMULATE DECIDERS (DEC 6)' : `${matches.length} MATCHES`,
          ),
        );
        col.appendChild(header);

        const matchGrid = el('div', 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5');
        for (const m of matches) {
          const teamA = SINGAPORE_TEAMS[m.teamA];
          const teamB = SINGAPORE_TEAMS[m.teamB];
          if (!teamA || !teamB) continue;
          const canClick = isLiveR5 || (ctx.isInteractiveSwiss && state.sandboxUnlocked);

          const card = el(
            'div',
            `p-2.5 rounded-xl border transition-colors ${
              isLiveR5
                ? 'bg-[#121824] border-amber-500/25'
                : 'bg-[#0d1118]/95 border-white/[0.06]'
            }`,
          );
          const meta = el('div', 'flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2');
          meta.append(
            el('span', 'text-amber-400/90 font-semibold', `Pool ${m.pool} · Bo${m.bo}`),
            el('span', '', m.maps || m.date || ''),
          );
          card.appendChild(meta);

          const teamRow = (team, otherId, scoreVal) => {
            const isWin = m.winnerId === team.id;
            const isLoss = m.winnerId === otherId;
            const btn = el(
              'button',
              `w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all ${
                canClick ? 'cursor-pointer hover:border-amber-400/50' : 'cursor-default'
              } ${
                isWin
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-white'
                  : isLoss
                    ? 'bg-[#090b0f]/60 border-transparent text-slate-500'
                    : 'bg-[#151b26] border-white/[0.07] text-slate-200'
              }`,
            );
            btn.type = 'button';
            if (canClick) {
              btn.addEventListener('click', () => {
                if (isLiveR5) {
                  state.simRound5Winners[m.id] = team.id;
                } else {
                  state.simSandboxOverrides[m.id] = team.id;
                }
                persist();
                renderAll();
              });
            }

            const l = el('div', 'flex items-center gap-2 min-w-0');
            l.append(
              createTeamLogoImg(team, 'w-5 h-5'),
              el('span', 'text-xs font-semibold truncate', team.name),
            );
            const scoreLabel = scoreVal !== undefined ? String(scoreVal) : isWin ? 'WIN' : isLoss ? 'L' : canClick ? 'PICK' : '—';
            btn.append(l, el('span', `text-[11px] font-mono font-bold ${isWin ? 'text-emerald-300' : 'text-slate-400'}`, scoreLabel));
            return btn;
          };

          const stack = el('div', 'space-y-1');
          stack.append(
            teamRow(teamA, teamB.id, m.scoreA),
            teamRow(teamB, teamA.id, m.scoreB),
          );
          card.appendChild(stack);
          matchGrid.appendChild(card);
        }
        col.appendChild(matchGrid);
        return col;
      });

    roundsBoardEl.replaceChildren(...roundCols);
  }

  function renderStandingsTable(ctx) {
    if (!standingsBodyEl) return;
    if (!mcCache && ctx.key === 'stage3') {
      const fixed = STAGE_3_OFFICIAL_MATCHES.map((m) =>
        state.sandboxUnlocked && state.simSandboxOverrides[m.id]
          ? { ...m, winnerId: state.simSandboxOverrides[m.id] }
          : m,
      );
      mcCache = runStageMonteCarlo(STAGE_3_TEAMS, fixed, 1000);
    }

    const rows = ctx.standings.map((st, idx) => {
      const team = SINGAPORE_TEAMS[st.id] || st;
      const tr = el('tr', 'border-b border-white/[0.05] hover:bg-white/[0.025] transition-colors');
      const statusBadge =
        st.status === 'qualified'
          ? { text: 'PLAYOFFS', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' }
          : st.status === 'eliminated'
            ? { text: 'ELIMINATED', cls: 'bg-rose-500/12 text-rose-300 border-rose-500/30' }
            : { text: 'ROUND 5', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35' };

      const cRank = el('td', 'py-2.5 px-3 font-mono text-xs text-slate-400', `#${idx + 1}`);
      const cTeam = el('td', 'py-2.5 px-3');
      const tFlex = el('div', 'flex items-center gap-2.5');
      tFlex.append(
        createTeamLogoImg(team, 'w-5 h-5'),
        el('span', 'text-xs sm:text-sm font-semibold text-slate-100', team.name),
        el('span', 'text-[10px] font-mono text-slate-500 hidden sm:inline', `Seed #${st.seed}`),
      );
      cTeam.appendChild(tFlex);

      const cRec = el('td', 'py-2.5 px-3 font-mono text-xs font-bold text-white', `${st.wins}–${st.losses}`);
      const cBh = el(
        'td',
        `py-2.5 px-3 font-mono text-xs ${st.buchholz > 0 ? 'text-emerald-300' : st.buchholz < 0 ? 'text-rose-300' : 'text-slate-400'}`,
        ctx.isInteractiveSwiss ? (st.buchholz > 0 ? `+${st.buchholz}` : `${st.buchholz}`) : 'Official',
      );
      const mcVal = ctx.key === 'stage3' && mcCache?.[st.id] ? `${mcCache[st.id].qualifyPct}%` : st.status === 'qualified' ? '100%' : '0%';
      const cMc = el('td', 'py-2.5 px-3 font-mono text-xs text-slate-300', mcVal);
      const cStatus = el('td', 'py-2.5 px-3');
      cStatus.appendChild(el('span', `inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${statusBadge.cls}`, statusBadge.text));

      tr.append(cRank, cTeam, cRec, cBh, cMc, cStatus);
      return tr;
    });

    standingsBodyEl.replaceChildren(...rows);
  }

  function renderPlayoffsBracket(standings) {
    if (!bracketEl) return;
    const bracket = buildPlayoffsBracket(standings, state.simPlayoffWinners);

    const makeMatchNode = (m, isGrandFinal = false) => {
      const box = el('div', `p-3 rounded-xl border ${isGrandFinal ? 'bg-amber-500/[0.06] border-amber-500/35' : 'bg-[#0d1118] border-white/[0.07]'} space-y-2`);
      box.appendChild(el('div', 'flex items-center justify-between text-[10px] font-mono text-slate-400', `${m.round}${m.bo ? ` · Bo${m.bo}` : ''}`));

      for (const [slotKey, teamObj, seedLabel] of [
        ['teamA', m.teamA, m.seedA ? `#${m.seedA}` : ''],
        ['teamB', m.teamB, m.seedB ? `#${m.seedB}` : ''],
      ]) {
        if (!teamObj) {
          box.appendChild(el('div', 'px-2.5 py-2 rounded-lg border border-dashed border-white/10 text-[11px] font-mono text-slate-500', `${seedLabel ? `${seedLabel} ` : ''}TBD (Pick R5 winner)`));
          continue;
        }
        const team = SINGAPORE_TEAMS[teamObj.id] || teamObj;
        const isWin = m.winnerId === team.id;
        const btn = el(
          'button',
          `w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-all ${
            isWin
              ? 'bg-emerald-500/15 border-emerald-500/45 text-white'
              : 'bg-[#141a24] border-white/[0.06] hover:border-amber-400/45 text-slate-200'
          }`,
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          state.simPlayoffWinners[m.id] = team.id;
          if (m.id === 'gf') {
            state.pickems.playoffs.gf = team.id;
          } else if (m.id.startsWith('qf')) {
            state.pickems.playoffs.qf[m.id] = team.id;
          } else if (m.id.startsWith('sf')) {
            state.pickems.playoffs.sf[m.id] = team.id;
          }
          persist();
          renderAll();
        });

        const left = el('div', 'flex items-center gap-2 min-w-0');
        if (seedLabel) left.appendChild(el('span', 'text-[10px] font-mono text-amber-400 font-bold', seedLabel));
        left.append(createTeamLogoImg(team, 'w-5 h-5'), el('span', 'text-xs font-semibold truncate', team.name));
        btn.append(left, el('span', `text-[10px] font-mono font-bold ${isWin ? 'text-emerald-300' : 'text-slate-500'}`, isWin ? 'ADVANCE' : 'PICK'));
        box.appendChild(btn);
      }
      return box;
    };

    const colQF = el('div', 'space-y-3');
    colQF.appendChild(el('div', 'text-xs font-mono uppercase tracking-wider text-slate-400', 'Quarterfinals (Dec 10–11)'));
    bracket.qf.forEach((q) => colQF.appendChild(makeMatchNode(q)));

    const colSF = el('div', 'space-y-3 flex flex-col justify-around');
    colSF.appendChild(el('div', 'text-xs font-mono uppercase tracking-wider text-slate-400', 'Semifinals (Dec 12)'));
    bracket.sf.forEach((s) => colSF.appendChild(makeMatchNode(s)));

    const colGF = el('div', 'space-y-3 flex flex-col justify-center');
    colGF.appendChild(el('div', 'text-xs font-mono uppercase tracking-wider text-amber-400', 'Grand Final · Bo5 (Dec 13)'));
    colGF.appendChild(makeMatchNode(bracket.gf, true));

    if (bracket.gf.winnerTeam) {
      const chTeam = SINGAPORE_TEAMS[bracket.gf.winnerTeam.id];
      const banner = el('div', 'p-4 rounded-xl bg-gradient-to-br from-amber-500/15 to-[#11161f] border border-amber-400/40 flex items-center gap-3');
      banner.append(
        createTeamLogoImg(chTeam, 'w-9 h-9'),
        el('div', '', ''),
      );
      banner.lastChild.append(
        el('div', 'text-[10px] font-mono uppercase text-amber-300', 'Projected Singapore Major Champion'),
        el('div', 'font-display text-2xl font-bold uppercase text-white leading-none', chTeam.name),
      );
      colGF.appendChild(banner);
    }

    bracketEl.replaceChildren(colQF, colSF, colGF);
  }

  function renderAll() {
    const ctx = getCurrentStageContext();

    stageTabs.forEach((btn) => {
      const act = btn.dataset.majorTab === state.activeTab;
      btn.classList.toggle('bg-amber-500/15', act);
      btn.classList.toggle('border-amber-400/60', act);
      btn.classList.toggle('text-amber-300', act);
      btn.classList.toggle('bg-[#11161f]', !act);
      btn.classList.toggle('border-white/10', !act);
      btn.classList.toggle('text-slate-400', !act);
    });

    slotBtns.forEach((btn) => {
      const act = btn.dataset.pickSlot === activePickSlot;
      btn.classList.toggle('bg-amber-500/20', act);
      btn.classList.toggle('border-amber-400/60', act);
      btn.classList.toggle('text-amber-300', act);
      btn.classList.toggle('bg-[#0d1118]', !act);
      btn.classList.toggle('border-white/10', !act);
      btn.classList.toggle('text-slate-400', !act);
    });

    if (sandboxToggle) sandboxToggle.checked = state.sandboxUnlocked;
    if (stageHeaderTitleEl) stageHeaderTitleEl.textContent = ctx.title;
    if (stageHeaderSubEl) stageHeaderSubEl.textContent = ctx.subtitle;

    const isPlayoffsView = state.activeTab === 'playoffs';
    swissPanelWrap?.classList.toggle('hidden', isPlayoffsView);
    playoffsPanelWrap?.classList.toggle('hidden', !isPlayoffsView);

    const s3 = getResolvedStage3();
    renderCoinSummary(s3.standings);
    renderPickemPanel(ctx);

    if (!isPlayoffsView) {
      renderWhatIfImpacts(ctx);
      renderRoundsBoard(ctx);
      renderStandingsTable(ctx);
    } else {
      renderPlayoffsBracket(s3.standings);
    }
  }

  // Event Listeners
  stageTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.majorTab;
      persist();
      renderAll();
    });
  });

  slotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activePickSlot = btn.dataset.pickSlot;
      renderAll();
    });
  });

  sandboxToggle?.addEventListener('change', () => {
    state.sandboxUnlocked = Boolean(sandboxToggle.checked);
    mcCache = null;
    persist();
    renderAll();
  });

  clearPicksBtn?.addEventListener('click', () => {
    if (state.activeTab === 'playoffs') {
      state.pickems.playoffs = { qf: {}, sf: {}, gf: null };
    } else {
      state.pickems[state.activeTab] = { threeZero: [], advance: [], zeroThree: [] };
    }
    persist();
    renderAll();
    notify('info', 'Stage Pick’Em cleared');
  });

  resetSimBtn?.addEventListener('click', () => {
    state.simRound5Winners = {};
    state.simSandboxOverrides = {};
    state.simPlayoffWinners = {};
    mcCache = null;
    persist();
    renderAll();
    notify('info', 'Simulator restored to official Dec 5 reality');
  });

  autoFillBtn?.addEventListener('click', () => {
    if (state.activeTab === 'playoffs') return;
    const ctx = getCurrentStageContext();
    const sorted = [...ctx.teams].sort((a, b) => a.seed - b.seed);
    state.pickems[state.activeTab] = {
      threeZero: [sorted[0].id, sorted[1].id],
      advance: sorted.slice(2, 8).map((x) => x.id),
      zeroThree: [sorted[14].id, sorted[15].id],
    };
    persist();
    renderAll();
    notify('success', 'Filled Pick’Em with VRS Top Seed projection');
  });

  runMcBtn?.addEventListener('click', () => {
    const fixed = STAGE_3_OFFICIAL_MATCHES.map((m) =>
      state.sandboxUnlocked && state.simSandboxOverrides[m.id]
        ? { ...m, winnerId: state.simSandboxOverrides[m.id] }
        : m,
    );
    mcCache = runStageMonteCarlo(STAGE_3_TEAMS, fixed, 2000);
    renderAll();
    notify('success', 'Recalculated 2,000 Swiss Buchholz simulations!');
  });

  renderAll();
}
