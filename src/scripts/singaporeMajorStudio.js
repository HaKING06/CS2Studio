import {
  mergeMajorPayloadsNonRegressive,
  parseLiquipediaPlayoffs,
  parseLiquipediaSwissStage,
} from '../utils/liquipediaParser.js';
import liveSnapshot from '../utils/singaporeSnapshot.js';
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
  evaluatePlayoffsPickem,
  evaluateSwissPickem,
  evaluateViewerPassCoin,
  generateNextSwissMatches,
  getPlayoffsArchiveSummary,
  runStageMonteCarlo,
} from '../utils/swissEngine.js';
import { notify, t } from './clientBridge.js';

const MAJOR_STORAGE_KEY = 'cs2studio_singapore2026_v1';
const CURRENT_UI_PHASE = 'playoffs_2026_v2';

const tr = (key, fallback = '') => {
  const val = t(key);
  return val && val !== key ? val : fallback;
};

const DEFAULT_USER_MAJOR_STATE = {
  uiPhase: CURRENT_UI_PHASE,
  activeTab: 'playoffs',
  pickemOpen: false,
  coinTasksOpen: false,
  coinTasks: {
    passActivated: true,
    s1Placed: null,
    s2Placed: null,
    s3Placed: null,
    poPlaced: null,
  },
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
  savedAt: null,
};

