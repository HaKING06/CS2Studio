import { CS2_COMMANDS } from './cs2CommandsData.js';

export const TELEMETRY_COMMAND_IDS = [
  'cl_hud_telemetry_frametime_show',
  'cl_hud_telemetry_ping_show',
  'cl_hud_telemetry_net_misdelivery_show',
  'cl_hud_telemetry_serverrecvmargin_graph_show',
];

export const STEAM_TELEMETRY_FAQ_URL =
  'https://help.steampowered.com/en/faqs/view/5E6F-5B36-5485-F6B9';

export const FIELD_RULES = {
  fps: { min: 1, max: 2000 },
  ping: { min: 0, max: 2000 },
  packetLoss: { min: 0, max: 100 },
  normalFps: { min: 1, max: 2000 },
  stutterFps: { min: 1, max: 2000 },
  frameTimeMs: { min: 0.1, max: 1000 },
  normalPing: { min: 0, max: 2000 },
  monitorHz: { min: 30, max: 1000 },
};

/**
 * Resolves live Telemetry HUD command entries directly from the shared CS2 command catalog.
 */
export function getTelemetryCatalogEntries() {
  return TELEMETRY_COMMAND_IDS.map((id) => CS2_COMMANDS.find((c) => c.id === id)).filter(Boolean);
}

/**
 * Builds the `; `-separated CS2 console snippet enabling live Valve Telemetry HUD counters (`2` = Always Show).
 */
export function getTelemetryPresetCommand() {
  return getTelemetryCatalogEntries()
    .map((entry) => entry.variants?.find((v) => v.endsWith(' 2')) || entry.cmd || entry.variants?.[0])
    .filter(Boolean)
    .join('; ');
}

/**
 * Parses numeric input with either dot `.` or locale comma `,` decimal separator.
 * Explicitly separates empty strings (`empty: true`) from `0` (`empty: false, value: 0`).
 */
export function parseLocaleNumber(raw) {
  if (raw === null || raw === undefined) {
    return { empty: true, invalid: false, reason: null, value: null };
  }
  const str = String(raw).trim();
  if (str === '') {
    return { empty: true, invalid: false, reason: null, value: null };
  }
  const compact = str.replace(/\s+/g, '');
  if (!/^[+-]?\d+(?:[.,]\d+)?$/.test(compact)) {
    return { empty: false, invalid: true, reason: 'notNumeric', value: null };
  }
  const normalized = compact.replace(',', '.');
  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    return { empty: false, invalid: true, reason: 'notFinite', value: null };
  }
  return { empty: false, invalid: false, reason: null, value: num };
}

/**
 * Validates all basic and optional Performance Check fields with clear field-level error codes.
 */
export function validatePerformanceInputs(raw = {}) {
  const errors = {};
  const parsed = {};

  for (const [field, rule] of Object.entries(FIELD_RULES)) {
    const res = parseLocaleNumber(raw[field]);
    if (res.empty) {
      parsed[field] = null;
      continue;
    }
    if (res.invalid) {
      errors[field] = res.reason;
      parsed[field] = null;
      continue;
    }
    if (res.value < 0) {
      errors[field] = 'negative';
      parsed[field] = null;
      continue;
    }
    if (res.value < rule.min) {
      errors[field] = rule.min > 0 ? 'tooSmall' : 'belowMin';
      parsed[field] = null;
      continue;
    }
    if (res.value > rule.max) {
      errors[field] = 'outOfRange';
      parsed[field] = null;
      continue;
    }
    parsed[field] = Math.round(res.value * 100) / 100;
  }

  const rawOffline = String(raw.offlineIssue || 'unknown');
  parsed.offlineIssue = ['unknown', 'yes', 'no'].includes(rawOffline) ? rawOffline : 'unknown';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsed,
  };
}

