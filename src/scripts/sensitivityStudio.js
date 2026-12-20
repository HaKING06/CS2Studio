/**
 * Client-side controller for CS2 Sensitivity Converter, eDPI, cm/360°,
 * 534 Verified Pro Sensitivity Matcher, and 7-Step PSA Finder.
 * 100% client-side, exact engine yaw math, saves optionally to cs2studio_state_v1.
 */
import { loadState, saveState } from '../utils/storage.js';

export const GAME_YAWS = {
  cs2: { name: 'Counter-Strike 2 (CS2)', yaw: 0.022 },
  valorant: { name: 'Valorant', yaw: 0.07 },
  apex: { name: 'Apex Legends', yaw: 0.022 },
  ow2: { name: 'Overwatch 2', yaw: 0.0066 },
  cod: { name: 'Call of Duty / Warzone', yaw: 0.0066 },
  r6: { name: 'Rainbow Six Siege', yaw: 0.005729578 },
  fortnite: { name: 'Fortnite (% slider)', yaw: 0.005555 },
  pubg: { name: 'PUBG (General ~)', yaw: 0.002222 },
};

const PSA_FACTORS = [
  [0.5, 1.5],
  [0.6, 1.4],
  [0.7, 1.3],
  [0.8, 1.2],
  [0.85, 1.15],
  [0.9, 1.1],
  [0.95, 1.05],
];

function parseDec(val) {
  if (val === null || val === undefined) return NaN;
  const s = String(val).trim().replace(',', '.');
  if (!s) return NaN;
  return Number(s);
}

function fmt(tpl, vars = {}) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}

