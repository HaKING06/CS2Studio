import {
  FIELD_RULES,
  computeBeforeAfterDelta,
  diagnosePerformance,
  getTelemetryPresetCommand,
} from '../utils/performanceDiagnostic.js';
import { notify, t } from './clientBridge.js';

const STORAGE_KEY = 'cs2_perf_check_v1';

const STEP_KEY_MAP = {
  insufficient: ['stepInsufficient1', 'stepInsufficient2', 'stepInsufficient3'],
  frameTime: ['stepFrame1', 'stepFrame2', 'stepFrame3', 'stepFrame4'],
  packetLoss: ['stepLoss1', 'stepLoss2', 'stepLoss3', 'stepLoss4'],
  network: ['stepNetwork1', 'stepNetwork2', 'stepNetwork3', 'stepNetwork4'],
  mixed: ['stepMixed1', 'stepMixed2', 'stepMixed3', 'stepMixed4'],
};

const BADGE_CLASSES = {
  insufficient: 'bg-zinc-800 text-zinc-200 border-white/10',
  frameTime: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  packetLoss: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  network: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  mixed: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
};

const RESULT_TEXT_MAP = {
  insufficient: {
    noMetrics: ['insufficientNoMetricsTitle', 'insufficientNoMetricsCause'],
    incompletePair: ['insufficientIncompleteTitle', 'insufficientIncompleteCause'],
    averagesHideSpikes: ['insufficientAveragesTitle', 'insufficientAveragesCause'],
    validationError: ['insufficientNoMetricsTitle', 'errFixFields'],
  },
  frameTime: {
    offlineConfirmedFrame: ['frameTimeTitle', 'frameTimeOfflineCause'],
    frameSignal: ['frameTimeTitle', 'frameTimeCause'],
  },
  packetLoss: {
    lossPercent: ['packetLossTitle', 'packetLossCause'],
    pingJitter: ['packetLossTitle', 'jitterCause'],
  },
  network: {
    pingElevatedVsNormal: ['networkTitle', 'networkElevatedCause'],
    pingHigh: ['networkTitle', 'networkCause'],
  },
  mixed: {
    bothSignals: ['mixedTitle', 'mixedCause'],
  },
};

function readSavedState() {
  if (typeof localStorage === 'undefined') return { before: null, triedSteps: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { before: null, triedSteps: [] };
    const parsed = JSON.parse(raw);
    return {
      before: parsed?.before || null,
      triedSteps: Array.isArray(parsed?.triedSteps) ? parsed.triedSteps : [],
    };
  } catch {
    return { before: null, triedSteps: [] };
  }
}

function writeSavedState(state) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota restrictions
  }
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    notify('success', successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    notify('success', successMsg);
  }
}

function formatNumberLocale(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  const lang = document.documentElement.lang || 'en';
  try {
    return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(val);
  } catch {
    return String(val);
  }
}

function formatTimestamp(ts) {
  if (!ts) return '';
  const lang = document.documentElement.lang || 'en';
  try {
    return new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString();
  }
}

function resolveFieldError(field, reason) {
  const rule = FIELD_RULES[field] || { min: 0, max: 2000 };
  if (reason === 'notNumeric') return t('performanceCheck.errNotNumeric');
  if (reason === 'notFinite') return t('performanceCheck.errNotFinite');
  if (reason === 'negative') return t('performanceCheck.errNegative');
  if (reason === 'tooSmall') return t('performanceCheck.errTooSmall', { min: rule.min });
  return t('performanceCheck.errOutOfRange', { min: rule.min, max: rule.max });
}