/**
 * Pure diagnostic evaluator for CS2 FPS / frame-time vs ping / packet-loss / jitter symptoms.
 * Thresholds are approximate guides only and never assert hardware failure, ISP faults, or server bugs.
 */
export function diagnosePerformance(rawInputs = {}) {
  const { valid, errors, parsed } = validatePerformanceInputs(rawInputs);

  const {
    fps,
    ping,
    packetLoss,
    normalFps,
    stutterFps,
    frameTimeMs,
    normalPing,
    monitorHz,
    offlineIssue,
  } = parsed;

  const observedFpsForDrop = stutterFps ?? fps;
  const fpsDropPct =
    normalFps !== null && observedFpsForDrop !== null && normalFps > 0
      ? Math.round(((normalFps - observedFpsForDrop) / normalFps) * 1000) / 10
      : null;

  const computedFrameTimeFromStutter = stutterFps !== null ? Math.round((1000 / stutterFps) * 10) / 10 : null;
  const computedFrameTimeFromFps = fps !== null ? Math.round((1000 / fps) * 10) / 10 : null;
  const effectiveFrameTimeMs =
    frameTimeMs !== null
      ? frameTimeMs
      : computedFrameTimeFromStutter !== null
        ? computedFrameTimeFromStutter
        : computedFrameTimeFromFps;

  const pingDeltaMs =
    ping !== null && normalPing !== null ? Math.round((ping - normalPing) * 10) / 10 : null;

  const metrics = {
    fps,
    ping,
    packetLoss,
    normalFps,
    stutterFps,
    frameTimeMs,
    effectiveFrameTimeMs,
    normalPing,
    monitorHz,
    offlineIssue,
    fpsDropPct,
    pingDeltaMs,
  };

  if (!valid) {
    return {
      valid: false,
      errors,
      metrics,
      category: 'insufficient',
      reasonCode: 'validationError',
      signals: { frameSignal: false, lossJitterSignal: false, latencySignal: false },
      evidence: [],
    };
  }

  const coreObservedCount = [fps, ping, packetLoss].filter((v) => v !== null).length;
  const hasAnyFrameInput = fps !== null || stutterFps !== null || frameTimeMs !== null;
  const hasAnyNetworkInput = ping !== null || packetLoss !== null;

  if (!hasAnyFrameInput && !hasAnyNetworkInput && offlineIssue === 'unknown') {
    return {
      valid: true,
      errors,
      metrics,
      category: 'insufficient',
      reasonCode: 'noMetrics',
      signals: { frameSignal: false, lossJitterSignal: false, latencySignal: false },
      evidence: [],
    };
  }

  // Approximate diagnostic thresholds (explicitly presented as heuristics, never definitive verdicts)
  const hzFrameBudgetMs = monitorHz ? Math.max(1000 / monitorHz, 4) : 16.67;
  const spikeFrameThresholdMs = monitorHz && monitorHz >= 144 ? 12 : 16.7;

  const frameTimeSpikeTriggered =
    frameTimeMs !== null && (frameTimeMs >= spikeFrameThresholdMs || frameTimeMs >= hzFrameBudgetMs * 1.8);
  const stutterFpsTriggered =
    stutterFps !== null &&
    (stutterFps < 60 ||
      (monitorHz !== null && stutterFps < monitorHz * 0.85) ||
      (normalFps !== null && stutterFps <= normalFps * 0.72));
  const avgFpsTriggered =
    fps !== null &&
    (fps < 60 ||
      (monitorHz !== null && fps < monitorHz * 0.85) ||
      (normalFps !== null && fps <= normalFps * 0.75) ||
      (fpsDropPct !== null && fpsDropPct >= 25));

  const packetLossTriggered = packetLoss !== null && packetLoss > 0;
  const jitterTriggered = pingDeltaMs !== null && pingDeltaMs >= 20;
  const lossJitterSignal = packetLossTriggered || jitterTriggered;
  const latencyTriggered =
    (ping !== null && ping >= 75) || (pingDeltaMs !== null && pingDeltaMs >= 12);

  const offlineFrameSignal =
    offlineIssue === 'yes' && (hasAnyFrameInput || (!lossJitterSignal && !latencyTriggered));
  const frameSignal =
    frameTimeSpikeTriggered || stutterFpsTriggered || avgFpsTriggered || offlineFrameSignal;

  // Build supporting evidence entries strictly from entered measurements
  const evidence = [];
  if (fps !== null) {
    evidence.push({
      id: 'fps',
      value: fps,
      flagged: avgFpsTriggered,
      extra: { normalFps, fpsDropPct, monitorHz },
    });
  }
  if (stutterFps !== null) {
    evidence.push({
      id: 'stutterFps',
      value: stutterFps,
      flagged: stutterFpsTriggered,
      extra: { normalFps, monitorHz },
    });
  }
  if (frameTimeMs !== null) {
    evidence.push({
      id: 'frameTimeMs',
      value: frameTimeMs,
      flagged: frameTimeSpikeTriggered,
      extra: { spikeThresholdMs: spikeFrameThresholdMs },
    });
  }
  if (ping !== null) {
    evidence.push({
      id: 'ping',
      value: ping,
      flagged: latencyTriggered || jitterTriggered,
      extra: { normalPing, pingDeltaMs },
    });
  }
  if (packetLoss !== null) {
    evidence.push({
      id: 'packetLoss',
      value: packetLoss,
      flagged: packetLossTriggered,
      extra: { isZeroValid: packetLoss === 0 },
    });
  }
  if (offlineIssue !== 'unknown') {
    evidence.push({
      id: 'offlineIssue',
      value: offlineIssue,
      flagged: offlineIssue === 'yes',
      extra: {},
    });
  }

  // Require at least two core readings unless one side has a clear standalone anomaly or offline confirmation
  const hasClearSingleAnomaly = frameSignal || lossJitterSignal || latencyTriggered;
  if (coreObservedCount < 2 && !hasClearSingleAnomaly) {
    return {
      valid: true,
      errors,
      metrics,
      category: 'insufficient',
      reasonCode: 'incompletePair',
      signals: { frameSignal: false, lossJitterSignal: false, latencySignal: false },
      evidence,
    };
  }

  let category = 'insufficient';
  let reasonCode = 'averagesHideSpikes';

  if (frameSignal && (lossJitterSignal || latencyTriggered)) {
    category = 'mixed';
    reasonCode = 'bothSignals';
  } else if (frameSignal) {
    category = 'frameTime';
    reasonCode = offlineIssue === 'yes' ? 'offlineConfirmedFrame' : 'frameSignal';
  } else if (lossJitterSignal) {
    category = 'packetLoss';
    reasonCode = packetLossTriggered ? 'lossPercent' : 'pingJitter';
  } else if (latencyTriggered) {
    category = 'network';
    reasonCode = pingDeltaMs !== null && pingDeltaMs >= 12 ? 'pingElevatedVsNormal' : 'pingHigh';
  }

  return {
    valid: true,
    errors,
    metrics,
    category,
    reasonCode,
    signals: {
      frameSignal,
      lossJitterSignal,
      latencySignal: latencyTriggered,
    },
    evidence,
  };
}

/**
 * Computes deltas between a saved "Before" baseline and current "After" measurements.
 */
export function computeBeforeAfterDelta(before = null, after = null) {
  if (!before || !after) return null;
  const diff = (a, b) => (a !== null && a !== undefined && b !== null && b !== undefined ? Math.round((b - a) * 100) / 100 : null);
  return {
    fpsDelta: diff(before.fps, after.fps),
    frameTimeDelta: diff(before.effectiveFrameTimeMs, after.effectiveFrameTimeMs),
    pingDelta: diff(before.ping, after.ping),
    lossDelta: diff(before.packetLoss, after.packetLoss),
  };
}