export function mountSensitivityStudio() {
  const root = document.getElementById('cs2-sensitivity-root');
  if (!root) return;

  let pros = [];
  let ui = {};
  let profilePrefix = '/articles/';
  try {
    pros = JSON.parse(root.dataset.pros || '[]');
    ui = JSON.parse(root.dataset.ui || '{}');
    profilePrefix = root.dataset.profilePrefix || '/articles/';
  } catch {
    // Ignore parse error
  }

  const fromSel = document.getElementById('sens-from-game');
  const toSel = document.getElementById('sens-to-game');
  const swapBtn = document.getElementById('sens-swap-btn');
  const dpiIn = document.getElementById('sens-dpi-input');
  const sensIn = document.getElementById('sens-val-input');
  const zoomIn = document.getElementById('sens-zoom-input');
  const errEl = document.getElementById('sens-error-msg');

  const outTarget = document.getElementById('sens-out-target');
  const outCs2 = document.getElementById('sens-out-cs2');
  const outEdpi = document.getElementById('sens-out-edpi');
  const outCm = document.getElementById('sens-out-cm360');
  const outIn = document.getElementById('sens-out-in360');
  const cmdEl = document.getElementById('sens-console-cmd');
  const copyBtn = document.getElementById('sens-copy-cmd');
  const saveBtn = document.getElementById('sens-save-autoexec');
  const saveToast = document.getElementById('sens-save-toast');
  const proGrid = document.getElementById('sens-pro-matches');

  let latestCs2Sens = 1.25;
  let latestZoomSens = 1.0;

  function renderProMatches(edpi) {
    if (!proGrid || !pros.length || !Number.isFinite(edpi) || edpi <= 0) return;
    const ranked = pros
      .map((p) => ({ ...p, diff: Math.abs(p.edpi - edpi) }))
      .sort((a, b) => a.diff - b.diff || a.player.localeCompare(b.player))
      .slice(0, 6);

    proGrid.textContent = '';
    for (const p of ranked) {
      const card = document.createElement('div');
      card.className = 'rounded-xl border border-white/[0.08] bg-[#09090b] hover:border-amber-500/35 p-4 flex flex-col justify-between gap-3 transition-colors';

      const top = document.createElement('div');
      top.className = 'flex items-start justify-between gap-2';

      const nameWrap = document.createElement('div');
      const h3 = document.createElement('div');
      h3.className = 'text-sm font-bold text-white';
      h3.textContent = p.player;
      const team = document.createElement('div');
      team.className = 'text-[11px] text-zinc-400';
      team.textContent = p.team || 'CS2 Pro';
      nameWrap.append(h3, team);

      const delta = document.createElement('span');
      const exact = p.diff < 1;
      delta.setAttribute('dir', 'ltr');
      delta.className = exact
        ? 'rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-300'
        : 'rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300';
      const signed = Math.round(p.edpi - edpi);
      delta.textContent = exact ? ui.proExact || 'Exact' : `${signed > 0 ? '+' : ''}${signed} eDPI`;

      top.append(nameWrap, delta);

      const stats = document.createElement('div');
      stats.setAttribute('dir', 'ltr');
      stats.className = 'grid grid-cols-3 gap-1.5 text-[11px] font-mono';
      stats.innerHTML =
        `<div class="rounded bg-zinc-950 border border-white/[0.06] px-2 py-1"><div class="text-[9px] text-zinc-500">DPI</div><div class="text-zinc-100">${p.dpi}</div></div>` +
        `<div class="rounded bg-zinc-950 border border-white/[0.06] px-2 py-1"><div class="text-[9px] text-zinc-500">SENS</div><div class="text-zinc-100">${p.sens}</div></div>` +
        `<div class="rounded bg-zinc-950 border border-white/[0.06] px-2 py-1"><div class="text-[9px] text-zinc-500">eDPI</div><div class="text-amber-300 font-semibold">${p.edpi}</div></div>`;

      const foot = document.createElement('div');
      foot.className = 'flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[11px]';
      const cmEl = document.createElement('span');
      cmEl.setAttribute('dir', 'ltr');
      cmEl.className = 'font-mono text-zinc-400 truncate';
      cmEl.textContent = p.cm360 ? `${p.cm360} cm/360°` : '';
      foot.appendChild(cmEl);

      if (p.hasProfilePage) {
        const a = document.createElement('a');
        a.href = `${profilePrefix}${p.slug}-cs2-crosshair/`;
        a.className = 'text-amber-300 hover:text-amber-200 font-medium shrink-0';
        a.textContent = `${ui.proProfileCta || 'Profile'} →`;
        foot.appendChild(a);
      }

      card.append(top, stats, foot);
      proGrid.appendChild(card);
    }
  }

  function recompute() {
    const fromKey = fromSel?.value || 'valorant';
    const toKey = toSel?.value || 'cs2';
    const dpi = parseDec(dpiIn?.value);
    const sens = parseDec(sensIn?.value);
    const zoom = parseDec(zoomIn?.value);

    const valid = Number.isFinite(dpi) && dpi >= 50 && dpi <= 32000 && Number.isFinite(sens) && sens > 0 && sens <= 100;
    if (errEl) errEl.classList.toggle('hidden', valid);
    if (!valid) return;

    const fromYaw = GAME_YAWS[fromKey]?.yaw || 0.022;
    const toYaw = GAME_YAWS[toKey]?.yaw || 0.022;

    const targetSens = (sens * fromYaw) / toYaw;
    const cs2Sens = (sens * fromYaw) / GAME_YAWS.cs2.yaw;
    const cs2Edpi = dpi * cs2Sens;
    const cm360 = 41563.6363636 / cs2Edpi;
    const in360 = cm360 / 2.54;
    const cleanZoom = Number.isFinite(zoom) && zoom > 0 && zoom <= 5 ? zoom : 1.0;

    latestCs2Sens = Math.round(cs2Sens * 10000) / 10000;
    latestZoomSens = Math.round(cleanZoom * 1000) / 1000;

    if (outTarget) outTarget.textContent = targetSens.toFixed(4).replace(/\.?0+$/, '');
    if (outCs2) outCs2.textContent = latestCs2Sens.toFixed(4).replace(/\.?0+$/, '');
    if (outEdpi) outEdpi.textContent = String(Math.round(cs2Edpi * 10) / 10);
    if (outCm) outCm.textContent = `${cm360.toFixed(1)} cm`;
    if (outIn) outIn.textContent = `${in360.toFixed(1)} in`;
    if (cmdEl) cmdEl.textContent = `sensitivity "${latestCs2Sens}"; zoom_sensitivity_ratio "${latestZoomSens}"; m_yaw "0.022"`;

    renderProMatches(cs2Edpi);
  }

  [fromSel, toSel, dpiIn, sensIn, zoomIn].forEach((el) => {
    el?.addEventListener('input', recompute);
    el?.addEventListener('change', recompute);
  });

  swapBtn?.addEventListener('click', () => {
    if (!fromSel || !toSel) return;
    const prevFrom = fromSel.value;
    fromSel.value = toSel.value;
    toSel.value = prevFrom;
    if (outTarget && sensIn && outTarget.textContent) {
      sensIn.value = outTarget.textContent;
    }
    recompute();
  });

  copyBtn?.addEventListener('click', async () => {
    const txt = cmdEl?.textContent || '';
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
      copyBtn.textContent = ui.btnCopied || 'Copied!';
      setTimeout(() => { copyBtn.textContent = ui.btnCopy || 'Copy'; }, 1500);
    } catch {}
  });

  saveBtn?.addEventListener('click', () => {
    const st = loadState();
    st.autoexecOpts.sensitivity = latestCs2Sens;
    st.autoexecOpts.zoomSensitivity = latestZoomSens;
    saveState(st);
    if (saveToast) {
      saveToast.classList.remove('hidden');
      setTimeout(() => saveToast.classList.add('hidden'), 2400);
    }
  });

  // =========================================================================
  // 7-STEP PSA METHOD INTERACTIVE FINDER
  // =========================================================================
  const psaBaseIn = document.getElementById('psa-base-input');
  const psaStepEl = document.getElementById('psa-step-badge');
  const psaLowEl = document.getElementById('psa-val-low');
  const psaMidEl = document.getElementById('psa-val-mid');
  const psaHighEl = document.getElementById('psa-val-high');
  const psaPickLowBtn = document.getElementById('psa-pick-low');
  const psaPickHighBtn = document.getElementById('psa-pick-high');
  const psaResetBtn = document.getElementById('psa-reset-btn');
  const psaDoneBox = document.getElementById('psa-done-box');
  const psaFinalVal = document.getElementById('psa-final-val');
  const psaApplyBtn = document.getElementById('psa-apply-btn');

  let psaStep = 0;
  let psaMid = 1.25;

  function renderPsa() {
    const finished = psaStep >= PSA_FACTORS.length;
    if (finished) {
      if (psaDoneBox) psaDoneBox.classList.remove('hidden');
      if (psaFinalVal) psaFinalVal.textContent = psaMid.toFixed(3);
      if (psaPickLowBtn) psaPickLowBtn.disabled = true;
      if (psaPickHighBtn) psaPickHighBtn.disabled = true;
      if (psaStepEl) psaStepEl.textContent = fmt(ui.psaStepLabel || '7 / 7', { step: 7 });
      return;
    }
    if (psaDoneBox) psaDoneBox.classList.add('hidden');
    if (psaPickLowBtn) psaPickLowBtn.disabled = false;
    if (psaPickHighBtn) psaPickHighBtn.disabled = false;

    const [loF, hiF] = PSA_FACTORS[psaStep];
    const lo = psaMid * loF;
    const hi = psaMid * hiF;
    if (psaStepEl) psaStepEl.textContent = fmt(ui.psaStepLabel || 'Step {step} / 7', { step: psaStep + 1 });
    if (psaLowEl) psaLowEl.textContent = lo.toFixed(3);
    if (psaMidEl) psaMidEl.textContent = psaMid.toFixed(3);
    if (psaHighEl) psaHighEl.textContent = hi.toFixed(3);
  }

  psaBaseIn?.addEventListener('input', () => {
    const v = parseDec(psaBaseIn.value);
    if (Number.isFinite(v) && v > 0.05 && v <= 20) {
      psaMid = v;
      psaStep = 0;
      renderPsa();
    }
  });

  psaPickLowBtn?.addEventListener('click', () => {
    if (psaStep >= PSA_FACTORS.length) return;
    const lo = psaMid * PSA_FACTORS[psaStep][0];
    psaMid = (psaMid + lo) / 2;
    psaStep++;
    renderPsa();
  });

  psaPickHighBtn?.addEventListener('click', () => {
    if (psaStep >= PSA_FACTORS.length) return;
    const hi = psaMid * PSA_FACTORS[psaStep][1];
    psaMid = (psaMid + hi) / 2;
    psaStep++;
    renderPsa();
  });

  psaResetBtn?.addEventListener('click', () => {
    const v = parseDec(psaBaseIn?.value);
    psaMid = Number.isFinite(v) && v > 0.05 ? v : 1.25;
    psaStep = 0;
    renderPsa();
  });

  psaApplyBtn?.addEventListener('click', () => {
    if (fromSel) fromSel.value = 'cs2';
    if (toSel) toSel.value = 'valorant';
    if (sensIn) sensIn.value = psaMid.toFixed(3);
    recompute();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  recompute();
  renderPsa();
}
