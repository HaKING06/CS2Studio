import { loadState } from '../utils/storage.js';
import { drawCrosshairOnCanvas } from '../utils/crosshairCanvas.js';
import { TacticalArenaAudio } from '../utils/arenaAudioEngine.js';

export function mountAimLabStudio() {
  const root = document.getElementById('aim-lab-studio');
  if (!root) return;

  let ui = {};
  try {
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    ui = {};
  }

  const audio = new TacticalArenaAudio();
  audio.setVolume(0.48);

  // Tab switching
  const tabBtns = root.querySelectorAll('[data-aim-tab]');
  const panels = {
    reaction: document.getElementById('aim-panel-reaction'),
    strafe: document.getElementById('aim-panel-strafe'),
    flick: document.getElementById('aim-panel-flick'),
  };
  let activeTab = 'reaction';

  function setTab(id) {
    activeTab = id;
    tabBtns.forEach((b) => {
      const on = b.dataset.aimTab === id;
      b.setAttribute('aria-selected', String(on));
      b.classList.toggle('bg-amber-500/15', on);
      b.classList.toggle('border-amber-500/45', on);
      b.classList.toggle('text-amber-200', on);
      b.classList.toggle('bg-[#09090b]', !on);
      b.classList.toggle('border-white/10', !on);
      b.classList.toggle('text-zinc-400', !on);
    });
    Object.entries(panels).forEach(([k, el]) => {
      el?.classList.toggle('hidden', k !== id);
    });
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.aimTab)));

  // =========================================================================
  // TAB 1: DUST2 MID-DOORS AWP REACTION TEST
  // =========================================================================
  const rxCanvas = document.getElementById('aim-rx-canvas');
  const rxCtx = rxCanvas ? rxCanvas.getContext('2d') : null;
  const rxStatusEl = document.getElementById('aim-rx-status');
  const rxLastEl = document.getElementById('aim-rx-last');
  const rxAvgEl = document.getElementById('aim-rx-avg');
  const rxBestEl = document.getElementById('aim-rx-best');
  const rxTierEl = document.getElementById('aim-rx-tier');

  let rxState = 'idle'; // idle | wait | go | early | done
  let rxTimer = null;
  let rxGoTime = 0;
  let rxTrials = [];
  let rxBest = Infinity;
  let rxPeekX = 0;

  function drawDust2Doors(mode) {
    if (!rxCtx || !rxCanvas) return;
    const w = rxCanvas.width;
    const h = rxCanvas.height;
    rxCtx.clearRect(0, 0, w, h);

    // Bright Dust2 sandstone alley visible through the narrow double-door slit
    const bgGrad = rxCtx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#d9c49c');
    bgGrad.addColorStop(0.55, '#c8af82');
    bgGrad.addColorStop(1, '#9c835c');
    rxCtx.fillStyle = bgGrad;
    rxCtx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const gapHalf = 22;

    // Left & Right Heavy Wooden Double Doors
    rxCtx.fillStyle = '#3a2d21';
    rxCtx.fillRect(0, 0, cx - gapHalf, h);
    rxCtx.fillRect(cx + gapHalf, 0, w - (cx + gapHalf), h);
    rxCtx.strokeStyle = '#241b13';
    rxCtx.lineWidth = 4;
    rxCtx.beginPath();
    rxCtx.moveTo(cx - gapHalf, 0);
    rxCtx.lineTo(cx - gapHalf, h);
    rxCtx.moveTo(cx + gapHalf, 0);
    rxCtx.lineTo(cx + gapHalf, h);
    rxCtx.stroke();

    // Enemy CT silhouette crossing when GO!
    if (mode === 'go') {
      rxCtx.save();
      rxCtx.beginPath();
      rxCtx.rect(cx - gapHalf, 0, gapHalf * 2, h);
      rxCtx.clip();

      const sx = cx + rxPeekX;
      rxCtx.fillStyle = '#14171f';
      // Torso + Helmet silhouette
      rxCtx.beginPath();
      rxCtx.arc(sx, cy - 26, 15, 0, Math.PI * 2);
      rxCtx.fill();
      rxCtx.fillRect(sx - 19, cy - 11, 38, 86);

      // Subtle rim highlight so silhouette pops crisply like real CS2 contrast
      rxCtx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      rxCtx.lineWidth = 1.6;
      rxCtx.beginPath();
      rxCtx.arc(sx, cy - 26, 15, 0, Math.PI * 2);
      rxCtx.stroke();
      rxCtx.restore();
    }

    // Authentic AWP black scope vignette & crosshair
    const radius = Math.min(w, h) * 0.45;
    rxCtx.save();
    rxCtx.beginPath();
    rxCtx.rect(0, 0, w, h);
    rxCtx.arc(cx, cy, radius, 0, Math.PI * 2, true);
    rxCtx.fillStyle = '#050507';
    rxCtx.fill('evenodd');

    rxCtx.strokeStyle = 'rgba(10,10,12,0.92)';
    rxCtx.lineWidth = 1.4;
    rxCtx.beginPath();
    rxCtx.moveTo(cx - radius, cy);
    rxCtx.lineTo(cx + radius, cy);
    rxCtx.moveTo(cx, cy - radius);
    rxCtx.lineTo(cx, cy + radius);
    rxCtx.stroke();

    // Status pill at bottom of scope
    const statusMap = {
      idle: { txt: ui.rxIdle || 'Click Scope to Start', col: '#f59e0b' },
      wait: { txt: ui.rxWait || 'Wait for crossing…', col: '#a1a1aa' },
      go: { txt: ui.rxGo || 'FIRE NOW!', col: '#10b981' },
      early: { txt: ui.rxEarly || 'Too early!', col: '#f43f5e' },
      done: { txt: ui.rxDone || '5/5 Complete — Click Again', col: '#38bdf8' },
    };
    const st = statusMap[mode] || statusMap.idle;
    rxCtx.fillStyle = 'rgba(9, 9, 11, 0.86)';
    rxCtx.fillRect(0, h - 34, w, 34);
    rxCtx.fillStyle = st.col;
    rxCtx.font = '600 13px system-ui, -apple-system, sans-serif';
    rxCtx.textAlign = 'center';
    rxCtx.fillText(`${st.txt}${rxTrials.length > 0 && mode !== 'done' ? ` (${rxTrials.length}/5)` : ''}`, cx, h - 13);
    rxCtx.restore();
  }

  function updateRxReadout(lastMs = null) {
    if (lastMs !== null && rxLastEl) rxLastEl.textContent = `${lastMs} ms`;
    if (rxTrials.length > 0) {
      const avg = Math.round(rxTrials.reduce((a, b) => a + b, 0) / rxTrials.length);
      if (rxAvgEl) rxAvgEl.textContent = `${avg} ms`;
      if (rxBest < Infinity && rxBestEl) rxBestEl.textContent = `${rxBest} ms`;
      if (rxTierEl) {
        rxTierEl.textContent =
          avg < 175
            ? ui.tierPro || 'Pro AWPer'
            : avg <= 210
              ? ui.tierFaceit || 'FACEIT Lvl 10'
              : avg <= 255
                ? ui.tierPremier || 'Premier 15k+'
                : ui.tierWarmup || 'Warmup';
      }
    }
  }

  function startRxTrial() {
    clearTimeout(rxTimer);
    if (rxTrials.length >= 5) rxTrials = [];
    rxState = 'wait';
    rxPeekX = 0;
    if (rxStatusEl) rxStatusEl.textContent = ui.rxWait || 'Wait…';
    drawDust2Doors('wait');
    const delayMs = 1400 + Math.random() * 2300;
    rxTimer = setTimeout(() => {
      rxState = 'go';
      rxGoTime = performance.now();
      rxPeekX = -4;
      if (rxStatusEl) rxStatusEl.textContent = ui.rxGo || 'FIRE NOW!';
      drawDust2Doors('go');
    }, delayMs);
  }

  rxCanvas?.addEventListener('pointerdown', () => {
    audio.ensureCtx();
    if (rxState === 'idle' || rxState === 'early' || rxState === 'done') {
      startRxTrial();
      return;
    }
    if (rxState === 'wait') {
      clearTimeout(rxTimer);
      rxState = 'early';
      if (rxStatusEl) rxStatusEl.textContent = ui.rxEarly || 'Too early!';
      drawDust2Doors('early');
      return;
    }
    if (rxState === 'go') {
      const elapsed = Math.max(1, Math.round(performance.now() - rxGoTime));
      audio.playShot('awp');
      if (elapsed < 260) audio.playHeadshot();
      rxTrials.push(elapsed);
      if (elapsed < rxBest) rxBest = elapsed;
      updateRxReadout(elapsed);
      if (rxTrials.length >= 5) {
        rxState = 'done';
        if (rxStatusEl) rxStatusEl.textContent = ui.rxDone || '5/5 Complete';
        drawDust2Doors('done');
      } else {
        startRxTrial();
      }
    }
  });

  drawDust2Doors('idle');

  // =========================================================================
  // TAB 2: CS2 COUNTER-STRAFE A↔D TIMING TRAINER (EXACT SOURCE 2 VELOCITY)
  // =========================================================================
  const csCanvas = document.getElementById('aim-cs-canvas');
  const csCtx = csCanvas ? csCanvas.getContext('2d') : null;
  const csVelEl = document.getElementById('aim-cs-vel');
  const csDelayEl = document.getElementById('aim-cs-delay');
  const csAccEl = document.getElementById('aim-cs-acc');
  const csGradeEl = document.getElementById('aim-cs-grade');
  const csFeedbackEl = document.getElementById('aim-cs-feedback');
  const csResetBtn = document.getElementById('aim-cs-reset');
  const csKeyLeftBtn = document.getElementById('aim-cs-btn-a');
  const csKeyRightBtn = document.getElementById('aim-cs-btn-d');
  const csFireBtn = document.getElementById('aim-cs-btn-fire');

  const MAX_AK_SPEED = 215; // u/s
  const ACCURATE_CUTOFF = 73; // ~34% of 215 u/s in CS2
  const CS_FRICTION = 5.2;
  const CS_ACCEL = 5.5;

  let csVel = 0; // signed horizontal u/s
  const csKeys = { a: false, d: false };
  const csHistory = [];
  let csTotalShots = 0;
  let csAccurateShots = 0;
  let csLastBrakeTime = 0;
  let csPrevSpeedAboveCutoff = false;
  let csZeroCrossTime = 0;

  function fireCounterStrafeShot() {
    audio.ensureCtx();
    const speed = Math.round(Math.abs(csVel));
    const isAccurate = speed <= ACCURATE_CUTOFF;
    const stopDeltaMs = csZeroCrossTime > 0 ? Math.max(0, Math.min(999, Math.round(performance.now() - csZeroCrossTime))) : 0;

    csTotalShots += 1;
    if (isAccurate) csAccurateShots += 1;

    audio.playShot('ak47');
    if (isAccurate) audio.playHeadshot();

    if (csHistory.length > 0) {
      csHistory[csHistory.length - 1].shot = isAccurate ? 'good' : 'bad';
    }

    if (csVelEl) {
      csVelEl.textContent = `${speed} u/s`;
      csVelEl.className = `font-mono text-xl font-bold mt-0.5 ${isAccurate ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    if (csDelayEl) csDelayEl.textContent = `${stopDeltaMs} ms`;
    if (csAccEl) csAccEl.textContent = `${Math.round((csAccurateShots / csTotalShots) * 100)}% (${csAccurateShots}/${csTotalShots})`;

    let grade = 'C';
    if (isAccurate && speed <= 25 && stopDeltaMs <= 65) grade = 'S';
    else if (isAccurate && speed <= 50) grade = 'A';
    else if (isAccurate) grade = 'B';
    if (csGradeEl) csGradeEl.textContent = grade;

    if (csFeedbackEl) {
      csFeedbackEl.textContent = isAccurate
        ? `${ui.csAccurateMsg || 'ACCURATE!'} (${speed} u/s)`
        : `${ui.csMovingMsg || 'MOVING SHOT!'} (${speed} u/s)`;
      csFeedbackEl.className = isAccurate
        ? 'rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200'
        : 'rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200';
    }
  }

  function stepCounterStrafe(dt) {
    const wishDir = (csKeys.d ? 1 : 0) - (csKeys.a ? 1 : 0);

    // CS2 ground friction
    const speed = Math.abs(csVel);
    if (speed > 0.1) {
      const control = Math.max(speed, 80);
      const drop = control * CS_FRICTION * dt;
      const nextSpeed = Math.max(0, speed - drop);
      csVel = csVel > 0 ? nextSpeed : -nextSpeed;
    } else {
      csVel = 0;
    }

    // CS2 directional acceleration / counter-strafe braking
    if (wishDir !== 0) {
      const braking = csVel !== 0 && Math.sign(wishDir) !== Math.sign(csVel);
      if (braking) csLastBrakeTime = performance.now();
      const accelSpeed = CS_ACCEL * MAX_AK_SPEED * dt * (braking ? 1.65 : 1.0);
      csVel += wishDir * accelSpeed;
      csVel = Math.max(-MAX_AK_SPEED, Math.min(MAX_AK_SPEED, csVel));
    }

    const absV = Math.abs(csVel);
    if (csPrevSpeedAboveCutoff && absV <= ACCURATE_CUTOFF) {
      csZeroCrossTime = performance.now();
    }
    csPrevSpeedAboveCutoff = absV > ACCURATE_CUTOFF;

    csHistory.push({ speed: absV, shot: null });
    if (csHistory.length > 180) csHistory.shift();

    if (csCtx && csCanvas && activeTab === 'strafe') {
      const w = csCanvas.width;
      const h = csCanvas.height;
      csCtx.clearRect(0, 0, w, h);
      csCtx.fillStyle = '#09090b';
      csCtx.fillRect(0, 0, w, h);

      const cutoffY = h - (ACCURATE_CUTOFF / 240) * h;

      // Green accurate shooting zone (<73 u/s)
      csCtx.fillStyle = 'rgba(16, 185, 129, 0.11)';
      csCtx.fillRect(0, cutoffY, w, h - cutoffY);
      csCtx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      csCtx.setLineDash([5, 4]);
      csCtx.beginPath();
      csCtx.moveTo(0, cutoffY);
      csCtx.lineTo(w, cutoffY);
      csCtx.stroke();
      csCtx.setLineDash([]);

      // Velocity trace curve
      if (csHistory.length > 1) {
        csCtx.lineWidth = 2.2;
        for (let i = 1; i < csHistory.length; i++) {
          const x0 = ((i - 1) / 180) * w;
          const y0 = h - (csHistory[i - 1].speed / 240) * h;
          const x1 = (i / 180) * w;
          const y1 = h - (csHistory[i].speed / 240) * h;
          csCtx.strokeStyle = csHistory[i].speed <= ACCURATE_CUTOFF ? '#10b981' : '#f59e0b';
          csCtx.beginPath();
          csCtx.moveTo(x0, y0);
          csCtx.lineTo(x1, y1);
          csCtx.stroke();

          if (csHistory[i].shot) {
            csCtx.beginPath();
            csCtx.arc(x1, y1, 5.5, 0, Math.PI * 2);
            csCtx.fillStyle = csHistory[i].shot === 'good' ? '#10b981' : '#f43f5e';
            csCtx.fill();
            csCtx.strokeStyle = '#ffffff';
            csCtx.lineWidth = 1.5;
            csCtx.stroke();
            csCtx.lineWidth = 2.2;
          }
        }
      }

      // Live Speed Readout inside canvas
      csCtx.fillStyle = absV <= ACCURATE_CUTOFF ? '#10b981' : '#f59e0b';
      csCtx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      csCtx.fillText(`${Math.round(absV)} u/s`, 14, 28);
      csCtx.fillStyle = 'rgba(161, 161, 170, 0.85)';
      csCtx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      csCtx.fillText('73 u/s ACCURATE CUTOFF', 14, cutoffY - 6);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (activeTab !== 'strafe') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 'a') csKeys.a = true;
    if (k === 'd') csKeys.d = true;
    if (e.code === 'Space') {
      e.preventDefault();
      fireCounterStrafeShot();
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a') csKeys.a = false;
    if (k === 'd') csKeys.d = false;
  });

  csCanvas?.addEventListener('pointerdown', () => {
    if (activeTab === 'strafe') fireCounterStrafeShot();
  });

  // Touch / Mouse helper buttons for Counter-Strafe
  const bindHold = (btn, key) => {
    if (!btn) return;
    btn.addEventListener('pointerdown', () => { csKeys[key] = true; });
    btn.addEventListener('pointerup', () => { csKeys[key] = false; });
    btn.addEventListener('pointerleave', () => { csKeys[key] = false; });
  };
  bindHold(csKeyLeftBtn, 'a');
  bindHold(csKeyRightBtn, 'd');
  csFireBtn?.addEventListener('click', fireCounterStrafeShot);
  csResetBtn?.addEventListener('click', () => {
    csTotalShots = 0;
    csAccurateShots = 0;
    csHistory.length = 0;
    if (csVelEl) csVelEl.textContent = '0 u/s';
    if (csDelayEl) csDelayEl.textContent = '—';
    if (csAccEl) csAccEl.textContent = '—';
    if (csGradeEl) csGradeEl.textContent = '—';
  });

  // =========================================================================
  // TAB 3: 30-SECOND CROSSHAIR MICRO-FLICK WARMUP
  // =========================================================================
  const flCanvas = document.getElementById('aim-fl-canvas');
  const flCtx = flCanvas ? flCanvas.getContext('2d') : null;
  const flStartBtn = document.getElementById('aim-fl-start');
  const flSizeSelect = document.getElementById('aim-fl-size');
  const flTimeEl = document.getElementById('aim-fl-time');
  const flHitsEl = document.getElementById('aim-fl-hits');
  const flAccEl = document.getElementById('aim-fl-acc');
  const flBestEl = document.getElementById('aim-fl-best');

  const userState = loadState();
  const chSpriteCanvas = document.createElement('canvas');
  chSpriteCanvas.width = 128;
  chSpriteCanvas.height = 128;
  const chSpriteCtx = chSpriteCanvas.getContext('2d');
  if (chSpriteCtx) {
    drawCrosshairOnCanvas(chSpriteCtx, 128, 128, userState.crosshair, 0, { x: 0, y: 0 }, 1.35);
  }
  let flRunning = false;
  let flTimeLeft = 30.0;
  let flHits = 0;
  let flClicks = 0;
  let flBest = 0;
  let flTarget = { x: 320, y: 170, r: 18 };
  let flCursor = { x: 320, y: 170, inside: false };

  function spawnFlickTarget() {
    if (!flCanvas) return;
    const r = Number(flSizeSelect?.value || 18);
    const pad = r + 32;
    flTarget = {
      x: pad + Math.random() * (flCanvas.width - pad * 2),
      y: pad + Math.random() * (flCanvas.height - pad * 2),
      r,
    };
  }

  function updateFlickHud() {
    if (flTimeEl) flTimeEl.textContent = `${Math.max(0, flTimeLeft).toFixed(1)}s`;
    if (flHitsEl) flHitsEl.textContent = String(flHits);
    const acc = flClicks > 0 ? Math.round((flHits / flClicks) * 100) : 100;
    if (flAccEl) flAccEl.textContent = `${acc}%`;
    if (flBestEl) flBestEl.textContent = String(flBest);
  }

  function startFlickDrill() {
    audio.ensureCtx();
    flRunning = true;
    flTimeLeft = 30.0;
    flHits = 0;
    flClicks = 0;
    spawnFlickTarget();
    updateFlickHud();
    if (flStartBtn) flStartBtn.textContent = ui.flRestartBtn || 'Run Again';
  }

  flStartBtn?.addEventListener('click', startFlickDrill);

  flCanvas?.addEventListener('pointermove', (e) => {
    const rect = flCanvas.getBoundingClientRect();
    flCursor.x = ((e.clientX - rect.left) / rect.width) * flCanvas.width;
    flCursor.y = ((e.clientY - rect.top) / rect.height) * flCanvas.height;
    flCursor.inside = true;
  });
  flCanvas?.addEventListener('pointerleave', () => { flCursor.inside = false; });

  flCanvas?.addEventListener('pointerdown', (e) => {
    audio.ensureCtx();
    const rect = flCanvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * flCanvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * flCanvas.height;
    if (!flRunning) {
      startFlickDrill();
      return;
    }
    flClicks += 1;
    const d = Math.hypot(mx - flTarget.x, my - flTarget.y);
    if (d <= flTarget.r + 2) {
      flHits += 1;
      if (flHits > flBest) flBest = flHits;
      audio.playHeadshot();
      spawnFlickTarget();
    } else {
      audio.playShot('usps');
    }
    updateFlickHud();
  });

  function renderFlickCanvas(dt) {
    if (!flCtx || !flCanvas || activeTab !== 'flick') return;
    if (flRunning) {
      flTimeLeft -= dt;
      if (flTimeLeft <= 0) {
        flTimeLeft = 0;
        flRunning = false;
      }
      updateFlickHud();
    }

    const w = flCanvas.width;
    const h = flCanvas.height;
    flCtx.clearRect(0, 0, w, h);
    flCtx.fillStyle = '#09090b';
    flCtx.fillRect(0, 0, w, h);

    // Subtle tactical aim-grid
    flCtx.strokeStyle = 'rgba(255,255,255,0.04)';
    flCtx.lineWidth = 1;
    for (let x = 40; x < w; x += 40) {
      flCtx.beginPath();
      flCtx.moveTo(x, 0);
      flCtx.lineTo(x, h);
      flCtx.stroke();
    }
    for (let y = 40; y < h; y += 40) {
      flCtx.beginPath();
      flCtx.moveTo(0, y);
      flCtx.lineTo(w, y);
      flCtx.stroke();
    }

    // Target orb
    flCtx.beginPath();
    flCtx.arc(flTarget.x, flTarget.y, flTarget.r, 0, Math.PI * 2);
    flCtx.fillStyle = '#f59e0b';
    flCtx.fill();
    flCtx.beginPath();
    flCtx.arc(flTarget.x, flTarget.y, flTarget.r * 0.45, 0, Math.PI * 2);
    flCtx.fillStyle = '#fffbeb';
    flCtx.fill();

    // Render user's actual CS2 Studio crosshair sprite at cursor position
    if (flCursor.inside) {
      flCtx.drawImage(chSpriteCanvas, Math.round(flCursor.x - 64), Math.round(flCursor.y - 64));
    }
  }

  // Unified Animation Loop
  let prevTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;
    stepCounterStrafe(dt);
    renderFlickCanvas(dt);
  }
  requestAnimationFrame(loop);
}
