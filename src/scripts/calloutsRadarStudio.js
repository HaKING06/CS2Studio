import { loadState, saveState } from '../utils/storage.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = '') {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

const RADAR_PRESETS = {
  pro: { scale: 0.4, hudScale: 1.15, icon: 0.7, centered: false, rotate: true },
  clutch: { scale: 0.7, hudScale: 1.25, icon: 0.85, centered: true, rotate: true },
  default: { scale: 0.7, hudScale: 1.0, icon: 0.6, centered: true, rotate: true },
};

function initCalloutsRadar() {
  const root = document.getElementById('cs2-callouts-root');
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  let maps = [];
  let ui = {};
  try {
    maps = JSON.parse(root.dataset.maps || '[]');
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    return;
  }
  if (!maps.length) return;

  const roleMap = {
    site: ui.roleSite || '',
    choke: ui.roleChoke || '',
    anchor: ui.roleAnchor || '',
    rotate: ui.roleRotate || '',
    snipe: ui.roleSnipe || '',
    lurk: ui.roleLurk || '',
  };

  const zoneLabelMap = {
    a: ui.zoneA || 'A Site',
    mid: ui.zoneMid || 'Mid',
    b: ui.zoneB || 'B Site',
    spawn: ui.zoneSpawn || 'Spawns',
  };

  let activeMapId = maps[0].id;
  let activeMode = 'explore'; // 'explore' | 'quiz'
  let activeZone = 'all';
  let selectedPinId = maps[0].callouts[0]?.id || null;

  // Quiz state
  let quizTarget = null;
  let quizScore = 0;
  let quizStreak = 0;
  let quizBest = 0;
  let quizFeedbackPin = null; // { correctId, wrongId }

  const svg = document.getElementById('callouts-svg');
  const mapTitleEl = document.getElementById('callouts-active-map-title');
  const mapCodeEl = document.getElementById('callouts-active-map-code');
  const inspectorCard = document.getElementById('callouts-inspector');
  const quizCard = document.getElementById('callouts-quiz-panel');
  const inspName = document.getElementById('insp-name');
  const inspZone = document.getElementById('insp-zone');
  const inspSide = document.getElementById('insp-side');
  const inspRole = document.getElementById('insp-role');
  const quizPromptEl = document.getElementById('quiz-target-name');
  const quizStatusEl = document.getElementById('quiz-status-msg');
  const quizScoreEl = document.getElementById('quiz-score');
  const quizStreakEl = document.getElementById('quiz-streak');
  const quizBestEl = document.getElementById('quiz-best');
  const quickListEl = document.getElementById('callouts-quick-list');

  function getActiveMap() {
    return maps.find((m) => m.id === activeMapId) || maps[0];
  }

  function pickNextQuizTarget(excludeId = null) {
    const m = getActiveMap();
    const pool = m.callouts.filter((c) => c.id !== excludeId);
    quizTarget = pool[Math.floor(Math.random() * pool.length)] || m.callouts[0];
    quizFeedbackPin = null;
    if (quizPromptEl && quizTarget) quizPromptEl.textContent = quizTarget.name;
    if (quizStatusEl) quizStatusEl.textContent = '';
  }

  function updateInspector(callout) {
    if (!callout) return;
    selectedPinId = callout.id;
    if (inspName) inspName.textContent = callout.name;
    if (inspZone) inspZone.textContent = zoneLabelMap[callout.zone] || callout.zone.toUpperCase();
    if (inspSide) inspSide.textContent = callout.side;
    if (inspRole) inspRole.textContent = roleMap[callout.roleKey] || '';
  }

  function renderQuickList() {
    if (!quickListEl) return;
    const m = getActiveMap();
    quickListEl.innerHTML = '';
    const filtered = activeZone === 'all' ? m.callouts : m.callouts.filter((c) => c.zone === activeZone);
    for (const c of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = activeMode === 'explore' && c.id === selectedPinId;
      btn.className = `text-start rounded-lg border px-2.5 py-2 text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
        isSelected
          ? 'border-amber-500/60 bg-amber-500/15 text-amber-200 font-semibold'
          : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600 hover:text-white'
      }`;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'truncate';
      nameSpan.textContent = c.name;
      const badge = document.createElement('span');
      badge.className = 'shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400';
      badge.textContent = c.zone.toUpperCase();
      btn.append(nameSpan, badge);
      btn.addEventListener('click', () => {
        if (activeMode === 'quiz') setMode('explore');
        updateInspector(c);
        renderMapSvg();
        renderQuickList();
      });
      quickListEl.appendChild(btn);
    }
  }

  function renderMapSvg() {
    if (!svg) return;
    const m = getActiveMap();
    if (mapTitleEl) mapTitleEl.textContent = m.name;
    if (mapCodeEl) mapCodeEl.textContent = m.code;

    svg.innerHTML = '';

    // Subtle tactical grid
    const gridG = el('g', { stroke: 'rgba(255,255,255,0.04)', 'stroke-width': 1 });
    for (let gx = 100; gx < 1000; gx += 100) {
      gridG.appendChild(el('line', { x1: gx, y1: 0, x2: gx, y2: 700 }));
    }
    for (let gy = 100; gy < 700; gy += 100) {
      gridG.appendChild(el('line', { x1: 0, y1: gy, x2: 1000, y2: gy }));
    }
    svg.appendChild(gridG);

    // Corridors / lanes
    const laneG = el('g', {
      fill: 'none',
      stroke: 'rgba(255,255,255,0.14)',
      'stroke-width': 26,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    for (const d of m.lanes || []) {
      laneG.appendChild(el('path', { d }));
    }
    svg.appendChild(laneG);

    // Inner lane line
    const innerLaneG = el('g', {
      fill: 'none',
      stroke: 'rgba(255,255,255,0.07)',
      'stroke-width': 2,
      'stroke-dasharray': '8 8',
    });
    for (const d of m.lanes || []) {
      innerLaneG.appendChild(el('path', { d }));
    }
    svg.appendChild(innerLaneG);

    // Architectural zone blocks
    for (const b of m.blocks || []) {
      const isSite = b.label === 'A' || b.label === 'B' || b.label.startsWith('A ') || b.label.startsWith('B ');
      const g = el('g');
      g.appendChild(
        el('rect', {
          x: b.x,
          y: b.y,
          width: b.w,
          height: b.h,
          rx: 14,
          fill: isSite ? 'rgba(245,158,11,0.09)' : 'rgba(255,255,255,0.045)',
          stroke: isSite ? 'rgba(245,158,11,0.4)' : 'rgba(255,255,255,0.16)',
          'stroke-width': isSite ? 2 : 1.5,
        })
      );
      g.appendChild(
        el(
          'text',
          {
            x: b.x + b.w / 2,
            y: b.y + b.h / 2 + 6,
            'text-anchor': 'middle',
            fill: isSite ? 'rgba(251,191,36,0.34)' : 'rgba(255,255,255,0.16)',
            'font-size': isSite ? 34 : 22,
            'font-weight': 800,
            'font-family': 'ui-monospace, monospace',
          },
          b.label
        )
      );
      svg.appendChild(g);
    }

    // Callout pins
    const filtered = activeMode === 'quiz' || activeZone === 'all'
      ? m.callouts
      : m.callouts.filter((c) => c.zone === activeZone);

    for (const c of filtered) {
      const isSelected = activeMode === 'explore' && c.id === selectedPinId;
      const isQuizCorrect = activeMode === 'quiz' && quizFeedbackPin?.correctId === c.id;
      const isQuizWrong = activeMode === 'quiz' && quizFeedbackPin?.wrongId === c.id;

      let fill = '#18181b';
      let stroke = m.accent || '#f59e0b';
      if (isSelected) {
        fill = '#f59e0b';
        stroke = '#fef3c7';
      } else if (isQuizCorrect) {
        fill = '#10b981';
        stroke = '#d1fae5';
      } else if (isQuizWrong) {
        fill = '#f43f5e';
        stroke = '#ffe4e6';
      }

      const pinG = el('g', {
        class: 'cursor-pointer',
        tabindex: '0',
        role: 'button',
        'aria-label': activeMode === 'quiz' ? 'Map marker' : c.name,
        'data-callout-pin': c.id,
      });

      if (isSelected || isQuizCorrect) {
        pinG.appendChild(
          el('circle', {
            cx: c.x,
            cy: c.y,
            r: 22,
            fill: isQuizCorrect ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.22)',
          })
        );
      }

      pinG.appendChild(
        el('circle', {
          cx: c.x,
          cy: c.y,
          r: isSelected || isQuizCorrect ? 11 : 9,
          fill,
          stroke,
          'stroke-width': 2.5,
        })
      );

      // Show readable pill labels in Explore mode (and after revealing in Quiz)
      if (activeMode === 'explore' || isQuizCorrect) {
        const shortText = c.name.split(' (')[0];
        const pillW = Math.max(54, shortText.length * 7.2 + 16);
        const pillY = c.y - 32;
        pinG.appendChild(
          el('rect', {
            x: c.x - pillW / 2,
            y: pillY,
            width: pillW,
            height: 20,
            rx: 6,
            fill: isSelected ? '#f59e0b' : 'rgba(9,9,11,0.9)',
            stroke: isSelected ? '#fef3c7' : 'rgba(255,255,255,0.18)',
            'stroke-width': 1,
          })
        );
        pinG.appendChild(
          el(
            'text',
            {
              x: c.x,
              y: pillY + 13.5,
              'text-anchor': 'middle',
              fill: isSelected ? '#09090b' : '#f4f4f5',
              'font-size': 11,
              'font-weight': isSelected ? 700 : 600,
              'font-family': 'system-ui, -apple-system, sans-serif',
            },
            shortText
          )
        );
      }

      const handlePick = () => {
        if (activeMode === 'explore') {
          updateInspector(c);
          renderMapSvg();
          renderQuickList();
        } else if (quizTarget) {
          if (c.id === quizTarget.id) {
            quizScore += 1;
            quizStreak += 1;
            if (quizStreak > quizBest) quizBest = quizStreak;
            quizFeedbackPin = { correctId: c.id, wrongId: null };
            if (quizScoreEl) quizScoreEl.textContent = String(quizScore);
            if (quizStreakEl) quizStreakEl.textContent = String(quizStreak);
            if (quizBestEl) quizBestEl.textContent = String(quizBest);
            if (quizStatusEl) {
              quizStatusEl.className = 'text-xs font-semibold text-emerald-300';
              quizStatusEl.textContent = ui.quizCorrect || 'Correct!';
            }
            renderMapSvg();
            const prevId = quizTarget.id;
            setTimeout(() => {
              if (activeMode === 'quiz') {
                pickNextQuizTarget(prevId);
                renderMapSvg();
              }
            }, 900);
          } else {
            quizStreak = 0;
            quizFeedbackPin = { correctId: quizTarget.id, wrongId: c.id };
            if (quizStreakEl) quizStreakEl.textContent = '0';
            if (quizStatusEl) {
              quizStatusEl.className = 'text-xs font-semibold text-rose-300';
              quizStatusEl.textContent = ui.quizWrong || 'Wrong — highlighted correct pin.';
            }
            renderMapSvg();
          }
        }
      };

      pinG.addEventListener('click', handlePick);
      pinG.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePick();
        }
      });

      svg.appendChild(pinG);
    }
  }

  function setMode(mode) {
    activeMode = mode;
    root.querySelectorAll('[data-atlas-mode]').forEach((btn) => {
      const on = btn.getAttribute('data-atlas-mode') === mode;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('bg-amber-500', on);
      btn.classList.toggle('text-black', on);
      btn.classList.toggle('border-amber-400', on);
      btn.classList.toggle('bg-[#09090b]', !on);
      btn.classList.toggle('text-zinc-300', !on);
      btn.classList.toggle('border-zinc-800', !on);
    });
    inspectorCard?.classList.toggle('hidden', mode !== 'explore');
    quizCard?.classList.toggle('hidden', mode !== 'quiz');
    if (mode === 'quiz') {
      pickNextQuizTarget();
    }
    renderMapSvg();
    renderQuickList();
  }

  root.querySelectorAll('[data-map-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-map-btn');
      if (!id) return;
      activeMapId = id;
      const m = getActiveMap();
      selectedPinId = m.callouts[0]?.id || null;
      root.querySelectorAll('[data-map-btn]').forEach((b) => {
        const on = b.getAttribute('data-map-btn') === id;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.classList.toggle('bg-amber-500', on);
        b.classList.toggle('text-black', on);
        b.classList.toggle('border-amber-400', on);
        b.classList.toggle('bg-[#09090b]', !on);
        b.classList.toggle('text-zinc-300', !on);
        b.classList.toggle('border-zinc-800', !on);
      });
      if (m.callouts[0]) updateInspector(m.callouts[0]);
      if (activeMode === 'quiz') pickNextQuizTarget();
      renderMapSvg();
      renderQuickList();
    });
  });

  root.querySelectorAll('[data-atlas-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-atlas-mode');
      if (mode) setMode(mode);
    });
  });

  root.querySelectorAll('[data-zone-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const z = btn.getAttribute('data-zone-btn') || 'all';
      activeZone = z;
      root.querySelectorAll('[data-zone-btn]').forEach((b) => {
        const on = b.getAttribute('data-zone-btn') === z;
        b.classList.toggle('bg-white/15', on);
        b.classList.toggle('text-white', on);
        b.classList.toggle('border-white/25', on);
        b.classList.toggle('bg-[#09090b]', !on);
        b.classList.toggle('text-zinc-400', !on);
        b.classList.toggle('border-zinc-800', !on);
      });
      renderMapSvg();
      renderQuickList();
    });
  });

  document.getElementById('quiz-next-btn')?.addEventListener('click', () => {
    pickNextQuizTarget(quizTarget?.id);
    renderMapSvg();
  });

  document.getElementById('quiz-restart-btn')?.addEventListener('click', () => {
    quizScore = 0;
    quizStreak = 0;
    if (quizScoreEl) quizScoreEl.textContent = '0';
    if (quizStreakEl) quizStreakEl.textContent = '0';
    pickNextQuizTarget();
    renderMapSvg();
  });

  // --- 2. Live CS2 Radar Customizer ---
  const scaleIn = document.getElementById('radar-scale');
  const hudScaleIn = document.getElementById('radar-hud-scale');
  const iconIn = document.getElementById('radar-icon');
  const centeredIn = document.getElementById('radar-centered');
  const rotateIn = document.getElementById('radar-rotate');
  const scaleVal = document.getElementById('radar-scale-val');
  const hudScaleVal = document.getElementById('radar-hud-scale-val');
  const iconVal = document.getElementById('radar-icon-val');
  const radarCfgPre = document.getElementById('radar-cfg-out');
  const radarFrame = document.getElementById('radar-preview-frame');
  const radarTransformG = document.getElementById('radar-preview-map');
  const radarDotSelf = document.getElementById('radar-dot-self');
  const radarDotMate = document.getElementById('radar-dot-mate');
  const radarDotEnemy = document.getElementById('radar-dot-enemy');

  function getRadarState() {
    return {
      scale: Number(scaleIn?.value || 0.4),
      hudScale: Number(hudScaleIn?.value || 1.15),
      icon: Number(iconIn?.value || 0.7),
      centered: Boolean(centeredIn?.checked),
      rotate: Boolean(rotateIn?.checked),
    };
  }

  function buildRadarCfg(r) {
    return [
      '// CS2Studio Live Tactical Radar Config (v0.16.0)',
      `cl_radar_always_centered "${r.centered ? 1 : 0}"`,
      `cl_radar_scale "${r.scale.toFixed(2)}"`,
      `cl_hud_radar_scale "${r.hudScale.toFixed(2)}"`,
      `cl_radar_icon_scale_min "${r.icon.toFixed(2)}"`,
      `cl_radar_rotate "${r.rotate ? 1 : 0}"`,
      `cl_radar_square_with_scoreboard "1"`,
    ].join('\n');
  }

  function renderRadar() {
    const r = getRadarState();
    if (scaleVal) scaleVal.textContent = r.scale.toFixed(2);
    if (hudScaleVal) hudScaleVal.textContent = r.hudScale.toFixed(2);
    if (iconVal) iconVal.textContent = r.icon.toFixed(2);
    if (radarCfgPre) radarCfgPre.textContent = buildRadarCfg(r);

    // Visual preview calculations
    const zoomFactor = 0.65 + (r.scale - 0.25) * 1.45;
    const shiftX = r.centered ? -22 : 0;
    const shiftY = r.centered ? 18 : 0;
    const rotDeg = r.rotate ? -18 : 0;
    if (radarTransformG) {
      radarTransformG.setAttribute(
        'transform',
        `translate(130 130) rotate(${rotDeg}) scale(${zoomFactor.toFixed(3)}) translate(${-130 + shiftX} ${-130 + shiftY})`
      );
    }
    const dotRadius = (4.5 + r.icon * 5.2).toFixed(1);
    [radarDotSelf, radarDotMate, radarDotEnemy].forEach((d) => {
      if (d) d.setAttribute('r', dotRadius);
    });
    if (radarFrame) {
      const px = Math.round(170 + (r.hudScale - 0.8) * 130);
      radarFrame.style.width = `${Math.min(256, Math.max(170, px))}px`;
      radarFrame.style.height = `${Math.min(256, Math.max(170, px))}px`;
    }
  }

  [scaleIn, hudScaleIn, iconIn, centeredIn, rotateIn].forEach((ctrl) => {
    ctrl?.addEventListener('input', renderRadar);
    ctrl?.addEventListener('change', renderRadar);
  });

  const radarPresetBtns = root.querySelectorAll('[data-radar-preset]');
  radarPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-radar-preset');
      const p = RADAR_PRESETS[key];
      if (!p) return;
      if (scaleIn) scaleIn.value = String(p.scale);
      if (hudScaleIn) hudScaleIn.value = String(p.hudScale);
      if (iconIn) iconIn.value = String(p.icon);
      if (centeredIn) centeredIn.checked = p.centered;
      if (rotateIn) rotateIn.checked = p.rotate;
      radarPresetBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('border-amber-500/45', on);
        b.classList.toggle('bg-amber-500/15', on);
        b.classList.toggle('text-amber-200', on);
        b.classList.toggle('border-zinc-700', !on);
        b.classList.toggle('bg-[#09090b]', !on);
        b.classList.toggle('text-zinc-300', !on);
      });
      renderRadar();
    });
  });

  const radarCopyBtn = document.getElementById('radar-copy-btn');
  radarCopyBtn?.addEventListener('click', async () => {
    const txt = buildRadarCfg(getRadarState());
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // ignore
    }
    const orig = radarCopyBtn.textContent;
    radarCopyBtn.textContent = ui.btnCopied || 'Copied!';
    setTimeout(() => {
      radarCopyBtn.textContent = ui.btnCopy || orig;
    }, 1500);
  });

  document.getElementById('radar-dl-btn')?.addEventListener('click', () => {
    const blob = new Blob([buildRadarCfg(getRadarState()) + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'radar.cfg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  const radarSaveBtn = document.getElementById('radar-save-autoexec-btn');
  radarSaveBtn?.addEventListener('click', () => {
    const r = getRadarState();
    const appState = loadState();
    appState.customRadar = r;
    saveState(appState);
    const orig = radarSaveBtn.textContent;
    radarSaveBtn.textContent = ui.btnSavedAutoexec || 'Saved!';
    setTimeout(() => {
      radarSaveBtn.textContent = ui.btnSaveAutoexec || orig;
    }, 1600);
  });

  // Initial mount
  if (maps[0].callouts[0]) updateInspector(maps[0].callouts[0]);
  renderMapSvg();
  renderQuickList();
  renderRadar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCalloutsRadar);
} else {
  initCalloutsRadar();
}
document.addEventListener('astro:page-load', initCalloutsRadar);
