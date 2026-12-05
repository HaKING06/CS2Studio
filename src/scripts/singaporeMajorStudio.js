import {
  parseLiquipediaPlayoffs,
  parseLiquipediaSwissStage,
} from '../utils/liquipediaParser.js';
import {
  MAJOR_META,
  PLAYOFFS_OFFICIAL,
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
  activeTab: 'stage3',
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
  simRound5Winners: {},
  simSandboxOverrides: {},
  simPlayoffWinners: {},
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
    // ignore quota errors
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

function formatSyncTime(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'Recent';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Live';
  }
}

export function mountSingaporeMajorPage() {
  const rootEl = document.getElementById('singapore-major-root');
  if (!rootEl) return;

  const state = loadMajorState();
  const persist = () => saveMajorState(state);

  // Live reactive datasets initialized from static Liquipedia snapshot & auto-refreshed from Edge/JSON
  let liveS1Matches = [...STAGE_1_OFFICIAL_MATCHES];
  let liveS2Matches = [...STAGE_2_OFFICIAL_MATCHES];
  let liveS3Matches = [...STAGE_3_OFFICIAL_MATCHES];
  let livePlayoffs = PLAYOFFS_OFFICIAL || { qf: [], sf: [], gf: null };
  let liveSyncSource = 'Snapshot';
  let liveSyncTime = MAJOR_META.snapshotDate;

  let activePickSlot = 'advance';
  let mcCache = null;

  const stageTabs = document.querySelectorAll('[data-major-tab]');
  const slotBtns = document.querySelectorAll('[data-pick-slot]');
  const sandboxToggle = document.getElementById('major-sandbox-toggle');
  const syncLiveBtn = document.getElementById('btn-sync-live');
  const liveStatusEl = document.getElementById('major-live-status');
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
    const rawR1to4 = liveS3Matches.filter((m) => m.round < 5);
    const baseMatches = rawR1to4.map((m) => {
      if (state.sandboxUnlocked && state.simSandboxOverrides[m.id]) {
        return { ...m, winnerId: state.simSandboxOverrides[m.id], isSandboxOverride: true };
      }
      return m;
    });

    const r4 = computeStageStandings(STAGE_3_TEAMS, baseMatches);
    const officialR5 = liveS3Matches.filter((m) => m.round === 5 && m.teamA && m.teamB);

    let r5Pairings = [];
    if (!state.sandboxUnlocked && officialR5.length > 0) {
      r5Pairings = officialR5.map((m) => ({ ...m }));
    } else {
      const activePool = r4.standings.filter((tm) => tm.status === 'active');
      r5Pairings = activePool.length > 0 ? generateNextSwissMatches(r4.standings, 5, 3) : [];
    }

    const r5Resolved = r5Pairings.map((m) => {
      // Official finished winner takes precedence unless user is in sandbox timeline
      const simW = state.simRound5Winners[m.id];
      const winnerId =
        m.winnerId && !state.sandboxUnlocked
          ? m.winnerId
          : simW === m.teamA || simW === m.teamB
            ? simW
            : m.winnerId || null;
      return { ...m, winnerId, date: m.date || 'Dec 6 · R5 Decider' };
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

  function getMergedPlayoffWinners() {
    const merged = { ...state.simPlayoffWinners };
    if (!state.sandboxUnlocked && livePlayoffs) {
      ['qf1', 'qf2', 'qf3', 'qf4'].forEach((k, idx) => {
        if (livePlayoffs.qf?.[idx]?.winnerId) merged[k] = livePlayoffs.qf[idx].winnerId;
      });
      ['sf1', 'sf2'].forEach((k, idx) => {
        if (livePlayoffs.sf?.[idx]?.winnerId) merged[k] = livePlayoffs.sf[idx].winnerId;
      });
      if (livePlayoffs.gf?.winnerId) merged.gf = livePlayoffs.gf.winnerId;
    }
    return merged;
  }

  function getCurrentStageContext() {
    if (state.activeTab === 'stage1') {
      return {
        key: 'stage1',
        title: t('singapore.stage1Title') || 'Stage 1 — Opening Swiss (Nov 24–27)',
        subtitle: t('singapore.completedStageHint') || 'Completed tournament stage. All 33 official matches synced from Liquipedia.',
        teams: STAGE_1_TEAMS,
        standings: stageResultsToStandings(STAGE_1_TEAMS, STAGE_1_OFFICIAL_RESULTS),
        matches: liveS1Matches,
        r5Pairings: [],
        isInteractiveSwiss: false,
      };
    }
    if (state.activeTab === 'stage2') {
      return {
        key: 'stage2',
        title: t('singapore.stage2Title') || 'Stage 2 — Elimination Swiss (Nov 28–Dec 1)',
        subtitle: t('singapore.completedStageHint') || 'Completed tournament stage. All 33 official matches synced from Liquipedia.',
        teams: STAGE_2_TEAMS,
        standings: stageResultsToStandings(STAGE_2_TEAMS, STAGE_2_OFFICIAL_RESULTS),
        matches: liveS2Matches,
        r5Pairings: [],
        isInteractiveSwiss: false,
      };
    }
    const s3 = getResolvedStage3();
    return {
      key: state.activeTab === 'playoffs' ? 'playoffs' : 'stage3',
      title: state.activeTab === 'playoffs'
        ? (t('singapore.playoffsTitle') || 'Champions Stage — Singapore Indoor Stadium (Dec 10–13)')
        : (t('singapore.stage3Title') || 'Stage 3 — Elimination Swiss (Dec 2–6)'),
      subtitle: state.activeTab === 'playoffs'
        ? (t('singapore.playoffsDesc') || 'Quarterfinals (Bo3), Semifinals (Bo3) & Grand Final (Bo5) seeded from Stage 3 Buchholz.')
        : (t('singapore.stage3Desc') || 'Official matches auto-synced from Liquipedia. Pick undecided Round 5 winners to preview Quarterfinals.'),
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

    if (picks[activePickSlot].includes(teamId)) {
      picks[activePickSlot] = picks[activePickSlot].filter((id) => id !== teamId);
      persist();
      renderAll();
      return;
    }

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
    const bracket = buildPlayoffsBracket(s3Standings, getMergedPlayoffWinners());
    const champPick = state.pickems.playoffs.gf;
    const champHit = bracket.gf.winnerId && champPick === bracket.gf.winnerId;
    const points =
      (s1Eval.pointEarned ? 1 : 0) +
      (s2Eval.pointEarned ? 1 : 0) +
      (s3Eval.pointEarned ? 1 : 0) +
      (champHit ? 1 : 0);

    const tierLabel =
      points >= 4 ? 'Diamond' : points === 3 ? 'Gold' : points === 2 ? 'Silver' : 'Bronze';

    const items = [
      { label: 'Stage 1', score: `${s1Eval.hits}/5`, ok: s1Eval.pointEarned },
      { label: 'Stage 2', score: `${s2Eval.hits}/5`, ok: s2Eval.pointEarned },
      { label: 'Stage 3', score: `${s3Eval.hits}/5 (${s3Eval.alive} live)`, ok: s3Eval.pointEarned },
      { label: 'Coin Tier', score: tierLabel, ok: points >= 3 },
    ];

    coinSummaryEl.replaceChildren(
      ...items.map((item) => {
        const box = el(
          'div',
          `px-3.5 py-2.5 rounded-xl border ${
            item.ok
              ? 'bg-emerald-500/[0.07] border-emerald-500/25 text-emerald-300'
              : 'bg-[#09090b] border-white/[0.08] text-zinc-300'
          }`,
        );
        box.appendChild(el('div', 'text-[11px] font-medium text-zinc-500', item.label));
        box.appendChild(el('div', 'text-sm font-mono font-semibold mt-0.5', item.score));
        return box;
      }),
    );
  }

  function renderPickemPanel(ctx) {
    if (!pickemHudEl || !rosterTrayEl) return;
    if (ctx.key === 'playoffs') {
      rosterTrayEl.replaceChildren(
        el('div', 'col-span-full text-xs text-zinc-400 py-3 px-2', t('singapore.playoffsPickHint') || 'Click teams inside the Playoffs bracket below to save your Pick’Em predictions.'),
      );
      const userChamp = state.pickems.playoffs.gf ? SINGAPORE_TEAMS[state.pickems.playoffs.gf] : null;
      const bracket = buildPlayoffsBracket(ctx.standings, getMergedPlayoffWinners());
      const simChamp = bracket.gf.winnerTeam ? SINGAPORE_TEAMS[bracket.gf.winnerTeam.id] : null;

      const wrap = el('div', 'space-y-3');
      const row = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
      const cardYou = el('div', 'p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08]');
      cardYou.appendChild(el('div', 'text-xs font-medium text-zinc-400 mb-2', t('singapore.yourChampPick') || 'Your Champion Pick'));
      if (userChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(userChamp, 'w-5 h-5'), el('span', 'font-semibold text-sm text-zinc-100', userChamp.name));
        cardYou.appendChild(line);
      } else {
        cardYou.appendChild(el('span', 'text-xs text-zinc-500', 'Not selected yet'));
      }

      const cardSim = el('div', 'p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08]');
      cardSim.appendChild(el('div', 'text-xs font-medium text-zinc-400 mb-2', t('singapore.simChampResult') || 'Projected Champion'));
      if (simChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(simChamp, 'w-5 h-5'), el('span', 'font-semibold text-sm text-zinc-100', simChamp.name));
        cardSim.appendChild(line);
      } else {
        cardSim.appendChild(el('span', 'text-xs text-zinc-500', 'Pending Round 5 / Bracket'));
      }
      row.append(cardYou, cardSim);
      wrap.appendChild(row);
      pickemHudEl.replaceChildren(wrap);
      return;
    }

    const stageKey = ctx.key;
    const picks = state.pickems[stageKey];
    const evalResult = evaluateSwissPickem(picks, ctx.standings);

    const buckets = [
      { id: 'threeZero', title: '3–0 Undefeated', entries: evalResult.threeZero, max: 2 },
      { id: 'advance', title: 'Advance (3–1 / 3–2)', entries: evalResult.advance, max: 6 },
      { id: 'zeroThree', title: '0–3 Eliminated', entries: evalResult.zeroThree, max: 2 },
    ];

    const summaryBar = el('div', 'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]');
    summaryBar.appendChild(el('span', 'text-sm font-semibold text-zinc-100', t('singapore.pickemVsReality') || 'Your Pick’Em vs Live Reality'));
    summaryBar.appendChild(
      el(
        'span',
        `px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${
          evalResult.pointEarned
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            : 'bg-zinc-900 text-zinc-300 border border-white/10'
        }`,
        `${evalResult.hits}/5 ${evalResult.pointEarned ? 'Secured' : `· ${evalResult.alive} alive`}`,
      ),
    );

    const nodes = [summaryBar];
    for (const bucket of buckets) {
      const sec = el('div', 'space-y-1.5');
      sec.appendChild(
        el('div', 'flex items-center justify-between text-xs text-zinc-400', `${bucket.title} (${bucket.entries.length}/${bucket.max})`),
      );
      const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-1.5');
      if (bucket.entries.length === 0) {
        grid.appendChild(el('div', 'col-span-full text-xs text-zinc-500 py-2 px-3 rounded-lg border border-dashed border-white/10', 'Select teams from roster'));
      } else {
        for (const item of bucket.entries) {
          const team = SINGAPORE_TEAMS[item.id] || item.team;
          if (!team) continue;
          const tStanding = item.team;
          const recordStr = tStanding ? `${tStanding.wins}-${tStanding.losses}` : '—';
          const statusStyle =
            item.state === 'hit'
              ? 'bg-emerald-500/[0.08] border-emerald-500/25 text-emerald-300'
              : item.state === 'miss'
                ? 'bg-rose-500/[0.07] border-rose-500/20 text-rose-300/80 opacity-75'
                : 'bg-[#09090b] border-white/[0.08] text-zinc-200';
          const stateBadge =
            item.state === 'hit' ? 'Hit' : item.state === 'miss' ? 'Miss' : 'Live';

          const chip = el('button', `pickem-chip flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer ${statusStyle}`);
          chip.type = 'button';
          chip.title = 'Click to remove';
          chip.addEventListener('click', () => {
            picks[bucket.id] = picks[bucket.id].filter((x) => x !== item.id);
            persist();
            renderAll();
          });

          const left = el('div', 'flex items-center gap-2 min-w-0');
          left.append(createTeamLogoImg(team, 'w-4 h-4'), el('span', 'text-xs font-medium truncate', team.short));

          const right = el('div', 'flex items-center gap-2 shrink-0 font-mono text-[11px]');
          right.append(el('span', 'text-zinc-400', recordStr), el('span', 'font-medium', stateBadge));
          chip.append(left, right);
          grid.appendChild(chip);
        }
      }
      sec.appendChild(grid);
      nodes.push(sec);
    }

    pickemHudEl.replaceChildren(...nodes);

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
                ? 'bg-zinc-800 border-amber-500/50 text-zinc-50'
                : 'bg-zinc-900 border-white/15 text-zinc-200'
              : 'bg-[#09090b] border-white/[0.07] hover:border-white/20 text-zinc-300'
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
          el('div', 'text-xs font-medium truncate text-zinc-100', st.short),
          el('div', 'text-[11px] font-mono text-zinc-500', `${st.wins}-${st.losses} · BH ${st.buchholz >= 0 ? `+${st.buchholz}` : st.buchholz}`),
        );

        btn.appendChild(left);
        if (badge) {
          const bColor =
            badge === '3-0'
              ? 'bg-amber-500/15 text-amber-300'
              : badge === '0-3'
                ? 'bg-rose-500/15 text-rose-300'
                : 'bg-emerald-500/15 text-emerald-300';
          btn.appendChild(el('span', `text-[10px] font-mono font-medium px-1.5 py-0.5 rounded ${bColor}`, badge));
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

    const baseMatches = liveS3Matches
      .filter((m) => m.round < 5)
      .map((m) =>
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
        const wSeed = br.seededTeams.find((tm) => tm.id === winner.id);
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

      const card = el('div', 'p-3.5 rounded-xl bg-[#111113] border border-white/[0.08] space-y-2');
      card.appendChild(el('div', 'text-xs font-medium text-zinc-400', `${teamA.short} vs ${teamB.short} · Decider`));

      for (const [team, imp] of [[teamA, impA], [teamB, impB]]) {
        const isPicked = m.winnerId === team.id;
        const row = el(
          'button',
          `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
            isPicked
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : 'bg-[#09090b] border-white/[0.07] hover:border-white/20 text-zinc-300'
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
          el('span', 'text-xs font-medium truncate', `${team.short} wins → QF #${imp.seedNum} vs ${imp.oppShort}`),
        );
        row.append(left, el('span', 'text-[11px] font-mono text-zinc-400 shrink-0', `${imp.pickemHits}/5`));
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
      .sort((a, b) => b[0] - a[0])
      .map(([roundNum, matches]) => {
        const col = el('div', 'space-y-3');
        const isLiveR5 = roundNum === 5 && ctx.key === 'stage3';
        const header = el('div', 'flex items-center justify-between px-0.5');
        header.append(
          el('span', 'text-sm font-semibold text-zinc-100', `Round ${roundNum}`),
          el(
            'span',
            `text-[11px] font-mono px-2 py-0.5 rounded-full border ${
              isLiveR5
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-zinc-900 border-white/[0.08] text-zinc-400'
            }`,
            isLiveR5 ? 'Deciders (Dec 6)' : `${matches.length} matches`,
          ),
        );
        col.appendChild(header);

        const matchGrid = el('div', 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5');
        for (const m of matches) {
          const teamA = SINGAPORE_TEAMS[m.teamA];
          const teamB = SINGAPORE_TEAMS[m.teamB];
          if (!teamA || !teamB) continue;
          const canClick = (isLiveR5 && !m.status?.includes('finished')) || (ctx.isInteractiveSwiss && state.sandboxUnlocked) || (isLiveR5 && !liveS3Matches.find((x) => x.id === m.id && x.winnerId));

          const card = el(
            'div',
            `p-3 rounded-xl border transition-colors ${
              m.status === 'live'
                ? 'bg-[#141418] border-emerald-500/35'
                : 'bg-[#09090b] border-white/[0.08]'
            }`,
          );
          const meta = el('div', 'flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 mb-2');
          meta.append(
            el('span', m.status === 'live' ? 'text-emerald-400 font-medium' : 'text-zinc-400', m.status === 'live' ? `● LIVE · Bo${m.bo}` : `${m.pool ? `${m.pool} · ` : ''}Bo${m.bo}`),
            el('span', 'truncate', m.maps || m.date || ''),
          );
          card.appendChild(meta);

          const teamRow = (team, otherId, scoreVal) => {
            const isWin = m.winnerId === team.id;
            const isLoss = m.winnerId === otherId;
            const btn = el(
              'button',
              `w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                canClick ? 'cursor-pointer hover:border-white/25' : 'cursor-default'
              } ${
                isWin
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-zinc-50'
                  : isLoss
                    ? 'bg-transparent border-transparent text-zinc-500'
                    : 'bg-[#111113] border-white/[0.07] text-zinc-200'
              }`,
            );
            btn.type = 'button';
            if (canClick) {
              btn.addEventListener('click', () => {
                if (isLiveR5 && !state.sandboxUnlocked) {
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
              createTeamLogoImg(team, 'w-4 h-4'),
              el('span', 'text-xs font-medium truncate', team.name),
            );
            const scoreLabel = scoreVal !== null && scoreVal !== undefined ? String(scoreVal) : isWin ? 'W' : isLoss ? 'L' : canClick ? 'Pick' : '—';
            btn.append(l, el('span', `text-[11px] font-mono font-semibold ${isWin ? 'text-emerald-400' : 'text-zinc-400'}`, scoreLabel));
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
      const fixed = liveS3Matches
        .filter((m) => m.round < 5 || m.winnerId)
        .map((m) =>
          state.sandboxUnlocked && state.simSandboxOverrides[m.id]
            ? { ...m, winnerId: state.simSandboxOverrides[m.id] }
            : m,
        );
      mcCache = runStageMonteCarlo(STAGE_3_TEAMS, fixed, 1000);
    }

    const rows = ctx.standings.map((st, idx) => {
      const team = SINGAPORE_TEAMS[st.id] || st;
      const tr = el('tr', 'border-b border-white/[0.06] hover:bg-white/[0.02] transition-colors');
      const statusBadge =
        st.status === 'qualified'
          ? { text: 'Qualified', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25' }
          : st.status === 'eliminated'
            ? { text: 'Eliminated', cls: 'bg-rose-500/10 text-rose-300 border-rose-500/25' }
            : { text: 'Round 5', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/25' };

      const cRank = el('td', 'py-2.5 px-3 font-mono text-xs text-zinc-500', `#${idx + 1}`);
      const cTeam = el('td', 'py-2.5 px-3');
      const tFlex = el('div', 'flex items-center gap-2.5');
      tFlex.append(
        createTeamLogoImg(team, 'w-5 h-5'),
        el('span', 'text-xs sm:text-sm font-medium text-zinc-100', team.name),
        el('span', 'text-[11px] font-mono text-zinc-500 hidden sm:inline', `#${st.seed}`),
      );
      cTeam.appendChild(tFlex);

      const cRec = el('td', 'py-2.5 px-3 font-mono text-xs font-semibold text-zinc-100', `${st.wins}–${st.losses}`);
      const cBh = el(
        'td',
        `py-2.5 px-3 font-mono text-xs ${st.buchholz > 0 ? 'text-emerald-400' : st.buchholz < 0 ? 'text-rose-400' : 'text-zinc-500'}`,
        ctx.isInteractiveSwiss ? (st.buchholz > 0 ? `+${st.buchholz}` : `${st.buchholz}`) : 'Official',
      );
      const mcVal = ctx.key === 'stage3' && mcCache?.[st.id] ? `${mcCache[st.id].qualifyPct}%` : st.status === 'qualified' ? '100%' : '0%';
      const cMc = el('td', 'py-2.5 px-3 font-mono text-xs text-zinc-300', mcVal);
      const cStatus = el('td', 'py-2.5 px-3');
      cStatus.appendChild(el('span', `inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.cls}`, statusBadge.text));

      tr.append(cRank, cTeam, cRec, cBh, cMc, cStatus);
      return tr;
    });

    standingsBodyEl.replaceChildren(...rows);
  }

  function renderPlayoffsBracket(standings) {
    if (!bracketEl) return;
    const bracket = buildPlayoffsBracket(standings, getMergedPlayoffWinners());

    const makeMatchNode = (m, isGrandFinal = false) => {
      const box = el('div', `p-3.5 rounded-xl border ${isGrandFinal ? 'bg-amber-500/[0.04] border-amber-500/25' : 'bg-[#09090b] border-white/[0.08]'} space-y-2`);
      box.appendChild(el('div', 'flex items-center justify-between text-[11px] font-mono text-zinc-500', `${m.round}${m.bo ? ` · Bo${m.bo}` : ''}`));

      for (const [, teamObj, seedLabel] of [
        ['teamA', m.teamA, m.seedA ? `#${m.seedA}` : ''],
        ['teamB', m.teamB, m.seedB ? `#${m.seedB}` : ''],
      ]) {
        if (!teamObj) {
          box.appendChild(el('div', 'px-2.5 py-2 rounded-lg border border-dashed border-white/10 text-xs font-mono text-zinc-500', `${seedLabel ? `${seedLabel} ` : ''}TBD`));
          continue;
        }
        const team = SINGAPORE_TEAMS[teamObj.id] || teamObj;
        const isWin = m.winnerId === team.id;
        const btn = el(
          'button',
          `w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
            isWin
              ? 'bg-emerald-500/10 border-emerald-500/35 text-zinc-50'
              : 'bg-[#111113] border-white/[0.08] hover:border-white/25 text-zinc-200'
          }`,
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          state.simPlayoffWinners[m.id] = team.id;
          if (m.id === 'gf') state.pickems.playoffs.gf = team.id;
          else if (m.id.startsWith('qf')) state.pickems.playoffs.qf[m.id] = team.id;
          else if (m.id.startsWith('sf')) state.pickems.playoffs.sf[m.id] = team.id;
          persist();
          renderAll();
        });

        const left = el('div', 'flex items-center gap-2 min-w-0');
        if (seedLabel) left.appendChild(el('span', 'text-[11px] font-mono text-zinc-400', seedLabel));
        left.append(createTeamLogoImg(team, 'w-5 h-5'), el('span', 'text-xs font-medium truncate', team.name));
        btn.append(left, el('span', `text-[11px] font-mono ${isWin ? 'text-emerald-400' : 'text-zinc-500'}`, isWin ? 'Advance' : 'Pick'));
        box.appendChild(btn);
      }
      return box;
    };

    const colQF = el('div', 'space-y-3');
    colQF.appendChild(el('div', 'text-xs font-medium text-zinc-400', 'Quarterfinals · Dec 10–11'));
    bracket.qf.forEach((q) => colQF.appendChild(makeMatchNode(q)));

    const colSF = el('div', 'space-y-3 flex flex-col justify-around');
    colSF.appendChild(el('div', 'text-xs font-medium text-zinc-400', 'Semifinals · Dec 12'));
    bracket.sf.forEach((s) => colSF.appendChild(makeMatchNode(s)));

    const colGF = el('div', 'space-y-3 flex flex-col justify-center');
    colGF.appendChild(el('div', 'text-xs font-medium text-amber-400', 'Grand Final · Bo5 (Dec 13)'));
    colGF.appendChild(makeMatchNode(bracket.gf, true));

    if (bracket.gf.winnerTeam) {
      const chTeam = SINGAPORE_TEAMS[bracket.gf.winnerTeam.id];
      const banner = el('div', 'p-4 rounded-xl bg-zinc-900 border border-amber-500/30 flex items-center gap-3');
      banner.append(createTeamLogoImg(chTeam, 'w-8 h-8'), el('div', '', ''));
      banner.lastChild.append(
        el('div', 'text-xs text-amber-400 font-medium', 'Projected Champion'),
        el('div', 'text-lg font-semibold text-zinc-50 leading-tight', chTeam.name),
      );
      colGF.appendChild(banner);
    }

    bracketEl.replaceChildren(colQF, colSF, colGF);
  }

  function renderAll() {
    const ctx = getCurrentStageContext();

    if (liveStatusEl) {
      liveStatusEl.textContent = `${liveSyncSource === 'liquipedia-live' ? 'Live · Liquipedia' : 'Synced'} · ${formatSyncTime(liveSyncTime)}`;
    }

    stageTabs.forEach((btn) => {
      const act = btn.dataset.majorTab === state.activeTab;
      btn.classList.toggle('bg-zinc-800', act);
      btn.classList.toggle('text-zinc-50', act);
      btn.classList.toggle('text-zinc-400', !act);
    });

    slotBtns.forEach((btn) => {
      const act = btn.dataset.pickSlot === activePickSlot;
      btn.classList.toggle('bg-zinc-800', act);
      btn.classList.toggle('border-white/25', act);
      btn.classList.toggle('text-zinc-50', act);
      btn.classList.toggle('bg-[#09090b]', !act);
      btn.classList.toggle('border-white/[0.08]', !act);
      btn.classList.toggle('text-zinc-400', !act);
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

  async function syncLiveFromApi(manual = false) {
    if (typeof fetch !== 'function') return;
    if (syncLiveBtn) syncLiveBtn.textContent = '↻ Syncing...';
    let payload = null;

    // 1. Direct CORS-enabled Liquipedia API (zero backend proxy needed, live real-time Stage 3 + Playoffs)
    try {
      const cacheKey = 'cs2studio_lq_cache_v1';
      if (!manual && typeof sessionStorage !== 'undefined') {
        const cachedRaw = sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && Date.now() - Number(cached.ts || 0) < 90_000) {
            payload = cached.data;
          }
        }
      }
      if (!payload) {
        const lqBase = 'https://liquipedia.net/counterstrike/api.php?action=parse&prop=wikitext|revid&format=json&origin=*&page=';
        const [rS3, rPo] = await Promise.all([
          fetch(`${lqBase}${encodeURIComponent('PGL/2026/Singapore/Stage_3')}`, { headers: { Accept: 'application/json' } }),
          fetch(`${lqBase}${encodeURIComponent('PGL/2026/Singapore/Playoffs')}`, { headers: { Accept: 'application/json' } }),
        ]);
        if (rS3.ok && rPo.ok) {
          const [jS3, jPo] = await Promise.all([rS3.json(), rPo.json()]);
          const wtS3 = jS3?.parse?.wikitext?.['*'];
          const wtPo = jPo?.parse?.wikitext?.['*'];
          if (wtS3) {
            const parsedS3 = parseLiquipediaSwissStage(wtS3, 'stage3');
            if (parsedS3.length > 0) {
              payload = {
                ok: true,
                source: 'liquipedia-live',
                syncedAt: new Date().toISOString(),
                stage3Matches: parsedS3,
                playoffs: wtPo ? parseLiquipediaPlayoffs(wtPo) : undefined,
              };
              if (typeof sessionStorage !== 'undefined') {
                try {
                  sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: payload }));
                } catch {}
              }
            }
          }
        }
      }
    } catch {
      // Fallback to automated GitHub / static JSON snapshot below
    }

    // 2. Fallback: GitHub Action auto-synced raw JSON (updated every 30 min) or local static JSON
    if (!payload) {
      for (const url of [
        'https://raw.githubusercontent.com/HaKING06/CS2Studio/main/public/data/singapore2026.json',
        `/data/singapore2026.json?t=${Date.now()}`,
      ]) {
        try {
          const r2 = await fetch(url);
          if (r2.ok) {
            const j2 = await r2.json();
            if (j2?.ok && Array.isArray(j2.stage3Matches)) {
              payload = j2;
              break;
            }
          }
        } catch {
          // continue fallback chain
        }
      }
    }

    if (payload) {
      if (Array.isArray(payload.stage1Matches) && payload.stage1Matches.length > 0) liveS1Matches = payload.stage1Matches;
      if (Array.isArray(payload.stage2Matches) && payload.stage2Matches.length > 0) liveS2Matches = payload.stage2Matches;
      if (Array.isArray(payload.stage3Matches) && payload.stage3Matches.length > 0) liveS3Matches = payload.stage3Matches;
      if (payload.playoffs) livePlayoffs = payload.playoffs;
      liveSyncSource = payload.source || 'liquipedia-live';
      liveSyncTime = payload.syncedAt || new Date().toISOString();
      mcCache = null;
      renderAll();
      if (manual) notify('success', 'Synced latest official results from Liquipedia');
    } else if (manual) {
      notify('info', 'Using latest built-in official snapshot');
    }

    if (syncLiveBtn) syncLiveBtn.textContent = '↻ Refresh Live Data';
  }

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

  syncLiveBtn?.addEventListener('click', () => syncLiveFromApi(true));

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
    notify('info', 'Restored official tournament state');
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
    const fixed = liveS3Matches
      .filter((m) => m.round < 5 || m.winnerId)
      .map((m) =>
        state.sandboxUnlocked && state.simSandboxOverrides[m.id]
          ? { ...m, winnerId: state.simSandboxOverrides[m.id] }
          : m,
      );
    mcCache = runStageMonteCarlo(STAGE_3_TEAMS, fixed, 2000);
    renderAll();
    notify('success', 'Recalculated 2,000 Swiss Buchholz simulations!');
  });

  renderAll();
  syncLiveFromApi(false);
}