export function mountPerformanceCheckStudio() {
  const root = document.getElementById('performance-check');
  const form = document.getElementById('perf-check-form');
  if (!root || !form) return;

  const optionalDetails = document.getElementById('perf-optional-details');
  const formAlert = document.getElementById('perf-form-alert');
  const badgeEl = document.getElementById('perf-category-badge');
  const titleEl = document.getElementById('perf-result-title');
  const causeEl = document.getElementById('perf-result-cause');
  const evidenceWrap = document.getElementById('perf-evidence-wrap');
  const evidenceList = document.getElementById('perf-evidence-list');
  const stepsList = document.getElementById('perf-steps-list');
  const beforeEmpty = document.getElementById('perf-before-empty');
  const beforeWrap = document.getElementById('perf-before-table-wrap');
  const beforeMeta = document.getElementById('perf-before-meta');
  const beforeTbody = document.getElementById('perf-before-tbody');
  const clearBeforeBtn = document.getElementById('perf-clear-before-btn');
  const summaryEl = document.getElementById('perf-support-summary');

  const inputIds = [
    'fps',
    'ping',
    'packetLoss',
    'normalFps',
    'stutterFps',
    'frameTimeMs',
    'normalPing',
    'monitorHz',
    'offlineIssue',
  ];

  let savedState = readSavedState();

  function collectRawInputs() {
    const raw = {};
    for (const field of inputIds) {
      const el = document.getElementById(`perf-input-${field}`);
      raw[field] = el ? el.value : '';
    }
    return raw;
  }

  function applyFieldErrors(errors, revealOptionalErrors) {
    let firstErrorEl = null;
    let hasError = false;
    for (const field of Object.keys(FIELD_RULES)) {
      const inputEl = document.getElementById(`perf-input-${field}`);
      const errEl = document.getElementById(`perf-err-${field}`);
      if (!inputEl || !errEl) continue;
      const reason = errors[field];
      if (reason) {
        hasError = true;
        inputEl.setAttribute('aria-invalid', 'true');
        errEl.textContent = resolveFieldError(field, reason);
        errEl.hidden = false;
        if (
          revealOptionalErrors &&
          optionalDetails &&
          optionalDetails.contains(inputEl) &&
          !optionalDetails.open
        ) {
          optionalDetails.open = true;
        }
        if (!firstErrorEl) firstErrorEl = inputEl;
      } else {
        inputEl.removeAttribute('aria-invalid');
        errEl.textContent = '';
        errEl.hidden = true;
      }
    }
    if (formAlert) formAlert.hidden = !hasError;
    return firstErrorEl;
  }

  function renderEvidence(diag) {
    if (!evidenceWrap || !evidenceList) return;
    evidenceList.replaceChildren();
    if (!diag.evidence.length) {
      evidenceWrap.hidden = true;
      return;
    }
    evidenceWrap.hidden = false;

    const unitMap = {
      fps: 'FPS',
      stutterFps: 'FPS',
      frameTimeMs: 'ms',
      ping: 'ms',
      packetLoss: '%',
    };

    const labelMap = {
      fps: t('performanceCheck.labelFps'),
      stutterFps: t('performanceCheck.labelStutterFps'),
      frameTimeMs: t('performanceCheck.labelFrameTimeMs'),
      ping: t('performanceCheck.labelPing'),
      packetLoss: t('performanceCheck.labelLoss'),
      offlineIssue: t('performanceCheck.labelOffline'),
    };

    for (const item of diag.evidence) {
      const li = document.createElement('li');
      li.className = item.flagged
        ? 'inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-200'
        : 'inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#09090b] px-2.5 py-1 text-zinc-300';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${labelMap[item.id] || item.id}:`;
      li.appendChild(nameSpan);

      const valSpan = document.createElement('span');
      valSpan.dir = 'ltr';
      valSpan.className = 'font-mono font-semibold';
      if (item.id === 'offlineIssue') {
        valSpan.textContent =
          item.value === 'yes' ? t('performanceCheck.yes') : t('performanceCheck.no');
      } else if (item.id === 'packetLoss' && item.extra?.isZeroValid) {
        valSpan.textContent = `${formatNumberLocale(0)}% (${t('performanceCheck.evidenceZeroLossOk')})`;
      } else {
        const unit = unitMap[item.id] || '';
        valSpan.textContent = `${formatNumberLocale(item.value)}${unit === '%' ? '%' : unit ? ` ${unit}` : ''}`;
      }
      li.appendChild(valSpan);
      evidenceList.appendChild(li);
    }
  }

  function renderSteps(category) {
    if (!stepsList) return;
    stepsList.replaceChildren();
    const keys = STEP_KEY_MAP[category] || STEP_KEY_MAP.insufficient;
    const triedSet = new Set(savedState.triedSteps || []);

    for (const stepKey of keys) {
      const li = document.createElement('li');
      const label = document.createElement('label');
      label.className =
        'flex items-start gap-2.5 rounded-lg border border-white/[0.07] bg-[#09090b] px-3 py-2 cursor-pointer hover:border-white/15 transition-colors';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = stepKey;
      cb.checked = triedSet.has(stepKey);
      cb.className =
        'mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-600 bg-zinc-900 text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400';

      cb.addEventListener('change', () => {
        const nextSet = new Set(savedState.triedSteps || []);
        if (cb.checked) nextSet.add(stepKey);
        else nextSet.delete(stepKey);
        savedState = { ...savedState, triedSteps: Array.from(nextSet) };
        writeSavedState(savedState);
        updateSummary(diagnosePerformance(collectRawInputs()));
      });

      const span = document.createElement('span');
      span.className = 'leading-relaxed';
      span.textContent = t(`performanceCheck.${stepKey}`);

      label.appendChild(cb);
      label.appendChild(span);
      li.appendChild(label);
      stepsList.appendChild(li);
    }
  }

  function renderBeforeAfter(diag) {
    if (!beforeEmpty || !beforeWrap || !beforeTbody || !clearBeforeBtn) return;
    const before = savedState.before;
    if (!before || !before.metrics) {
      beforeEmpty.hidden = false;
      beforeWrap.hidden = true;
      clearBeforeBtn.hidden = true;
      return;
    }

    beforeEmpty.hidden = true;
    beforeWrap.hidden = false;
    clearBeforeBtn.hidden = false;
    if (beforeMeta) {
      beforeMeta.textContent = `${t('performanceCheck.beforeSavedAt')}: ${formatTimestamp(before.savedAt)}`;
    }

    const deltas = computeBeforeAfterDelta(before.metrics, diag.valid ? diag.metrics : null);
    const rows = [
      {
        label: t('performanceCheck.labelFps'),
        b: before.metrics.fps,
        a: diag.valid ? diag.metrics.fps : null,
        d: deltas?.fpsDelta ?? null,
        unit: '',
        higherBetter: true,
      },
      {
        label: t('performanceCheck.labelFrameTimeMs'),
        b: before.metrics.effectiveFrameTimeMs,
        a: diag.valid ? diag.metrics.effectiveFrameTimeMs : null,
        d: deltas?.frameTimeDelta ?? null,
        unit: ' ms',
        higherBetter: false,
      },
      {
        label: t('performanceCheck.labelPing'),
        b: before.metrics.ping,
        a: diag.valid ? diag.metrics.ping : null,
        d: deltas?.pingDelta ?? null,
        unit: ' ms',
        higherBetter: false,
      },
      {
        label: t('performanceCheck.labelLoss'),
        b: before.metrics.packetLoss,
        a: diag.valid ? diag.metrics.packetLoss : null,
        d: deltas?.lossDelta ?? null,
        unit: '%',
        higherBetter: false,
      },
    ];

    beforeTbody.replaceChildren();
    for (const r of rows) {
      const tr = document.createElement('tr');

      const tdName = document.createElement('td');
      tdName.className = 'py-2 pr-3 font-sans text-zinc-200';
      tdName.textContent = r.label;

      const tdB = document.createElement('td');
      tdB.className = 'py-2 px-3 text-zinc-300';
      tdB.dir = 'ltr';
      tdB.textContent = r.b !== null && r.b !== undefined ? `${formatNumberLocale(r.b)}${r.unit}` : '—';

      const tdA = document.createElement('td');
      tdA.className = 'py-2 px-3 text-zinc-100 font-semibold';
      tdA.dir = 'ltr';
      tdA.textContent = r.a !== null && r.a !== undefined ? `${formatNumberLocale(r.a)}${r.unit}` : '—';

      const tdD = document.createElement('td');
      tdD.dir = 'ltr';
      let deltaClass = 'py-2 pl-3 text-zinc-400';
      let deltaText = '—';
      if (r.d !== null && r.d !== undefined) {
        const sign = r.d > 0 ? '+' : '';
        deltaText = `${sign}${formatNumberLocale(r.d)}${r.unit}`;
        const improved = r.higherBetter ? r.d > 0 : r.d < 0;
        const worsened = r.higherBetter ? r.d < 0 : r.d > 0;
        if (improved) deltaClass = 'py-2 pl-3 text-emerald-400 font-semibold';
        else if (worsened) deltaClass = 'py-2 pl-3 text-rose-400 font-semibold';
      }
      tdD.className = deltaClass;
      tdD.textContent = deltaText;

      tr.appendChild(tdName);
      tr.appendChild(tdB);
      tr.appendChild(tdA);
      tr.appendChild(tdD);
      beforeTbody.appendChild(tr);
    }
  }

  function updateSummary(diag) {
    if (!summaryEl) return;
    const textKeys = RESULT_TEXT_MAP[diag.category]?.[diag.reasonCode] || ['insufficientNoMetricsTitle', 'insufficientNoMetricsCause'];
    const m = diag.metrics;
    const na = t('performanceCheck.summaryNotEntered');

    const metricParts = [
      `${t('performanceCheck.labelFps')}: ${m.fps !== null ? formatNumberLocale(m.fps) : na}`,
      `${t('performanceCheck.labelPing')}: ${m.ping !== null ? `${formatNumberLocale(m.ping)} ms` : na}`,
      `${t('performanceCheck.labelLoss')}: ${m.packetLoss !== null ? `${formatNumberLocale(m.packetLoss)}%` : na}`,
    ];
    if (m.frameTimeMs !== null) metricParts.push(`${t('performanceCheck.labelFrameTimeMs')}: ${formatNumberLocale(m.frameTimeMs)} ms`);
    if (m.stutterFps !== null) metricParts.push(`${t('performanceCheck.labelStutterFps')}: ${formatNumberLocale(m.stutterFps)}`);
    if (m.normalFps !== null) metricParts.push(`${t('performanceCheck.labelNormalFps')}: ${formatNumberLocale(m.normalFps)}`);
    if (m.normalPing !== null) metricParts.push(`${t('performanceCheck.labelNormalPing')}: ${formatNumberLocale(m.normalPing)} ms`);
    if (m.monitorHz !== null) metricParts.push(`${t('performanceCheck.labelMonitorHz')}: ${formatNumberLocale(m.monitorHz)} Hz`);
    if (m.offlineIssue !== 'unknown') {
      metricParts.push(
        `${t('performanceCheck.labelOffline')}: ${m.offlineIssue === 'yes' ? t('performanceCheck.yes') : t('performanceCheck.no')}`,
      );
    }

    const activeStepKeys = STEP_KEY_MAP[diag.category] || [];
    const triedInCategory = (savedState.triedSteps || [])
      .filter((k) => activeStepKeys.includes(k))
      .map((k) => `- ${t(`performanceCheck.${k}`)}`);

    const lines = [
      `${t('performanceCheck.summaryHeader')} (${window.location.href})`,
      `${t('performanceCheck.summaryDiagnosisLabel')}: ${t(`performanceCheck.${textKeys[0]}`)}`,
      `${t('performanceCheck.summaryMetricsLabel')}: ${metricParts.join(' | ')}`,
    ];

    if (savedState.before?.metrics && diag.valid) {
      const d = computeBeforeAfterDelta(savedState.before.metrics, diag.metrics);
      const deltaParts = [];
      if (d?.fpsDelta !== null) deltaParts.push(`FPS ${d.fpsDelta > 0 ? '+' : ''}${formatNumberLocale(d.fpsDelta)}`);
      if (d?.frameTimeDelta !== null) deltaParts.push(`ms ${d.frameTimeDelta > 0 ? '+' : ''}${formatNumberLocale(d.frameTimeDelta)}`);
      if (d?.pingDelta !== null) deltaParts.push(`Ping ${d.pingDelta > 0 ? '+' : ''}${formatNumberLocale(d.pingDelta)}`);
      if (d?.lossDelta !== null) deltaParts.push(`Loss ${d.lossDelta > 0 ? '+' : ''}${formatNumberLocale(d.lossDelta)}%`);
      if (deltaParts.length) {
        lines.push(`${t('performanceCheck.summaryDeltaLabel')}: ${deltaParts.join(' | ')}`);
      }
    }

    lines.push(
      `${t('performanceCheck.summaryTriedLabel')}: ${triedInCategory.length ? `\n${triedInCategory.join('\n')}` : t('performanceCheck.summaryNoneTried')}`,
    );
    summaryEl.textContent = lines.join('\n');
  }

  function evaluateAndRender({ revealOptionalErrors = false } = {}) {
    const diag = diagnosePerformance(collectRawInputs());
    const firstErrEl = applyFieldErrors(diag.errors, revealOptionalErrors);

    if (badgeEl) {
      const badgeKeyMap = {
        insufficient: 'badgeInsufficient',
        frameTime: 'badgeFrameTime',
        packetLoss: 'badgePacketLoss',
        network: 'badgeNetwork',
        mixed: 'badgeMixed',
      };
      badgeEl.className = `inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border ${BADGE_CLASSES[diag.category] || BADGE_CLASSES.insufficient}`;
      badgeEl.textContent = t(`performanceCheck.${badgeKeyMap[diag.category] || 'badgeInsufficient'}`);
    }

    const textKeys = RESULT_TEXT_MAP[diag.category]?.[diag.reasonCode] || ['insufficientNoMetricsTitle', 'insufficientNoMetricsCause'];
    if (titleEl) titleEl.textContent = t(`performanceCheck.${textKeys[0]}`);
    if (causeEl) causeEl.textContent = t(`performanceCheck.${textKeys[1]}`);

    renderEvidence(diag);
    renderSteps(diag.category);
    renderBeforeAfter(diag);
    updateSummary(diag);

    return { diag, firstErrEl };
  }

  // Telemetry copy handlers (combined preset + per-ConVar buttons)
  const copyAllBtn = root.querySelector('[data-copy-telemetry]');
  const presetEl = root.querySelector('#performance-telemetry');
  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', () => {
      const text = presetEl?.textContent?.trim() || getTelemetryPresetCommand();
      copyText(text, copyAllBtn.dataset.copied || t('performanceCheck.copied'));
    });
  }

  root.querySelectorAll('[data-perf-copy-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-perf-copy-cmd');
      if (cmd) copyText(cmd, t('performanceCheck.copied'));
    });
  });

  // Form submit & live evaluation
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { firstErrEl } = evaluateAndRender({ revealOptionalErrors: true });
    if (firstErrEl) firstErrEl.focus();
  });

  for (const field of inputIds) {
    const el = document.getElementById(`perf-input-${field}`);
    if (!el) continue;
    const evName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evName, () => evaluateAndRender({ revealOptionalErrors: false }));
  }

  document.getElementById('perf-save-before-btn')?.addEventListener('click', () => {
    const { diag, firstErrEl } = evaluateAndRender({ revealOptionalErrors: true });
    if (!diag.valid || firstErrEl) {
      firstErrEl?.focus();
      return;
    }
    savedState = {
      ...savedState,
      before: {
        savedAt: new Date().toISOString(),
        metrics: diag.metrics,
      },
    };
    writeSavedState(savedState);
    renderBeforeAfter(diag);
    updateSummary(diag);
    notify('success', t('performanceCheck.savedBeforeMsg'));
  });

  document.getElementById('perf-reset-btn')?.addEventListener('click', () => {
    for (const field of inputIds) {
      const el = document.getElementById(`perf-input-${field}`);
      if (!el) continue;
      el.value = el.tagName === 'SELECT' ? 'unknown' : '';
    }
    evaluateAndRender({ revealOptionalErrors: false });
  });

  clearBeforeBtn?.addEventListener('click', () => {
    savedState = { ...savedState, before: null };
    writeSavedState(savedState);
    evaluateAndRender({ revealOptionalErrors: false });
  });

  document.getElementById('perf-copy-summary-btn')?.addEventListener('click', () => {
    if (summaryEl?.textContent) {
      copyText(summaryEl.textContent, t('performanceCheck.summaryCopied'));
    }
  });

  evaluateAndRender({ revealOptionalErrors: false });
}