function loadMajorState() {
  if (typeof localStorage === 'undefined') return structuredClone(DEFAULT_USER_MAJOR_STATE);
  try {
    const raw = localStorage.getItem(MAJOR_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_USER_MAJOR_STATE);
    const p = JSON.parse(raw);
    const shouldPromoteToPlayoffs = p.uiPhase !== CURRENT_UI_PHASE;
    return {
      uiPhase: CURRENT_UI_PHASE,
      activeTab: shouldPromoteToPlayoffs ? 'playoffs' : (p.activeTab || 'playoffs'),
      pickemOpen: typeof p.pickemOpen === 'boolean' && !shouldPromoteToPlayoffs ? p.pickemOpen : false,
      coinTasksOpen: typeof p.coinTasksOpen === 'boolean' && !shouldPromoteToPlayoffs ? p.coinTasksOpen : false,
      coinTasks: {
        ...DEFAULT_USER_MAJOR_STATE.coinTasks,
        ...(p.coinTasks || {}),
      },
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
      savedAt: p.savedAt || null,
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

function formatSyncDateTime(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr || 'Snapshot');
    return d.toLocaleString(undefined, {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(isoStr || 'Snapshot');
  }
}

export function mountSingaporeMajorPage() {
  const rootEl = document.getElementById('singapore-major-root');
  if (!rootEl) return;

  const state = loadMajorState();
  const persist = () => saveMajorState(state);

  // Live reactive datasets initialized from static Liquipedia snapshot & merged non-regressively
  let liveS1Matches = [...STAGE_1_OFFICIAL_MATCHES];
  let liveS2Matches = [...STAGE_2_OFFICIAL_MATCHES];
  let liveS3Matches = [...STAGE_3_OFFICIAL_MATCHES];
  let livePlayoffs = PLAYOFFS_OFFICIAL || { qf: [], sf: [], gf: null, thirdPlace: null };
  let liveSyncSource = liveSnapshot?.source || 'liquipedia-snapshot';
  let liveSyncTime = MAJOR_META.snapshotDate;
  let liveRevisions = { ...(liveSnapshot?.revisions || {}) };
  let liveFetchWarning = false;

  let activePickSlot = 'advance';
  let activePoSlot = 'qf';
  let mcCache = null;

  const stageTabs = document.querySelectorAll('[data-major-tab]');
  const slotBtns = document.querySelectorAll('[data-pick-slot]');
  const poSlotBtns = document.querySelectorAll('[data-po-slot]');
  const swissSlotsWrap = document.getElementById('major-swiss-slots');
  const playoffSlotsWrap = document.getElementById('major-playoff-slots');
  const saveStampEl = document.getElementById('major-save-stamp');
  const savePicksBtn = document.getElementById('btn-save-picks');
  const applyPoSimBtn = document.getElementById('btn-apply-po-sim');
  const whatIfWrapEl = document.getElementById('major-whatif-wrap');
  const sandboxToggle = document.getElementById('major-sandbox-toggle');
  const syncLiveBtn = document.getElementById('btn-sync-live');
  const liveStatusEl = document.getElementById('major-live-status');
  const statusPillEl = document.getElementById('major-status-pill');
  const liveDotEl = document.getElementById('major-live-dot');
  const heroTitleEl = document.getElementById('major-hero-title');
  const heroSubtitleEl = document.getElementById('major-hero-subtitle');
  const modeBannerEl = document.getElementById('major-mode-banner');
  const restoreOfficialTopBtn = document.getElementById('btn-restore-official-top');
  const bracketSourceBadgeEl = document.getElementById('major-bracket-source-badge');
  const syncSourceNoteEl = document.getElementById('major-sync-source-note');
  const archiveBannerEl = document.getElementById('major-archive-banner');
  const playoffsPanelTitleEl = document.getElementById('major-playoffs-panel-title');
  const playoffsPanelDescEl = document.getElementById('major-playoffs-panel-desc');
  const clearPicksBtn = document.getElementById('btn-clear-picks');
  const resetSimBtn = document.getElementById('btn-reset-sim');
  const autoFillBtn = document.getElementById('btn-autofill-picks');
  const sharePickemBtn = document.getElementById('btn-share-pickem');
  const runMcBtn = document.getElementById('btn-run-mc');

  const coinBadgePillEl = document.getElementById('major-coin-badge-pill');
  const coinNextHintEl = document.getElementById('major-coin-next-hint');
  const coinQuickChecksEl = document.getElementById('major-coin-quick-checks');
  const toggleCoinTasksBtn = document.getElementById('btn-toggle-coin-tasks');
  const coinTasksBodyEl = document.getElementById('major-coin-tasks-body');
  const togglePickemBtn = document.getElementById('btn-toggle-pickem');
  const pickemBodyEl = document.getElementById('major-pickem-body');
  const pickemSummaryPillEl = document.getElementById('major-pickem-summary-pill');
  const pickemMiniStripEl = document.getElementById('major-pickem-mini-strip');

  const coinSummaryEl = document.getElementById('major-coin-summary');
  const pickemHudEl = document.getElementById('major-pickem-comparison');
  const rosterTrayEl = document.getElementById('major-team-tray');
  const roundsBoardEl = document.getElementById('major-rounds-board');
  const impactStripEl = document.getElementById('major-impact-insights');
  const standingsBodyEl = document.getElementById('major-standings-body');
  const bracketEl = document.getElementById('major-playoffs-bracket');
  const swissPanelWrap = document.getElementById('major-swiss-container');
  const playoffsPanelWrap = document.getElementById('major-playoffs-container');
  const standingsWrapEl = document.getElementById('major-standings-wrap');
  const stageHeaderTitleEl = document.getElementById('major-stage-heading');
  const stageHeaderSubEl = document.getElementById('major-stage-subheading');
  let pglResizeObserver = null;

  function drawSwissConnectors(treeEl) {
    if (!treeEl) return;
    const prevSvg = treeEl.querySelector(':scope > svg.pgl-connector-svg');
    if (prevSvg) prevSvg.remove();

    const treeRect = treeEl.getBoundingClientRect();
    if (!treeRect.width || !treeRect.height) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'pgl-connector-svg pointer-events-none absolute inset-0 w-full h-full z-[1]');
    svg.setAttribute('viewBox', `0 0 ${treeRect.width} ${treeRect.height}`);
    svg.setAttribute('aria-hidden', 'true');

    const edges = [
      ['r1-0-0', 'r2-1-0'],
      ['r1-0-0', 'r2-0-1'],
      ['r2-1-0', 'r3-2-0'],
      ['r2-1-0', 'r3-1-1'],
      ['r2-0-1', 'r3-1-1'],
      ['r2-0-1', 'r3-0-2'],
      ['r3-2-0', 'q-3-0'],
      ['r3-2-0', 'r4-2-1'],
      ['r3-1-1', 'r4-2-1'],
      ['r3-1-1', 'r4-1-2'],
      ['r3-0-2', 'r4-1-2'],
      ['r3-0-2', 'e-0-3'],
      ['r4-2-1', 'q-3-1'],
      ['r4-2-1', 'r5-2-2'],
      ['r4-1-2', 'r5-2-2'],
      ['r4-1-2', 'e-1-3'],
      ['r5-2-2', 'q-3-2'],
      ['r5-2-2', 'e-2-3'],
    ];

    for (const [fromId, toId] of edges) {
      const aEl = treeEl.querySelector(`[data-pgl-node="${fromId}"]`);
      const bEl = treeEl.querySelector(`[data-pgl-node="${toId}"]`);
      if (!aEl || !bEl) continue;

      const aRect = aEl.getBoundingClientRect();
      const bRect = bEl.getBoundingClientRect();
      const x1 = aRect.right - treeRect.left;
      const y1 = aRect.top + aRect.height / 2 - treeRect.top;
      const x2 = bRect.left - treeRect.left;
      const y2 = bRect.top + bRect.height / 2 - treeRect.top;
      const midX = x1 + (x2 - x1) / 2;

      const pathEl = document.createElementNS(svgNS, 'path');
      pathEl.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} H ${midX.toFixed(1)} V ${y2.toFixed(1)} H ${x2.toFixed(1)}`);
      pathEl.setAttribute('fill', 'none');
      pathEl.setAttribute('stroke', 'rgba(255,255,255,0.16)');
      pathEl.setAttribute('stroke-width', '1.25');
      svg.appendChild(pathEl);
    }

    treeEl.prepend(svg);
  }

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
    const isS3Done = s3.standings.filter((x) => x.status === 'qualified').length >= 8 && !state.sandboxUnlocked;
    const poDone = Boolean(!state.sandboxUnlocked && livePlayoffs?.gf?.winnerId && livePlayoffs?.gf?.status === 'finished');
    return {
      key: state.activeTab === 'playoffs' ? 'playoffs' : 'stage3',
      title: state.activeTab === 'playoffs'
        ? (poDone ? tr('singapore.archiveTitle', 'PGL Major Singapore 2026 — Official Results Archive') : (t('singapore.playoffsTitle') || 'Champions Stage — Singapore Indoor Stadium (Dec 10–13)'))
        : (t('singapore.stage3Title') || 'Stage 3 — Elimination Swiss (Dec 2–6)'),
      subtitle: state.activeTab === 'playoffs'
        ? (poDone ? tr('singapore.archiveDesc', 'Tournament concluded — view verified Champion, map scores, 3rd Place result & your saved Pick’Em Coin.') : (t('singapore.playoffsDesc') || 'Official Quarterfinals (Bo3), Semifinals (Bo3) & Bo5 Grand Final.'))
        : isS3Done
          ? (t('singapore.stage3CompletedDesc') || 'Stage 3 concluded (Dec 2–6) — all 33 matches finished & top 8 teams qualified for Playoffs.')
          : (t('singapore.stage3Desc') || 'Official matches auto-synced from Liquipedia. Pick undecided Round 5 winners to preview Quarterfinals.'),
      teams: STAGE_3_TEAMS,
      standings: s3.standings,
      r4Standings: s3.r4Standings,
      matches: s3.matches,
      r5Pairings: s3.r5Pairings,
      isInteractiveSwiss: true,
      isS3Done,
      poDone,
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
      state.savedAt = new Date().toISOString();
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
    state.savedAt = new Date().toISOString();
    persist();
    renderAll();
  }

  function getPlayoffBracketsPair(s3Standings) {
    const officialObj = state.sandboxUnlocked ? null : livePlayoffs;
    const simBracket = buildPlayoffsBracket(s3Standings, getMergedPlayoffWinners(), officialObj);
    const officialOnlyBracket = buildPlayoffsBracket(s3Standings, {}, officialObj);
    const userPicksMap = {
      ...(state.pickems.playoffs.qf || {}),
      ...(state.pickems.playoffs.sf || {}),
      gf: state.pickems.playoffs.gf || null,
    };
    const userBracket = buildPlayoffsBracket(s3Standings, userPicksMap, officialObj);
    return { simBracket, officialOnlyBracket, userBracket };
  }

  const getTierDisplay = (tierKey) => ({
    diamond: tr('singapore.coinDiamond', 'Diamond'),
    gold: tr('singapore.coinGold', 'Gold'),
    silver: tr('singapore.coinSilver', 'Silver'),
    bronze: tr('singapore.coinBronze', 'Bronze'),
    none: tr('singapore.coinInactive', 'No Pass'),
  }[tierKey] || 'Bronze');

  const getTierToneClass = (tierKey) => ({
    diamond: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
    gold: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    silver: 'bg-slate-300/15 border-slate-300/35 text-slate-200',
    bronze: 'bg-orange-500/15 border-orange-500/35 text-orange-300',
    none: 'bg-[#09090b] border-white/[0.08] text-zinc-400',
  }[tierKey] || 'bg-[#09090b] border-white/[0.08] text-zinc-300');

  function getFullCoinStatus(s3Standings) {
    const s1Eval = evaluateSwissPickem(state.pickems.stage1, stageResultsToStandings(STAGE_1_TEAMS, STAGE_1_OFFICIAL_RESULTS));
    const s2Eval = evaluateSwissPickem(state.pickems.stage2, stageResultsToStandings(STAGE_2_TEAMS, STAGE_2_OFFICIAL_RESULTS));
    const s3Eval = evaluateSwissPickem(state.pickems.stage3, s3Standings);
    const isS3Done = s3Standings.filter((x) => x.status === 'qualified').length >= 8 && !state.sandboxUnlocked;
    const { officialOnlyBracket } = getPlayoffBracketsPair(s3Standings);
    const poEval = evaluatePlayoffsPickem(state.pickems.playoffs, officialOnlyBracket);
    const coinEval = evaluateViewerPassCoin(state.coinTasks, s1Eval, s2Eval, s3Eval, poEval, officialOnlyBracket, isS3Done);
    return { s1Eval, s2Eval, s3Eval, poEval, coinEval, officialOnlyBracket, isS3Done };
  }

  function renderCoinSummary(status) {
    if (!coinSummaryEl) return;
    const { s1Eval, s2Eval, s3Eval, poEval, coinEval, officialOnlyBracket, isS3Done } = status;

    const doneStr = tr('singapore.doneBadge', 'Done');
    const liveStr = tr('singapore.liveBadge', 'Live');
    const ptsStr = tr('singapore.pointsShort', 'Pts');
    const hasPoResults = officialOnlyBracket.qf.some((m) => m.winnerId);
    const tierName = getTierDisplay(coinEval.tierKey);

    const items = [
      { label: tr('singapore.stageTab1', 'Stage 1'), score: `${s1Eval.hits}/10${s1Eval.pointEarned ? ' ✓' : ''}`, ok: s1Eval.pointEarned },
      { label: tr('singapore.stageTab2', 'Stage 2'), score: `${s2Eval.hits}/10${s2Eval.pointEarned ? ' ✓' : ''}`, ok: s2Eval.pointEarned },
      {
        label: tr('singapore.stageTab3', 'Stage 3'),
        score: isS3Done ? `${s3Eval.hits}/10${s3Eval.pointEarned ? ' ✓' : ''}` : `${s3Eval.hits}/10 (${s3Eval.alive} ${liveStr})`,
        ok: s3Eval.pointEarned,
      },
      {
        label: tr('singapore.stageTabPlayoffs', 'Playoffs'),
        score: hasPoResults ? `${poEval.pointsEarned}/3 ${ptsStr}` : `${poEval.filledCount}/7`,
        ok: poEval.pointsEarned >= 2 || (!hasPoResults && poEval.filledCount === 7),
      },
      {
        label: tr('singapore.coinTierLabel', 'Coin Tier'),
        score: `${tierName} (${coinEval.completed}/11)`,
        customCls: getTierToneClass(coinEval.tierKey),
        isCoinCard: true,
      },
    ];

    coinSummaryEl.replaceChildren(
      ...items.map((item) => {
        const tag = item.isCoinCard ? 'button' : 'div';
        const baseCls = item.customCls
          ? item.customCls
          : item.ok
            ? 'bg-emerald-500/[0.07] border-emerald-500/25 text-emerald-300'
            : 'bg-[#09090b] border-white/[0.08] text-zinc-300';
        const box = el(tag, `min-w-0 overflow-hidden px-3 py-2 rounded-xl border text-left ${baseCls} ${item.isCoinCard ? 'cursor-pointer hover:brightness-110 transition-all' : ''}`);
        if (item.isCoinCard) {
          box.type = 'button';
          box.addEventListener('click', () => {
            state.coinTasksOpen = !state.coinTasksOpen;
            persist();
            renderAll();
          });
        }
        box.appendChild(el('div', 'text-[10px] font-medium text-zinc-500 truncate', item.label));
        box.appendChild(el('div', 'text-xs sm:text-sm font-mono font-semibold mt-0.5 truncate', item.score));
        return box;
      }),
    );
  }

  function renderCoinTasksPanel(status) {
    const { coinEval } = status;
    const tierName = getTierDisplay(coinEval.tierKey);
    const medalIcon = coinEval.tierKey === 'diamond' ? '💎' : coinEval.tierKey === 'gold' ? '🥇' : coinEval.tierKey === 'silver' ? '🥈' : coinEval.tierKey === 'bronze' ? '🥉' : '⚪';

    if (coinBadgePillEl) {
      coinBadgePillEl.className = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap ${getTierToneClass(coinEval.tierKey)}`;
      coinBadgePillEl.textContent = `${medalIcon} ${tierName} · ${coinEval.completed}/11`;
    }

    if (coinNextHintEl) {
      const units = tr('singapore.tasksUnit', 'tasks');
      if (coinEval.nextTier) {
        coinNextHintEl.textContent = `${tr('singapore.nextTierHint', 'Next:')} ${getTierDisplay(coinEval.nextTier.key)} (${coinEval.nextTier.target}/11 · +${coinEval.nextTier.remaining} ${units}) · ${tr('singapore.maxTierHint', 'Max:')} ${coinEval.maxPossible}/11 ${getTierDisplay(coinEval.maxTierKey)}`;
      } else {
        coinNextHintEl.textContent = `${getTierDisplay('diamond')} · 11/11 ✓`;
      }
    }

    const preTaskDefs = [
      { id: 'passActivated', short: tr('singapore.pillPass', 'Pass'), label: tr('singapore.taskPass', 'Viewer Pass activated (+1)') },
      { id: 's1Placed', short: tr('singapore.pillS1', 'S1'), label: tr('singapore.taskS1Lock', 'Stage 1 (10/10) locked before start') },
      { id: 's2Placed', short: tr('singapore.pillS2', 'S2'), label: tr('singapore.taskS2Lock', 'Stage 2 (10/10) locked before start') },
      { id: 's3Placed', short: tr('singapore.pillS3', 'S3'), label: tr('singapore.taskS3Lock', 'Stage 3 (10/10) locked before start') },
      { id: 'poPlaced', short: tr('singapore.pillPo', 'PO'), label: tr('singapore.taskPoLock', 'Playoffs (7/7) locked before Dec 10') },
    ];

    const togglePreTask = (taskId) => {
      const currentVal = Boolean(coinEval.resolvedTasks[taskId]);
      state.coinTasks[taskId] = !currentVal;
      state.savedAt = new Date().toISOString();
      persist();
      renderAll();
    };

    if (coinQuickChecksEl) {
      coinQuickChecksEl.replaceChildren(
        ...preTaskDefs.map((def) => {
          const checked = Boolean(coinEval.resolvedTasks[def.id]);
          const btn = el(
            'button',
            `inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
              checked
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-[#09090b] border-white/10 hover:border-white/25 text-zinc-400'
            }`,
          );
          btn.type = 'button';
          btn.title = def.label;
          btn.setAttribute('data-coin-task', def.id);
          btn.setAttribute('aria-pressed', checked ? 'true' : 'false');
          btn.append(el('span', 'font-mono', checked ? '☑' : '☐'), el('span', '', def.short));
          btn.addEventListener('click', () => togglePreTask(def.id));
          return btn;
        }),
      );
    }

    if (toggleCoinTasksBtn) {
      toggleCoinTasksBtn.setAttribute('aria-expanded', state.coinTasksOpen ? 'true' : 'false');
      toggleCoinTasksBtn.textContent = state.coinTasksOpen
        ? `${tr('singapore.hideTasksBtn', 'Hide')} ▴`
        : `${tr('singapore.showTasksBtn', '11 Challenges')} ▾`;
    }

    if (coinTasksBodyEl) {
      coinTasksBodyEl.classList.toggle('hidden', !state.coinTasksOpen);
      if (state.coinTasksOpen) {
        const grid = el('div', 'grid grid-cols-1 lg:grid-cols-2 gap-4');

        // Left: 5 Pre-Stage In-Game Lock Checkboxes
        const preCard = el('div', 'cs2-surface-well p-3.5 space-y-2');
        preCard.appendChild(el('div', 'text-xs font-semibold text-zinc-200', tr('singapore.preStageGroupTitle', 'In-Game Pre-Stage Locks (Manual Check)')));
        preCard.appendChild(el('p', 'text-[11px] text-zinc-400 pb-1', tr('singapore.coinTasksHint', 'Check pre-stage tasks you locked in-game before deadlines.')));
        for (const def of preTaskDefs) {
          const checked = Boolean(coinEval.resolvedTasks[def.id]);
          const row = el(
            'label',
            `flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
              checked
                ? 'bg-emerald-500/[0.08] border-emerald-500/30 text-zinc-100'
                : 'bg-[#111113] border-white/[0.08] hover:border-white/20 text-zinc-400'
            }`,
          );
          const left = el('div', 'flex items-center gap-2 min-w-0');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = checked;
          cb.className = 'accent-emerald-500 w-3.5 h-3.5 cursor-pointer shrink-0';
          cb.addEventListener('change', () => {
            state.coinTasks[def.id] = cb.checked;
            state.savedAt = new Date().toISOString();
            persist();
            renderAll();
          });
          left.append(cb, el('span', 'text-xs truncate', def.label));
          row.append(left, el('span', `text-[11px] font-mono shrink-0 ${checked ? 'text-emerald-400' : 'text-zinc-500'}`, checked ? '+1 ✓' : '0/1'));
          preCard.appendChild(row);
        }

        // Right: 6 Live Match Result Challenges
        const liveCard = el('div', 'cs2-surface-well p-3.5 space-y-2');
        liveCard.appendChild(el('div', 'text-xs font-semibold text-zinc-200 pb-1', tr('singapore.liveResultsGroupTitle', 'Live Match Result Challenges (Auto)')));
        const matchDefs = [
          { id: 's1Correct', label: tr('singapore.taskS1Win', 'Stage 1: 5/10 correct picks') },
          { id: 's2Correct', label: tr('singapore.taskS2Win', 'Stage 2: 5/10 correct picks') },
          { id: 's3Correct', label: tr('singapore.taskS3Win', 'Stage 3: 5/10 correct picks') },
          { id: 'qfCorrect', label: tr('singapore.taskQfWin', 'Quarterfinals: 2/4 correct') },
          { id: 'sfCorrect', label: tr('singapore.taskSfWin', 'Semifinals: 1/2 correct') },
          { id: 'gfCorrect', label: tr('singapore.taskGfWin', 'Grand Final Champion correct') },
        ];
        for (const md of matchDefs) {
          const ch = coinEval.challenges.find((c) => c.id === md.id);
          const done = Boolean(ch?.done);
          const miss = Boolean(ch?.lockedMiss);
          const row = el(
            'div',
            `flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs ${
              done
                ? 'bg-emerald-500/[0.08] border-emerald-500/30 text-emerald-200'
                : miss
                  ? 'bg-rose-500/[0.06] border-rose-500/20 text-zinc-400'
                  : 'bg-[#111113] border-white/[0.08] text-zinc-300'
            }`,
          );
          const icon = done ? '✓' : miss ? '✗' : '⏳';
          const left = el('div', 'flex items-center gap-2 min-w-0');
          left.append(el('span', `font-mono shrink-0 ${done ? 'text-emerald-400' : miss ? 'text-rose-400' : 'text-amber-400'}`, icon), el('span', 'truncate', md.label));
          row.append(left, el('span', 'text-[11px] font-mono text-zinc-400 shrink-0', `${ch?.score || '—'} · ${done ? '+1' : '0'}`));
          liveCard.appendChild(row);
        }

        // Tier Progress Milestones Bar
        const milestones = el('div', 'grid grid-cols-4 gap-1.5 pt-1 text-center text-[11px] font-mono');
        for (const [k, minReq] of [['bronze', 1], ['silver', 4], ['gold', 8], ['diamond', 11]]) {
          const reached = coinEval.completed >= minReq;
          milestones.appendChild(
            el(
              'div',
              `px-2 py-1.5 rounded-lg border ${reached ? getTierToneClass(k) : 'bg-[#111113] border-white/[0.06] text-zinc-500'}`,
              `${getTierDisplay(k)} (${minReq}+)`,
            ),
          );
        }
        liveCard.appendChild(milestones);

        grid.append(preCard, liveCard);
        coinTasksBodyEl.replaceChildren(grid);
      }
    }
  }

  function renderPickemDrawerHeader(ctx, status) {
    const { s1Eval, s2Eval, s3Eval, poEval } = status;
    const isPo = ctx.key === 'playoffs';
    const swissEval = ctx.key === 'stage1' ? s1Eval : ctx.key === 'stage2' ? s2Eval : s3Eval;

    if (pickemSummaryPillEl) {
      if (isPo) {
        pickemSummaryPillEl.textContent = `${poEval.filledCount}/7 · ${poEval.pointsEarned}/3 ${tr('singapore.pointsShort', 'Pts')}`;
        pickemSummaryPillEl.className = `text-[11px] font-mono px-2 py-0.5 rounded-full border ${
          poEval.filledCount === 7
            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
            : 'bg-zinc-900 border-white/10 text-zinc-300'
        }`;
      } else {
        pickemSummaryPillEl.textContent = `${swissEval.totalPicked}/10 · ${swissEval.hits}/10${swissEval.pointEarned ? ' ✓' : ''}`;
        pickemSummaryPillEl.className = `text-[11px] font-mono px-2 py-0.5 rounded-full border ${
          swissEval.pointEarned
            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
            : 'bg-zinc-900 border-white/10 text-zinc-300'
        }`;
      }
    }

    if (pickemMiniStripEl) {
      const miniIds = isPo
        ? ['qf1', 'qf2', 'qf3', 'qf4'].map((k) => state.pickems.playoffs.qf?.[k]).filter(Boolean)
        : [
            ...(state.pickems[ctx.key]?.threeZero || []),
            ...(state.pickems[ctx.key]?.advance || []).slice(0, 3),
          ];
      const champId = isPo ? state.pickems.playoffs.gf : null;
      const nodes = miniIds.map((id) => {
        const tm = SINGAPORE_TEAMS[id];
        if (!tm) return null;
        const badge = el('span', 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#09090b] border border-white/[0.08] text-[10px] font-mono text-zinc-300');
        badge.append(createTeamLogoImg(tm, 'w-3 h-3'), el('span', '', tm.short));
        return badge;
      }).filter(Boolean);
      if (champId && SINGAPORE_TEAMS[champId]) {
        const cm = SINGAPORE_TEAMS[champId];
        const cBadge = el('span', 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono text-amber-300');
        cBadge.append(el('span', '', '🏆'), createTeamLogoImg(cm, 'w-3 h-3'), el('span', '', cm.short));
        nodes.push(cBadge);
      }
      pickemMiniStripEl.replaceChildren(...nodes);
    }

    if (togglePickemBtn) {
      togglePickemBtn.setAttribute('aria-expanded', state.pickemOpen ? 'true' : 'false');
      togglePickemBtn.textContent = state.pickemOpen
        ? `${tr('singapore.closePickemBtn', 'Collapse')} ▴`
        : `${tr('singapore.openPickemBtn', 'Edit Pick’Em')} ▾`;
      togglePickemBtn.className = `px-3 py-1 rounded-lg border font-semibold cursor-pointer transition-colors whitespace-nowrap ${
        state.pickemOpen
          ? 'bg-zinc-800 border-white/25 text-zinc-100 hover:bg-zinc-700'
          : 'bg-amber-500/20 border-amber-500/45 text-amber-200 hover:bg-amber-500/30'
      }`;
    }

    if (pickemBodyEl) {
      pickemBodyEl.classList.toggle('hidden', !state.pickemOpen);
    }
  }

  function renderPickemPanel(ctx) {
    if (!pickemHudEl || !rosterTrayEl) return;

    if (ctx.key === 'playoffs') {
      rosterTrayEl.className = 'grid grid-cols-1 gap-2.5';
      const { simBracket, officialOnlyBracket, userBracket } = getPlayoffBracketsPair(ctx.standings);
      const poEval = evaluatePlayoffsPickem(state.pickems.playoffs, officialOnlyBracket);
      const picksPo = state.pickems.playoffs;

      const setPlayoffPick = (matchId, teamId) => {
        if (matchId.startsWith('qf')) {
          picksPo.qf[matchId] = teamId;
          // Keep downstream SF & GF picks valid if opposing side changed
          const nextUser = buildPlayoffsBracket(ctx.standings, { ...picksPo.qf, ...picksPo.sf, gf: picksPo.gf }, state.sandboxUnlocked ? null : livePlayoffs);
          ['sf1', 'sf2'].forEach((sid, idx) => {
            const sm = nextUser.sf[idx];
            if (picksPo.sf[sid] && sm.teamA?.id !== picksPo.sf[sid] && sm.teamB?.id !== picksPo.sf[sid]) {
              delete picksPo.sf[sid];
            }
          });
          if (picksPo.gf && picksPo.gf !== picksPo.sf.sf1 && picksPo.gf !== picksPo.sf.sf2) {
            picksPo.gf = null;
          }
        } else if (matchId.startsWith('sf')) {
          picksPo.sf[matchId] = teamId;
          if (picksPo.gf && picksPo.gf !== picksPo.sf.sf1 && picksPo.gf !== picksPo.sf.sf2) {
            picksPo.gf = null;
          }
        } else if (matchId === 'gf') {
          picksPo.gf = teamId;
        }
        state.savedAt = new Date().toISOString();
        persist();
        renderAll();
      };

      const trayNodes = [];
      const addGroupCard = (slotKey, title, matches) => {
        const isActiveGroup = activePoSlot === slotKey;
        const sec = el(
          'div',
          `p-3 rounded-xl border transition-colors space-y-2 ${
            isActiveGroup ? 'bg-[#0c0c0f] border-amber-500/35' : 'bg-[#09090b] border-white/[0.08]'
          }`,
        );
        sec.setAttribute('data-po-group', slotKey);
        sec.appendChild(el('div', 'text-[11px] font-mono font-semibold text-amber-300', title));

        for (const m of matches) {
          const pickedId = m.id === 'gf' ? picksPo.gf : m.id.startsWith('qf') ? picksPo.qf[m.id] : picksPo.sf[m.id];
          const row = el('div', 'grid grid-cols-[1fr_auto_1fr] items-center gap-1.5');
          const makeOptBtn = (teamObj, seedVal) => {
            if (!teamObj) {
              return el('div', 'px-2 py-2 rounded-lg border border-dashed border-white/10 text-[11px] font-mono text-zinc-500 text-center', 'TBD');
            }
            const tm = SINGAPORE_TEAMS[teamObj.id] || teamObj;
            const isPicked = pickedId === tm.id;
            const b = el(
              'button',
              `flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                isPicked
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200 font-semibold'
                  : 'bg-[#111113] border-white/10 hover:border-white/25 text-zinc-200'
              }`,
            );
            b.type = 'button';
            b.setAttribute('data-po-pick-btn', `${m.id}:${tm.id}`);
            if (seedVal) b.appendChild(el('span', 'text-[10px] font-mono text-zinc-400', `#${seedVal}`));
            b.append(createTeamLogoImg(tm, 'w-4 h-4'), el('span', 'truncate', tm.short));
            b.addEventListener('click', () => setPlayoffPick(m.id, tm.id));
            return b;
          };

          row.append(
            makeOptBtn(m.teamA, m.seedA),
            el('span', 'text-[10px] font-mono text-zinc-500 px-0.5', extractShortDateLabel(m.date, m.id.toUpperCase())),
            makeOptBtn(m.teamB, m.seedB),
          );
          sec.appendChild(row);
        }
        trayNodes.push(sec);
      };

      addGroupCard('qf', t('singapore.qfPickHeading') || 'Quarterfinals (Dec 10–11 · 2/4 = +1 Pt)', userBracket.qf);
      addGroupCard('sf', t('singapore.sfPickHeading') || 'Semifinals (Dec 12 · 1/2 = +1 Pt)', userBracket.sf);
      addGroupCard('gf', t('singapore.gfPickHeading') || 'Grand Final Winner (Dec 13 Bo5 · +1 Pt)', [userBracket.gf]);

      rosterTrayEl.replaceChildren(...trayNodes);

      // Right card: Playoff Pick'Em vs Live Official Results
      const hudNodes = [];
      const summaryBar = el('div', 'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]');
      summaryBar.appendChild(el('span', 'text-sm font-semibold text-zinc-100', t('singapore.pickemVsReality') || 'Your Pick’Em vs Live Reality'));
      summaryBar.appendChild(
        el(
          'span',
          `px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${
            poEval.pointsEarned >= 2
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'bg-zinc-900 text-zinc-300 border border-white/10'
          }`,
          `${poEval.filledCount}/7 · ${poEval.pointsEarned}/3 ${t('singapore.pointsShort') || 'Pts'}`,
        ),
      );
      hudNodes.push(summaryBar);

      const renderPoEvalBucket = (heading, entries, goalText, isWide = false) => {
        const sec = el('div', 'space-y-1.5');
        const hRow = el('div', 'flex items-center justify-between text-xs text-zinc-400');
        hRow.append(el('span', '', heading), el('span', 'font-mono text-[11px]', goalText));
        sec.appendChild(hRow);
        const grid = el('div', `grid grid-cols-1 ${isWide ? '' : 'sm:grid-cols-2'} gap-1.5`);
        for (const item of entries) {
          const team = item.pickedId ? SINGAPORE_TEAMS[item.pickedId] : null;
          const dateHint = extractShortDateLabel(item.match?.date, item.id.toUpperCase());
          const stClass =
            item.state === 'hit'
              ? 'bg-emerald-500/[0.08] border-emerald-500/30 text-emerald-300'
              : item.state === 'miss'
                ? 'bg-rose-500/[0.07] border-rose-500/25 text-rose-300/80 opacity-80'
                : item.state === 'pending'
                  ? 'bg-[#09090b] border-amber-500/25 text-zinc-100'
                  : 'bg-[#09090b] border-dashed border-white/10 text-zinc-500';
          const badgeTxt =
            item.state === 'hit'
              ? (t('singapore.hitBadge') || 'Hit')
              : item.state === 'miss'
                ? (t('singapore.missBadge') || 'Miss')
                : item.state === 'pending'
                  ? dateHint
                  : '—';

          if (!team) {
            grid.appendChild(el('div', `px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${stClass}`, `${item.id.toUpperCase()} · ${t('singapore.emptyPlayoffPick') || 'Not picked yet'}`));
            continue;
          }

          const chip = el('button', `pickem-chip flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer ${stClass}`);
          chip.type = 'button';
          chip.title = 'Click to remove pick';
          chip.addEventListener('click', () => {
            if (item.id === 'gf') state.pickems.playoffs.gf = null;
            else if (item.id.startsWith('sf')) delete state.pickems.playoffs.sf[item.id];
            else delete state.pickems.playoffs.qf[item.id];
            state.savedAt = new Date().toISOString();
            persist();
            renderAll();
          });

          const left = el('div', 'flex items-center gap-2 min-w-0');
          left.append(createTeamLogoImg(team, 'w-4 h-4'), el('span', 'text-xs font-medium truncate', team.name));
          chip.append(left, el('span', 'font-mono text-[11px] shrink-0', badgeTxt));
          grid.appendChild(chip);
        }
        sec.appendChild(grid);
        return sec;
      };

      hudNodes.push(renderPoEvalBucket(t('singapore.poSlotQf') || 'Quarterfinals', poEval.qfPicks, `${poEval.qfHits}/4 (2+)`));
      hudNodes.push(renderPoEvalBucket(t('singapore.poSlotSf') || 'Semifinals', poEval.sfPicks, `${poEval.sfHits}/2 (1+)`));

      // Champion Pick vs Simulated / Projected Champion comparison row
      const simChamp = simBracket.gf.winnerTeam ? SINGAPORE_TEAMS[simBracket.gf.winnerTeam.id] : null;
      const userChamp = picksPo.gf ? SINGAPORE_TEAMS[picksPo.gf] : null;
      const champRow = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1');
      const cardYou = el('div', 'p-3.5 rounded-xl bg-[#09090b] border border-amber-500/25');
      cardYou.appendChild(el('div', 'text-xs font-medium text-amber-300 mb-2', t('singapore.yourChampPick') || 'Your Champion Pick'));
      if (userChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(userChamp, 'w-5 h-5'), el('span', 'font-semibold text-sm text-zinc-100', userChamp.name));
        cardYou.appendChild(line);
      } else {
        cardYou.appendChild(el('span', 'text-xs text-zinc-500', t('singapore.emptyPlayoffPick') || 'Not picked yet'));
      }

      const cardSim = el('div', 'p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08]');
      cardSim.appendChild(el('div', 'text-xs font-medium text-zinc-400 mb-2', t('singapore.simChampResult') || 'Projected Bracket Winner'));
      if (simChamp) {
        const line = el('div', 'flex items-center gap-2');
        line.append(createTeamLogoImg(simChamp, 'w-5 h-5'), el('span', 'font-semibold text-sm text-zinc-100', simChamp.name));
        cardSim.appendChild(line);
      } else {
        cardSim.appendChild(el('span', 'text-xs text-zinc-500', tr('singapore.awaitingResultLabel', 'Awaiting result')));
      }
      champRow.append(cardYou, cardSim);
      hudNodes.push(champRow);

      pickemHudEl.replaceChildren(...hudNodes);
      return;
    }

    rosterTrayEl.className = 'grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2';
    const stageKey = ctx.key;
    const picks = state.pickems[stageKey];
    const evalResult = evaluateSwissPickem(picks, ctx.standings);

    const buckets = [
      { id: 'threeZero', title: t('singapore.threeZeroTitle') || '3–0 Undefeated', entries: evalResult.threeZero, max: 2 },
      { id: 'advance', title: t('singapore.advanceTitle') || 'Advance (3–1 / 3–2)', entries: evalResult.advance, max: 6 },
      { id: 'zeroThree', title: t('singapore.zeroThreeTitle') || '0–3 Eliminated', entries: evalResult.zeroThree, max: 2 },
    ];

    const summaryBar = el('div', 'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]');
    summaryBar.appendChild(el('span', 'text-sm font-semibold text-zinc-100', t('singapore.pickemVsReality') || 'Your Pick’Em vs Live Reality'));
    const doneOrAlive = evalResult.alive === 0
      ? (t('singapore.doneBadge') || 'Done')
      : `${evalResult.alive} ${t('singapore.liveBadge') || 'live'}`;
    summaryBar.appendChild(
      el(
        'span',
        `px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${
          evalResult.pointEarned
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            : 'bg-zinc-900 text-zinc-300 border border-white/10'
        }`,
        `${evalResult.hits}/10 (5+) ${evalResult.pointEarned ? '✓' : `· ${doneOrAlive}`}`,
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
        grid.appendChild(el('div', 'col-span-full text-xs text-zinc-500 py-2 px-3 rounded-lg border border-dashed border-white/10', t('singapore.emptyBucketHint') || 'Select teams from roster'));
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
            item.state === 'hit'
              ? (t('singapore.hitBadge') || 'Hit')
              : item.state === 'miss'
                ? (t('singapore.missBadge') || 'Miss')
                : (t('singapore.liveBadge') || 'Live');

          const chip = el('button', `pickem-chip flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer ${statusStyle}`);
          chip.type = 'button';
          chip.title = 'Click to remove';
          chip.addEventListener('click', () => {
            picks[bucket.id] = picks[bucket.id].filter((x) => x !== item.id);
            state.savedAt = new Date().toISOString();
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
        btn.addEventListener('click', () => {
          state.savedAt = new Date().toISOString();
          togglePickTeam(stageKey, st.id);
        });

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
    if (ctx.isS3Done || !ctx.isInteractiveSwiss || ctx.r5Pairings.length === 0) {
      impactStripEl.classList.add('hidden');
      whatIfWrapEl?.classList.add('hidden');
      return;
    }
    impactStripEl.classList.remove('hidden');
    whatIfWrapEl?.classList.remove('hidden');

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
        const label = t('singapore.ifWinsLabel')
          ? `${t('singapore.ifWinsLabel', { team: team.short })} → QF #${imp.seedNum} vs ${imp.oppShort}`
          : `${team.short} wins → QF #${imp.seedNum} vs ${imp.oppShort}`;
        left.append(
          createTeamLogoImg(team, 'w-4 h-4'),
          el('span', 'text-xs font-medium truncate', label),
        );
        row.append(left, el('span', 'text-[11px] font-mono text-zinc-400 shrink-0', `${imp.pickemHits}/5`));
        card.appendChild(row);
      }
      return card;
    });

    impactStripEl.replaceChildren(...cards);
  }

  function extractShortDateLabel(rawDate, boFallback = 'DEC') {
    const str = String(rawDate || '');
    const m = str.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d+/i);
    return m ? m[0].toUpperCase() : boFallback;
  }

  function extractClockTime(rawDate) {
    const str = String(rawDate || '');
    const m = str.match(/\b(\d{1,2}:\d{2})\b/);
    return m ? m[1] : null;
  }

  function buildPlaceholderCrest() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'w-6 h-6 text-zinc-700');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z');
    svg.appendChild(path);
    return svg;
  }

  function buildOutcomeCard(nodeId, title, isQual, teamsList, slotCount) {
    const card = el('div', 'pgl-outcome-card');
    card.setAttribute('data-pgl-node', nodeId);
    card.appendChild(
      el('div', isQual ? 'pgl-outcome-header-qual' : 'pgl-outcome-header-elim', title),
    );
    const body = el('div', 'px-2.5 py-2.5 flex items-center justify-center gap-3 min-h-[46px]');
    const slots = Math.max(slotCount, teamsList.length);
    for (let i = 0; i < slots; i++) {
      const st = teamsList[i];
      if (st) {
        const team = SINGAPORE_TEAMS[st.id] || st;
        const wrap = el('div', `flex flex-col items-center gap-0.5 ${isQual ? '' : 'opacity-55 grayscale-[45%]'}`);
        wrap.title = team.name;
        const img = createTeamLogoImg(team, 'w-6 h-6 sm:w-7 sm:h-7');
        wrap.appendChild(img);
        body.appendChild(wrap);
      } else {
        const emptySlot = el('div', 'flex items-center justify-center w-6 h-6');
        emptySlot.appendChild(buildPlaceholderCrest());
        body.appendChild(emptySlot);
      }
    }
    card.appendChild(body);
    return card;
  }

  function buildPoolCard(ctx, nodeId, poolLabel, matches, isLiveR5Col) {
    const card = el('div', 'pgl-pool-card');
    card.setAttribute('data-pgl-node', nodeId);

    const sample = matches[0] || {};
    const boTag = `BO${sample.bo || (poolLabel === '0-0' || poolLabel === '1-0' || poolLabel === '0-1' ? 1 : 3)}`;
    const dateTag = extractShortDateLabel(sample.date, isLiveR5Col ? 'DEC 06' : '');

    const hdr = el('div', 'pgl-pool-header');
    hdr.append(
      el('span', 'text-left text-zinc-400', boTag),
      el('span', 'text-center text-zinc-300', dateTag),
      el('span', 'text-right font-mono text-zinc-100', poolLabel),
    );
    card.appendChild(hdr);

    const list = el('div', 'divide-y divide-white/[0.06]');
    if (matches.length === 0) {
      list.appendChild(el('div', 'px-2 py-2.5 text-center text-[11px] font-mono text-zinc-600', 'TBD'));
    }

    for (const m of matches) {
      const teamA = SINGAPORE_TEAMS[m.teamA];
      const teamB = SINGAPORE_TEAMS[m.teamB];
      if (!teamA || !teamB) continue;

      const isDecider = m.round === 5 && ctx.key === 'stage3';
      const hasOfficialWinner = liveS3Matches.some((x) => x.id === m.id && x.winnerId);
      const canClick = (isDecider && !hasOfficialWinner) || (ctx.isInteractiveSwiss && state.sandboxUnlocked);

      const aWin = m.winnerId === teamA.id;
      const bWin = m.winnerId === teamB.id;
      const isLiveNow = m.status === 'live' && !m.winnerId;

      const row = el(
        'div',
        `grid grid-cols-[1fr_auto_1fr] items-center gap-1 px-2 py-1.5 text-[11px] ${
          isLiveNow ? 'bg-emerald-500/[0.06]' : 'bg-transparent'
        }`,
      );

      const makeTeamSide = (team, isLeft, isWinner, isLoser) => {
        const clsBase = `flex items-center gap-1.5 min-w-0 py-0.5 px-1 rounded transition-colors ${
          isLeft ? 'justify-end text-right' : 'justify-start text-left'
        } ${canClick ? 'cursor-pointer hover:bg-white/[0.06]' : 'cursor-default'}`;

        const isSimulatedPick = (isDecider || state.sandboxUnlocked) && isWinner && (m.scoreA === null || m.scoreA === undefined);
        const clsState = isSimulatedPick
          ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'
          : isWinner
            ? 'text-zinc-50 font-semibold'
            : isLoser
              ? 'text-zinc-500 opacity-50'
              : 'text-zinc-200 font-medium';

        const btn = el(canClick ? 'button' : 'div', `${clsBase} ${clsState}`);
        if (canClick) {
          btn.type = 'button';
          btn.title = team.name;
          btn.addEventListener('click', () => {
            if (isDecider && !state.sandboxUnlocked) {
              state.simRound5Winners[m.id] = team.id;
            } else {
              state.simSandboxOverrides[m.id] = team.id;
            }
            persist();
            renderAll();
          });
        }

        const shortEl = el('span', 'truncate tracking-tight text-[11px]', team.short);
        const logoEl = createTeamLogoImg(team, 'w-4 h-4');
        if (isLeft) {
          btn.append(shortEl, logoEl);
        } else {
          btn.append(logoEl, shortEl);
        }
        return btn;
      };

      const scoreMid = el('div', 'px-1 text-center font-mono font-bold text-[11px] whitespace-nowrap');
      if (m.winnerId) {
        if (m.scoreA !== null && m.scoreA !== undefined && m.scoreB !== null && m.scoreB !== undefined) {
          const sA = el('span', aWin ? 'text-zinc-50' : 'text-zinc-500', String(m.scoreA));
          const dash = el('span', 'text-zinc-600 mx-0.5', '-');
          const sB = el('span', bWin ? 'text-zinc-50' : 'text-zinc-500', String(m.scoreB));
          scoreMid.append(sA, dash, sB);
        } else {
          scoreMid.appendChild(el('span', 'text-emerald-400', aWin ? 'W - L' : 'L - W'));
        }
      } else {
        const clk = extractClockTime(m.date);
        scoreMid.appendChild(
          el('span', isLiveNow ? 'text-emerald-400 animate-pulse' : 'text-amber-300 font-semibold', isLiveNow ? 'LIVE' : clk || 'VS'),
        );
      }

      row.append(
        makeTeamSide(teamA, true, aWin, bWin),
        scoreMid,
        makeTeamSide(teamB, false, bWin, aWin),
      );
      list.appendChild(row);
    }

    card.appendChild(list);
    return card;
  }

  function renderRoundsBoard(ctx) {
    if (!roundsBoardEl) return;
    if (pglResizeObserver) {
      pglResizeObserver.disconnect();
      pglResizeObserver = null;
    }

    const byPool = new Map();
    for (const m of ctx.matches) {
      const pKey = m.pool || `r${m.round}`;
      if (!byPool.has(pKey)) byPool.set(pKey, []);
      byPool.get(pKey).push(m);
    }
    const getPool = (pool, roundFallback) => {
      const exact = byPool.get(pool);
      if (exact && exact.length > 0) return exact;
      return ctx.matches.filter((m) => m.round === roundFallback && (!m.pool || m.pool === pool));
    };

    const st = ctx.standings || [];
    const q30 = st.filter((x) => x.wins === 3 && x.losses === 0);
    const q31 = st.filter((x) => x.wins === 3 && x.losses === 1);
    const q32 = st.filter((x) => x.wins === 3 && x.losses === 2);
    const e03 = st.filter((x) => x.wins === 0 && x.losses === 3);
    const e13 = st.filter((x) => x.wins === 1 && x.losses === 3);
    const e23 = st.filter((x) => x.wins === 2 && x.losses === 3);

    const roundLabel = t('singapore.roundLabel') || 'ROUND';
    const finalLabel = t('singapore.finalLabel') || 'FINAL';
    const qualText = t('singapore.qualifiedLabel') || 'QUALIFIED';
    const elimText = t('singapore.eliminatedLabel') || 'ELIMINATED';

    const scrollWrap = el('div', 'overflow-x-auto pb-2');
    const tree = el('div', 'pgl-swiss-tree relative grid grid-cols-6 gap-4 min-w-[1120px] items-stretch select-none');
    tree.setAttribute('dir', 'ltr');

    const makeCol = (title, bodyClass, children) => {
      const col = el('div', 'flex flex-col relative z-[2]');
      const hdr = el(
        'div',
        'text-[10px] font-bold tracking-[0.14em] uppercase text-zinc-400 text-center pb-2 mb-3 border-b border-white/[0.12]',
        title,
      );
      const body = el('div', `flex-1 flex flex-col ${bodyClass}`);
      children.forEach((c) => body.appendChild(c));
      col.append(hdr, body);
      return col;
    };

    const col1 = makeCol(`${roundLabel} 1`, 'justify-center', [
      buildPoolCard(ctx, 'r1-0-0', '0-0', getPool('0-0', 1), false),
    ]);
    const col2 = makeCol(`${roundLabel} 2`, 'justify-around gap-4', [
      buildPoolCard(ctx, 'r2-1-0', '1-0', getPool('1-0', 2), false),
      buildPoolCard(ctx, 'r2-0-1', '0-1', getPool('0-1', 2), false),
    ]);
    const col3 = makeCol(`${roundLabel} 3`, 'justify-between gap-3', [
      buildPoolCard(ctx, 'r3-2-0', '2-0', getPool('2-0', 3), false),
      buildPoolCard(ctx, 'r3-1-1', '1-1', getPool('1-1', 3), false),
      buildPoolCard(ctx, 'r3-0-2', '0-2', getPool('0-2', 3), false),
    ]);
    const col4 = makeCol(`${roundLabel} 4`, 'justify-between gap-3', [
      buildOutcomeCard('q-3-0', `${qualText} 3-0`, true, q30, 2),
      buildPoolCard(ctx, 'r4-2-1', '2-1', getPool('2-1', 4), false),
      buildPoolCard(ctx, 'r4-1-2', '1-2', getPool('1-2', 4), false),
      buildOutcomeCard('e-0-3', `${elimText} 0-3`, false, e03, 2),
    ]);
    const col5 = makeCol(`${roundLabel} 5`, 'justify-around gap-4 py-4', [
      buildOutcomeCard('q-3-1', `${qualText} 3-1`, true, q31, 3),
      buildPoolCard(ctx, 'r5-2-2', '2-2', ctx.r5Pairings?.length ? ctx.r5Pairings : getPool('2-2', 5), true),
      buildOutcomeCard('e-1-3', `${elimText} 1-3`, false, e13, 3),
    ]);
    const col6 = makeCol(finalLabel, 'justify-center gap-8', [
      buildOutcomeCard('q-3-2', `${qualText} 3-2`, true, q32, 3),
      buildOutcomeCard('e-2-3', `${elimText} 2-3`, false, e23, 3),
    ]);

    tree.append(col1, col2, col3, col4, col5, col6);
    scrollWrap.appendChild(tree);
    roundsBoardEl.replaceChildren(scrollWrap);

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => drawSwissConnectors(tree));
    }
    if (typeof ResizeObserver === 'function') {
      pglResizeObserver = new ResizeObserver(() => drawSwissConnectors(tree));
      pglResizeObserver.observe(tree);
    }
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
          ? { text: t('singapore.qualifiedLabel') || 'Qualified', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25' }
          : st.status === 'eliminated'
            ? { text: t('singapore.eliminatedLabel') || 'Eliminated', cls: 'bg-rose-500/10 text-rose-300 border-rose-500/25' }
            : { text: t('singapore.aliveLabel') || '2-2 Decider', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/25' };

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
    const officialObj = state.sandboxUnlocked ? null : livePlayoffs;
    const { simBracket: bracket } = getPlayoffBracketsPair(standings);
    const archiveSummary = getPlayoffsArchiveSummary(bracket);
    const picksPo = state.pickems.playoffs;

    if (playoffsPanelTitleEl) {
      playoffsPanelTitleEl.textContent = archiveSummary.isCompleted && !state.sandboxUnlocked
        ? tr('singapore.archiveTitle', tr('singapore.playoffsTitle', 'Champions Stage Archive'))
        : tr('singapore.playoffsTitle', 'Champions Stage — Singapore Indoor Stadium (Dec 10–13)');
    }
    if (playoffsPanelDescEl) {
      playoffsPanelDescEl.textContent = archiveSummary.isCompleted && !state.sandboxUnlocked
        ? tr('singapore.archiveDesc', tr('singapore.playoffsDesc', 'Official results archive with map scores and preserved Pick’Em history.'))
        : tr('singapore.playoffsDesc', 'Official Quarterfinals (Bo3), Semifinals (Bo3) & Bo5 Grand Final.');
    }

    if (archiveBannerEl) {
      if (!state.sandboxUnlocked && (archiveSummary.isCompleted || archiveSummary.isLive)) {
        archiveBannerEl.classList.remove('hidden');
        const gf = bracket.gf;
        const tp = bracket.thirdPlace;
        const ch = archiveSummary.championTeam ? (SINGAPORE_TEAMS[archiveSummary.championTeam.id] || archiveSummary.championTeam) : null;
        const ru = archiveSummary.runnerUpTeam ? (SINGAPORE_TEAMS[archiveSummary.runnerUpTeam.id] || archiveSummary.runnerUpTeam) : null;
        const tpTeam = archiveSummary.thirdPlaceTeam ? (SINGAPORE_TEAMS[archiveSummary.thirdPlaceTeam.id] || archiveSummary.thirdPlaceTeam) : null;

        const card = el(
          'div',
          `rounded-xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            archiveSummary.isCompleted
              ? 'bg-gradient-to-r from-amber-500/[0.10] via-[#09090b] to-emerald-500/[0.08] border-amber-500/35'
              : 'bg-gradient-to-r from-emerald-500/[0.09] via-[#09090b] to-amber-500/[0.06] border-emerald-500/30'
          }`,
        );

        const left = el('div', 'flex items-center gap-3.5 min-w-0');
        if (ch) {
          left.appendChild(createTeamLogoImg(ch, 'w-11 h-11'));
        } else {
          left.appendChild(el('span', 'text-2xl leading-none', '⚡'));
        }
        const meta = el('div', 'min-w-0 space-y-1');
        meta.appendChild(
          el(
            'div',
            `text-[11px] font-mono font-semibold uppercase tracking-wide ${archiveSummary.isCompleted ? 'text-amber-300' : 'text-emerald-300'}`,
            archiveSummary.isCompleted
              ? `🏆 ${tr('singapore.officialChampionLabel', 'Official Tournament Champion')}`
              : `● ${tr('singapore.grandFinalLiveHeading', 'Grand Final Bo5 · Live Match')}`,
          ),
        );
        const tA = gf?.teamA ? (SINGAPORE_TEAMS[gf.teamA.id] || gf.teamA) : null;
        const tB = gf?.teamB ? (SINGAPORE_TEAMS[gf.teamB.id] || gf.teamB) : null;
        const winScore = ch && gf ? (gf.teamA?.id === ch.id ? (gf.scoreA ?? 0) : (gf.scoreB ?? 0)) : (gf?.scoreA ?? 0);
        const loseScore = ch && gf ? (gf.teamA?.id === ch.id ? (gf.scoreB ?? 0) : (gf.scoreA ?? 0)) : (gf?.scoreB ?? 0);
        const headlineEl = el('div', 'text-lg sm:text-xl font-semibold text-zinc-50 leading-tight break-words');
        if (archiveSummary.isCompleted && ch) {
          headlineEl.append(
            document.createTextNode(`${ch.name} `),
            el('span', 'font-mono text-amber-300 inline-block', `(${winScore}–${loseScore}${ru ? ` vs ${ru.short}` : ''})`),
          );
          headlineEl.lastChild.dir = 'ltr';
        } else if (tA && tB) {
          headlineEl.append(
            document.createTextNode(`${tA.name} `),
            el('span', 'font-mono text-emerald-300 inline-block mx-1', `${gf.scoreA ?? 0}–${gf.scoreB ?? 0}`),
            document.createTextNode(` ${tB.name}`),
          );
          headlineEl.children[0].dir = 'ltr';
        } else {
          headlineEl.textContent = tr('singapore.gfColTitle', 'Grand Final · Bo5');
        }
        meta.appendChild(headlineEl);
        if (gf?.maps) {
          const mapsRow = el('div', 'text-xs font-mono text-zinc-300 break-words');
          mapsRow.append(
            document.createTextNode(`${tr('singapore.mapScoresLabel', 'Maps')}: `),
            el('span', 'inline-block', gf.maps),
          );
          mapsRow.lastChild.dir = 'ltr';
          meta.appendChild(mapsRow);
        }
        left.appendChild(meta);

        const right = el('div', 'flex flex-wrap items-center gap-2 text-xs');
        if (tpTeam && tp?.winnerId) {
          const tpWinScore = tp.teamA?.id === tpTeam.id ? (tp.scoreA ?? 0) : (tp.scoreB ?? 0);
          const tpLoseScore = tp.teamA?.id === tpTeam.id ? (tp.scoreB ?? 0) : (tp.scoreA ?? 0);
          const tpChip = el('div', 'inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#09090b] border border-white/10');
          const tpScoreEl = el('span', 'font-semibold text-zinc-100 font-mono', `${tpTeam.short} (${tpWinScore}–${tpLoseScore})`);
          tpScoreEl.dir = 'ltr';
          tpChip.append(
            el('span', 'text-zinc-400', `${tr('singapore.thirdPlaceResultLabel', '3rd Place')}:`),
            createTeamLogoImg(tpTeam, 'w-4 h-4'),
            tpScoreEl,
          );
          right.appendChild(tpChip);
        }
        const coinLink = el(
          'a',
          'px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] text-zinc-300 transition-colors',
          tr('singapore.pickemPreservedNote', 'Saved Pick’Em & Coin progress below'),
        );
        coinLink.href = '#major-secondary-pickem-zone';
        right.appendChild(coinLink);
        card.append(left, right);
        archiveBannerEl.replaceChildren(card);
      } else {
        archiveBannerEl.classList.add('hidden');
        archiveBannerEl.replaceChildren();
      }
    }

    const isUserPick = (matchId, teamId) => {
      if (matchId === 'gf') return picksPo.gf === teamId;
      if (matchId.startsWith('qf')) return picksPo.qf[matchId] === teamId;
      if (matchId.startsWith('sf')) return picksPo.sf[matchId] === teamId;
      return false;
    };

    const makeMatchNode = (m, { isGrandFinal = false, isThirdPlace = false } = {}) => {
      const box = el(
        'div',
        `p-3.5 rounded-xl border ${
          m.status === 'live'
            ? 'bg-emerald-500/[0.04] border-emerald-500/40'
            : isGrandFinal
              ? 'bg-amber-500/[0.04] border-amber-500/25'
              : 'bg-[#09090b] border-white/[0.08]'
        } space-y-2`,
      );
      const topRow = el('div', 'flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500');
      topRow.appendChild(el('span', '', `${m.round}${m.bo ? ` · Bo${m.bo}` : ''}`));

      const dateTxt = extractShortDateLabel(m.date, '');
      const hasScore = m.scoreA != null && m.scoreB != null && (m.winnerId || m.status === 'live' || m.scoreA > 0 || m.scoreB > 0);
      const statusRight = el('div', 'flex items-center gap-1.5 shrink-0');
      if (m.status === 'live') {
        const badge = el('span', 'px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold', `● ${tr('singapore.liveBadge', 'LIVE')}${hasScore ? ` ${m.scoreA}–${m.scoreB}` : ''}`);
        badge.dir = 'ltr';
        statusRight.appendChild(badge);
      } else if (m.status === 'finished' && m.winnerId) {
        const badge = el('span', 'px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 font-semibold', `${tr('singapore.finishedBadge', 'Final')}${hasScore ? ` ${m.scoreA}–${m.scoreB}` : ''}`);
        badge.dir = 'ltr';
        statusRight.appendChild(badge);
        if (dateTxt) {
          const dt = el('span', 'text-zinc-500', dateTxt);
          dt.dir = 'ltr';
          statusRight.appendChild(dt);
        }
      } else if (m.status === 'simulated') {
        statusRight.appendChild(el('span', 'px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300', tr('singapore.simMatchBadge', 'Simulated')));
      } else {
        const sched = el('span', 'text-zinc-400', dateTxt ? `${tr('singapore.scheduledBadge', 'Scheduled')} · ${dateTxt}` : tr('singapore.scheduledBadge', 'Scheduled'));
        statusRight.appendChild(sched);
      }
      topRow.appendChild(statusRight);
      box.appendChild(topRow);

      const lockedOfficial = !state.sandboxUnlocked && Boolean(m.officialWinnerId);

      for (const [sideKey, teamObj, seedLabel, sideScore] of [
        ['teamA', m.teamA, m.seedA ? `#${m.seedA}` : '', m.scoreA],
        ['teamB', m.teamB, m.seedB ? `#${m.seedB}` : '', m.scoreB],
      ]) {
        if (!teamObj) {
          box.appendChild(el('div', 'px-2.5 py-2 rounded-lg border border-dashed border-white/10 text-xs font-mono text-zinc-500', `${seedLabel ? `${seedLabel} ` : ''}TBD`));
          continue;
        }
        const team = SINGAPORE_TEAMS[teamObj.id] || teamObj;
        const isWin = m.winnerId === team.id;
        const userPickedThis = !isThirdPlace && isUserPick(m.id, team.id);
        const btn = el(
          lockedOfficial ? 'div' : 'button',
          `w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors ${
            lockedOfficial ? '' : 'cursor-pointer '
          }${
            isWin
              ? 'bg-emerald-500/10 border-emerald-500/35 text-zinc-50'
              : 'bg-[#111113] border-white/[0.08] ' + (lockedOfficial ? 'text-zinc-400 opacity-75' : 'hover:border-white/25 text-zinc-200')
          }`,
        );
        if (!lockedOfficial) {
          btn.type = 'button';
          btn.addEventListener('click', () => {
            state.simPlayoffWinners[m.id] = team.id;
            if (!isThirdPlace) {
              if (m.id.startsWith('qf')) {
                const nextBr = buildPlayoffsBracket(standings, getMergedPlayoffWinners(), officialObj);
                ['sf1', 'sf2'].forEach((sid, idx) => {
                  const sm = nextBr.sf[idx];
                  const sw = state.simPlayoffWinners[sid];
                  if (sw && sm.teamA?.id !== sw && sm.teamB?.id !== sw) {
                    delete state.simPlayoffWinners[sid];
                  }
                });
                const afterSf = buildPlayoffsBracket(standings, getMergedPlayoffWinners(), officialObj);
                if (state.simPlayoffWinners.gf && afterSf.gf.teamA?.id !== state.simPlayoffWinners.gf && afterSf.gf.teamB?.id !== state.simPlayoffWinners.gf) {
                  delete state.simPlayoffWinners.gf;
                }
                if (!picksPo.qf[m.id]) picksPo.qf[m.id] = team.id;
              } else if (m.id.startsWith('sf')) {
                const nextBr = buildPlayoffsBracket(standings, getMergedPlayoffWinners(), officialObj);
                if (state.simPlayoffWinners.gf && nextBr.gf.teamA?.id !== state.simPlayoffWinners.gf && nextBr.gf.teamB?.id !== state.simPlayoffWinners.gf) {
                  delete state.simPlayoffWinners.gf;
                }
                if (!picksPo.sf[m.id]) picksPo.sf[m.id] = team.id;
              } else if (m.id === 'gf') {
                if (!picksPo.gf) picksPo.gf = team.id;
              }
            }
            persist();
            renderAll();
          });
        }

        const left = el('div', 'flex items-center gap-2 min-w-0');
        if (seedLabel) left.appendChild(el('span', 'text-[11px] font-mono text-zinc-400', seedLabel));
        left.append(createTeamLogoImg(team, 'w-5 h-5'), el('span', 'text-xs font-medium truncate', team.name));

        const right = el('div', 'flex items-center gap-1.5 shrink-0');
        if (userPickedThis) {
          right.appendChild(el('span', 'text-[10px] font-mono text-amber-300', tr('singapore.pickStarBadge', '★ Pick')));
        }
        if (hasScore && sideScore != null) {
          right.appendChild(el('span', `text-xs font-mono font-bold px-1.5 py-0.5 rounded ${isWin ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-900 text-zinc-400'}`, String(sideScore)));
        }
        right.appendChild(
          el(
            'span',
            `text-[11px] font-mono ${isWin ? 'text-emerald-400' : 'text-zinc-500'}`,
            isWin ? tr('singapore.advanceBtnLabel', sideKey === 'teamA' || sideKey === 'teamB' ? 'Win' : 'Win') : lockedOfficial ? '' : tr('singapore.pickBtnLabel', 'Pick'),
          ),
        );
        btn.append(left, right);
        box.appendChild(btn);
      }

      // Per-map score pills (show completed/live maps cleanly, and vetoed maps for Grand Final)
      const mapRows = Array.isArray(m.mapsList) ? m.mapsList : [];
      const shownMaps = mapRows.filter((mp) => mp.finished || mp.s1 > 0 || mp.s2 > 0 || (isGrandFinal && mp.map && mp.map !== 'TBD'));
      if (shownMaps.length > 0) {
        const mapsWrap = el('div', 'flex flex-wrap gap-1 pt-1 border-t border-white/[0.06]');
        shownMaps.forEach((mp) => {
          const scorePart = mp.finished || mp.s1 > 0 || mp.s2 > 0 ? ` ${mp.s1}–${mp.s2}` : '';
          const chip = el(
            'span',
            `px-1.5 py-0.5 rounded text-[10px] font-mono border ${
              mp.finished
                ? 'bg-zinc-900 border-white/10 text-zinc-200'
                : mp.s1 > 0 || mp.s2 > 0
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-[#111113] border-white/[0.06] text-zinc-500'
            }`,
            `${mp.map}${scorePart}`,
          );
          chip.dir = 'ltr';
          mapsWrap.appendChild(chip);
        });
        box.appendChild(mapsWrap);
      } else if (m.maps) {
        const mapTxt = el('div', 'text-[10px] font-mono text-zinc-400 pt-1 border-t border-white/[0.06]', m.maps);
        mapTxt.dir = 'ltr';
        box.appendChild(mapTxt);
      }

      return box;
    };

    const colQF = el('div', 'space-y-3');
    colQF.appendChild(el('div', 'text-xs font-medium text-zinc-400', t('singapore.qfColTitle') || 'Quarterfinals · Dec 10–11 (Bo3)'));
    bracket.qf.forEach((q) => colQF.appendChild(makeMatchNode(q)));

    const colSF = el('div', 'space-y-3 flex flex-col justify-around');
    colSF.appendChild(el('div', 'text-xs font-medium text-zinc-400', t('singapore.sfColTitle') || 'Semifinals · Dec 12 (Bo3)'));
    bracket.sf.forEach((s) => colSF.appendChild(makeMatchNode(s)));

    const colGF = el('div', 'space-y-3 flex flex-col justify-center');
    colGF.appendChild(el('div', 'text-xs font-medium text-amber-400', t('singapore.gfColTitle') || 'Grand Final · Bo5 (Dec 13)'));
    colGF.appendChild(makeMatchNode(bracket.gf, { isGrandFinal: true }));

    if (bracket.gf.winnerTeam && (state.sandboxUnlocked || !bracket.gf.officialWinnerId)) {
      const chTeam = SINGAPORE_TEAMS[bracket.gf.winnerTeam.id] || bracket.gf.winnerTeam;
      const banner = el('div', 'p-4 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-center gap-3');
      banner.append(createTeamLogoImg(chTeam, 'w-8 h-8'), el('div', 'min-w-0', ''));
      banner.lastChild.append(
        el('div', 'text-xs text-amber-300 font-mono font-semibold', `${tr('singapore.simMatchBadge', 'Sandbox Sim')} · ${t('singapore.simChampResult') || 'Projected Champion'}`),
        el('div', 'text-lg font-semibold text-zinc-50 leading-tight truncate', chTeam.name),
      );
      colGF.appendChild(banner);
    }

    if (bracket.thirdPlace) {
      colGF.appendChild(el('div', 'text-xs font-medium text-zinc-400 pt-2', t('singapore.thirdPlaceHeading') || '3rd Place Match · Dec 13 (Bo3)'));
      colGF.appendChild(makeMatchNode(bracket.thirdPlace, { isThirdPlace: true }));
    }

    bracketEl.replaceChildren(colQF, colSF, colGF);
  }

  function renderAll() {
    const ctx = getCurrentStageContext();
    const s3 = getResolvedStage3();
    const coinStatus = getFullCoinStatus(s3.standings);
    const officialArchive = getPlayoffsArchiveSummary(coinStatus.officialOnlyBracket);
    const hasSimOverrides = Boolean(
      state.sandboxUnlocked ||
        Object.keys(state.simPlayoffWinners || {}).length > 0 ||
        Object.keys(state.simRound5Winners || {}).length > 0 ||
        Object.keys(state.simSandboxOverrides || {}).length > 0,
    );

    if (heroTitleEl) {
      heroTitleEl.textContent = officialArchive.isCompleted
        ? tr('singapore.archiveTitle', t('singapore.heroTitle'))
        : officialArchive.isLive
          ? tr('singapore.liveHeroTitle', tr('singapore.resultsHeroTitle', t('singapore.heroTitle')))
          : tr('singapore.resultsHeroTitle', t('singapore.heroTitle'));
    }
    if (heroSubtitleEl) {
      heroSubtitleEl.textContent = officialArchive.isCompleted
        ? tr('singapore.archiveDesc', t('singapore.heroSubtitle'))
        : officialArchive.isLive
          ? tr('singapore.liveHeroSubtitle', tr('singapore.resultsHeroSubtitle', t('singapore.heroSubtitle')))
          : tr('singapore.resultsHeroSubtitle', t('singapore.heroSubtitle'));
    }

    if (statusPillEl && liveStatusEl) {
      const timeStamp = formatSyncDateTime(liveSyncTime);
      if (officialArchive.isCompleted) {
        statusPillEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-medium whitespace-nowrap bg-amber-500/10 border-amber-500/30 text-amber-300';
        liveDotEl?.classList.add('hidden');
        liveStatusEl.textContent = `${tr('singapore.archiveStatusLabel', 'Official Archive')} · ${timeStamp}`;
      } else if (officialArchive.isLive) {
        statusPillEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-medium whitespace-nowrap bg-emerald-500/10 border-emerald-500/25 text-emerald-400';
        liveDotEl?.classList.remove('hidden');
        liveStatusEl.textContent = `${tr('singapore.liveBadge', 'LIVE')} · ${timeStamp}`;
      } else {
        statusPillEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-medium whitespace-nowrap bg-zinc-800/80 border-white/10 text-zinc-300';
        liveDotEl?.classList.add('hidden');
        const prefix = liveFetchWarning
          ? tr('singapore.sourceRetainedLabel', 'Saved Snapshot')
          : tr('singapore.sourceSnapshotLabel', 'Snapshot');
        liveStatusEl.textContent = `${prefix} · ${timeStamp}`;
      }
    }

    if (modeBannerEl) {
      modeBannerEl.classList.toggle('hidden', !hasSimOverrides);
    }
    if (bracketSourceBadgeEl) {
      if (hasSimOverrides) {
        bracketSourceBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border bg-amber-500/15 border-amber-500/35 text-amber-200';
        bracketSourceBadgeEl.textContent = `⚡ ${tr('singapore.simMatchBadge', 'Sandbox Sim')}`;
      } else {
        bracketSourceBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border bg-emerald-500/10 border-emerald-500/25 text-emerald-300';
        bracketSourceBadgeEl.textContent = `✓ ${tr('singapore.officialDataBadge', 'Official Verified Results')}`;
      }
    }

    if (syncSourceNoteEl) {
      const revPo = liveRevisions?.playoffs ? `rev ${liveRevisions.playoffs}` : '';
      const srcBase = `Liquipedia (CC-BY-SA) · PGL / HLTV${revPo ? ` · ${revPo}` : ''}`;
      if (liveFetchWarning) {
        syncSourceNoteEl.textContent = `${srcBase} · ${tr('singapore.fallbackNotice', 'Live refresh unavailable — last good snapshot preserved')}`;
        syncSourceNoteEl.className = 'text-[11px] font-mono text-amber-300/90 break-words';
      } else {
        syncSourceNoteEl.textContent = srcBase;
        syncSourceNoteEl.className = 'text-[11px] font-mono text-zinc-400 break-words';
      }
    }

    stageTabs.forEach((btn) => {
      const act = btn.dataset.majorTab === state.activeTab;
      btn.setAttribute('aria-selected', act ? 'true' : 'false');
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

    poSlotBtns.forEach((btn) => {
      const act = btn.dataset.poSlot === activePoSlot;
      btn.classList.toggle('bg-zinc-800', act);
      btn.classList.toggle('border-amber-500/40', act);
      btn.classList.toggle('text-amber-200', act);
      btn.classList.toggle('bg-[#09090b]', !act);
      btn.classList.toggle('border-white/[0.08]', !act);
      btn.classList.toggle('text-zinc-400', !act);
    });

    const isPlayoffsView = state.activeTab === 'playoffs';
    swissSlotsWrap?.classList.toggle('hidden', isPlayoffsView);
    playoffSlotsWrap?.classList.toggle('hidden', !isPlayoffsView);
    whatIfWrapEl?.classList.toggle('hidden', isPlayoffsView || Boolean(ctx.isS3Done));

    if (saveStampEl) {
      const savedTxt = tr('singapore.savedBadge', tr('common.savedLocal', 'Saved'));
      saveStampEl.textContent = state.savedAt ? `✓ ${savedTxt} · ${formatSyncTime(state.savedAt)}` : '';
    }

    if (sandboxToggle) sandboxToggle.checked = state.sandboxUnlocked;
    if (stageHeaderTitleEl) stageHeaderTitleEl.textContent = ctx.title;
    if (stageHeaderSubEl) stageHeaderSubEl.textContent = ctx.subtitle;

    swissPanelWrap?.classList.toggle('hidden', isPlayoffsView);
    standingsWrapEl?.classList.toggle('hidden', isPlayoffsView);
    playoffsPanelWrap?.classList.toggle('hidden', !isPlayoffsView);

    renderCoinSummary(coinStatus);
    renderCoinTasksPanel(coinStatus);
    renderPickemDrawerHeader(ctx, coinStatus);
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
    if (syncLiveBtn) syncLiveBtn.textContent = `↻ ${t('singapore.syncingLabel') || 'Syncing...'}`;
    let payload = null;
    let usedFallbackAfterError = false;

    // 1. Direct CORS-enabled Liquipedia API (honoring 90s client cache unless forced manually)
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
                revisions: {
                  stage3: jS3?.parse?.revid || null,
                  playoffs: jPo?.parse?.revid || null,
                },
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
      usedFallbackAfterError = true;
    }

    // 2. Fallback: GitHub Actions auto-synced raw JSON or local static JSON (never overwriting newer results)
    if (!payload) {
      usedFallbackAfterError = true;
      for (const url of [
        `/data/singapore2026.json?t=${Date.now()}`,
        'https://raw.githubusercontent.com/HaKING06/CS2Studio/main/public/data/singapore2026.json',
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
      const prevSyncedAtBefore = liveSyncTime;
      const merged = mergeMajorPayloadsNonRegressive(
        {
          syncedAt: prevSyncedAtBefore,
          revisions: liveRevisions,
          stage1Matches: liveS1Matches,
          stage2Matches: liveS2Matches,
          stage3Matches: liveS3Matches,
          playoffs: livePlayoffs,
        },
        payload,
      );
      liveS1Matches = merged.stage1Matches;
      liveS2Matches = merged.stage2Matches;
      liveS3Matches = merged.stage3Matches;
      livePlayoffs = merged.playoffs;
      liveRevisions = { ...(merged.revisions || liveRevisions) };
      liveSyncTime = merged.syncedAt || prevSyncedAtBefore;
      const candidateTs = Date.parse(payload.syncedAt || 0) || 0;
      const prevTs = Date.parse(prevSyncedAtBefore || 0) || 0;
      if (!usedFallbackAfterError && candidateTs >= prevTs) {
        liveSyncSource = payload.source || 'liquipedia-live';
      }
      liveFetchWarning = usedFallbackAfterError && payload.source !== 'liquipedia-live';
      mcCache = null;
      renderAll();
      if (manual) {
        notify(
          liveFetchWarning ? 'info' : 'success',
          liveFetchWarning
            ? `${tr('singapore.fallbackNotice', 'Live fetch failed — keeping snapshot')} (${formatSyncDateTime(liveSyncTime)})`
            : tr('singapore.syncSuccessToast', 'Synced latest official results from Liquipedia'),
        );
      }
    } else {
      liveFetchWarning = true;
      renderAll();
      if (manual) notify('info', `${tr('singapore.fallbackNotice', 'Live fetch failed — keeping snapshot')} (${formatSyncDateTime(liveSyncTime)})`);
    }

    if (syncLiveBtn) syncLiveBtn.textContent = `↻ ${t('singapore.refreshLive') || 'Refresh Live Data'}`;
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

  poSlotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activePoSlot = btn.dataset.poSlot || 'qf';
      renderAll();
      const targetGroup = rosterTrayEl?.querySelector(`[data-po-group="${activePoSlot}"]`);
      targetGroup?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    });
  });

  toggleCoinTasksBtn?.addEventListener('click', () => {
    state.coinTasksOpen = !state.coinTasksOpen;
    persist();
    renderAll();
  });

  togglePickemBtn?.addEventListener('click', () => {
    state.pickemOpen = !state.pickemOpen;
    persist();
    renderAll();
  });

  savePicksBtn?.addEventListener('click', () => {
    state.savedAt = new Date().toISOString();
    persist();
    renderAll();
    notify('success', t('singapore.savedConfirmToast') || 'Pick’Em predictions saved locally!');
  });

  applyPoSimBtn?.addEventListener('click', () => {
    const s3 = getResolvedStage3();
    const { simBracket } = getPlayoffBracketsPair(s3.standings);
    const nextPo = { qf: {}, sf: {}, gf: simBracket.gf?.winnerId || null };
    simBracket.qf.forEach((m) => { if (m.winnerId) nextPo.qf[m.id] = m.winnerId; });
    simBracket.sf.forEach((m) => { if (m.winnerId) nextPo.sf[m.id] = m.winnerId; });
    state.pickems.playoffs = nextPo;
    state.savedAt = new Date().toISOString();
    persist();
    renderAll();
    notify('success', t('singapore.appliedSimToast') || 'Applied simulated bracket winners to your Playoff Pick’Em!');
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
    state.savedAt = new Date().toISOString();
    persist();
    renderAll();
    notify('info', 'Stage Pick’Em cleared');
  });

  const restoreOfficialState = () => {
    state.sandboxUnlocked = false;
    state.simRound5Winners = {};
    state.simSandboxOverrides = {};
    state.simPlayoffWinners = {};
    mcCache = null;
    persist();
    renderAll();
    notify('info', tr('singapore.restoredOfficialToast', 'Restored official tournament results'));
  };

  resetSimBtn?.addEventListener('click', restoreOfficialState);
  restoreOfficialTopBtn?.addEventListener('click', restoreOfficialState);

  autoFillBtn?.addEventListener('click', () => {
    if (state.activeTab === 'playoffs') {
      const s3 = getResolvedStage3();
      const officialObj = state.sandboxUnlocked ? null : livePlayoffs;
      const pickTopSeed = (m) => {
        if (!m?.teamA && !m?.teamB) return null;
        if (!m.teamB) return m.teamA.id;
        if (!m.teamA) return m.teamB.id;
        return (m.seedA || 99) <= (m.seedB || 99) ? m.teamA.id : m.teamB.id;
      };
      const baseBr = buildPlayoffsBracket(s3.standings, {}, officialObj);
      const qfPicks = {};
      baseBr.qf.forEach((m) => {
        const w = pickTopSeed(m);
        if (w) qfPicks[m.id] = w;
      });
      const sfBr = buildPlayoffsBracket(s3.standings, qfPicks, officialObj);
      const sfPicks = {};
      sfBr.sf.forEach((m) => {
        const w = pickTopSeed(m);
        if (w) sfPicks[m.id] = w;
      });
      const gfBr = buildPlayoffsBracket(s3.standings, { ...qfPicks, ...sfPicks }, officialObj);
      const gfPick = pickTopSeed(gfBr.gf);
      state.pickems.playoffs = { qf: qfPicks, sf: sfPicks, gf: gfPick };
      state.savedAt = new Date().toISOString();
      persist();
      renderAll();
      notify('success', t('singapore.autoFillPlayoffsToast') || 'Filled Playoff Pick’Em with Stage 3 Buchholz seeds!');
      return;
    }
    const ctx = getCurrentStageContext();
    const sorted = [...ctx.teams].sort((a, b) => a.seed - b.seed);
    state.pickems[state.activeTab] = {
      threeZero: [sorted[0].id, sorted[1].id],
      advance: sorted.slice(2, 8).map((x) => x.id),
      zeroThree: [sorted[14].id, sorted[15].id],
    };
    state.savedAt = new Date().toISOString();
    persist();
    renderAll();
    notify('success', 'Filled Pick’Em with VRS Top Seed projection');
  });

  sharePickemBtn?.addEventListener('click', async () => {
    const s3 = getResolvedStage3();
    const shortName = (id) => (id ? SINGAPORE_TEAMS[id]?.short || id.toUpperCase() : '—');
    const nameList = (ids) => (ids || []).map((id) => shortName(id)).join(', ') || '—';
    const { simBracket } = getPlayoffBracketsPair(s3.standings);
    const po = state.pickems.playoffs;
    const summaryText = state.activeTab === 'playoffs'
      ? [
          `🏆 PGL Major Singapore 2026 Playoff Pick'Em — cs2studio.haking.tr/singapore-major`,
          `⚡ QF Winners: ${['qf1', 'qf2', 'qf3', 'qf4'].map((k) => shortName(po.qf[k])).join(', ')}`,
          `🔥 SF Winners: ${['sf1', 'sf2'].map((k) => shortName(po.sf[k])).join(', ')}`,
          `🥇 Champion Pick: ${po.gf ? SINGAPORE_TEAMS[po.gf]?.name || shortName(po.gf) : simBracket.gf.winnerTeam?.name || 'TBD'}`,
        ].join('\n')
      : [
          `🏆 PGL Major Singapore 2026 Pick'Em (${state.activeTab.toUpperCase()}) — cs2studio.haking.tr/singapore-major`,
          `✅ 3-0: ${nameList(state.pickems[state.activeTab].threeZero)}`,
          `📈 Advance (3-1/3-2): ${nameList(state.pickems[state.activeTab].advance)}`,
          `❌ 0-3: ${nameList(state.pickems[state.activeTab].zeroThree)}`,
          `🥇 Champion Pick: ${po.gf ? SINGAPORE_TEAMS[po.gf]?.name : simBracket.gf.winnerTeam?.name || 'TBD'}`,
        ].join('\n');
    try {
      await navigator.clipboard.writeText(summaryText);
      notify('success', t('singapore.sharePickemCopied') || 'Pick’Em summary copied to clipboard!');
    } catch {
      notify('info', summaryText);
    }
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
