import { drawCrosshairOnCanvas } from '../utils/crosshairCanvas.js';
import { CS2_MAP_BACKDROPS } from '../utils/mapBackdrops.js';
import {
  PRO_PLAYERS,
  VERIFIED_PLAYER_SLUGS,
  getProCrosshairById,
  getPlayerCrosshairEras,
} from '../utils/proCrosshairs.js';
import { notify } from './clientBridge.js';

const CANVAS_W = 480;
const CANVAS_H = 320;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function copyTextSafe(text) {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function fmtNum(v) {
  const n = Number(v ?? 0);
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

function formatRgb(s = {}) {
  return `RGB(${Math.round(Number(s.red ?? 0))}, ${Math.round(Number(s.green ?? 255))}, ${Math.round(Number(s.blue ?? 0))})`;
}

function rgbCss(s = {}) {
  return `rgb(${Math.round(Number(s.red ?? 0))}, ${Math.round(Number(s.green ?? 255))}, ${Math.round(Number(s.blue ?? 0))})`;
}

function drawReticleScaled(canvas, settings, scaleFactor) {
  if (!canvas) return;
  if (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H) {
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (!settings) return;

  const zoom = Number(scaleFactor) || 1.5;
  drawCrosshairOnCanvas(ctx, CANVAS_W, CANVAS_H, settings, 0, { x: 0, y: 0 }, zoom * 1.5);
}

export function initCrosshairCompareStudio() {
  const root = document.getElementById('crosshair-compare-root');
  if (!root || root.dataset.mounted === '1') return;
  root.dataset.mounted = '1';

  const uiEl = document.getElementById('cmp-ui-json');
  let ui = {};
  try {
    ui = JSON.parse(uiEl?.textContent || '{}');
  } catch {
    ui = {};
  }

  const editorBase = root.dataset.editorBase || '/crosshair/';
  const profileBase = root.dataset.profileBase || '/articles/';

  const backdropMap = new Map(CS2_MAP_BACKDROPS.map((b) => [b.id, b]));

  const el = {
    invalidBanner: document.getElementById('cmp-invalid-banner'),
    invalidText: document.getElementById('cmp-invalid-text'),
    backdropSelect: document.getElementById('cmp-backdrop'),
    scaleSelect: document.getElementById('cmp-scale'),
    swapBtn: document.getElementById('cmp-swap'),
    clearBtn: document.getElementById('cmp-clear'),
    copyLinkBtn: document.getElementById('cmp-copy-link'),
    statusLive: document.getElementById('cmp-status-live'),
    searchA: document.getElementById('cmp-search-a'),
    playerA: document.getElementById('cmp-player-a'),
    eraA: document.getElementById('cmp-era-a'),
    searchB: document.getElementById('cmp-search-b'),
    playerB: document.getElementById('cmp-player-b'),
    eraB: document.getElementById('cmp-era-b'),
    stageA: document.getElementById('cmp-stage-a'),
    stageB: document.getElementById('cmp-stage-b'),
    bgImgA: document.getElementById('cmp-bg-a'),
    bgImgB: document.getElementById('cmp-bg-b'),
    canvasA: document.getElementById('cmp-canvas-a'),
    canvasB: document.getElementById('cmp-canvas-b'),
    captionA: document.getElementById('cmp-caption-a'),
    captionB: document.getElementById('cmp-caption-b'),
    emptyOverlayA: document.getElementById('cmp-empty-overlay-a'),
    emptyOverlayB: document.getElementById('cmp-empty-overlay-b'),
    metaA: document.getElementById('cmp-meta-a'),
    metaB: document.getElementById('cmp-meta-b'),
    identicalBanner: document.getElementById('cmp-identical-banner'),
    emptyHint: document.getElementById('cmp-empty-hint'),
    diffSection: document.getElementById('cmp-diff-section'),
    diffBadge: document.getElementById('cmp-diff-badge'),
    diffHeadA: document.getElementById('cmp-diff-head-a'),
    diffHeadB: document.getElementById('cmp-diff-head-b'),
    diffBody: document.getElementById('cmp-diff-tbody'),
  };

  let stateA = null;
  let stateB = null;
  let activeBackdrop = el.backdropSelect?.value || CS2_MAP_BACKDROPS[0].id;
  let activeScale = Number(el.scaleSelect?.value || 1.5);
  let invalidIds = [];

  function announce(msg, type = 'success') {
    if (el.statusLive) el.statusLive.textContent = msg;
    notify(type, msg);
  }

  function populatePlayerSelect(selectEl, query, selectedSlug) {
    if (!selectEl) return;
    const q = (query || '').trim().toLowerCase();
    const matches = q
      ? PRO_PLAYERS.filter(
          (p) =>
            p.player.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q) ||
            (p.team || '').toLowerCase().includes(q) ||
            (p.realName || '').toLowerCase().includes(q),
        )
      : PRO_PLAYERS;

    const list = [...matches];
    if (selectedSlug && !list.some((p) => p.slug === selectedSlug)) {
      const current = PRO_PLAYERS.find((p) => p.slug === selectedSlug);
      if (current) list.unshift(current);
    }

    const opts = [
      `<option value="">${escapeHtml(ui.selectPlayerOption || 'Choose a player...')}</option>`,
      ...list.map((p) => {
        const eraTag = p.eraCount > 1 ? ` (${p.eraCount})` : '';
        const teamTag = p.team ? ` · ${p.team}` : '';
        return `<option value="${escapeHtml(p.slug)}"${p.slug === selectedSlug ? ' selected' : ''}>${escapeHtml(p.player + eraTag + teamTag)}</option>`;
      }),
    ];
    selectEl.innerHTML = opts.join('');
    if (selectedSlug) selectEl.value = selectedSlug;
  }

  function populateEraSelect(selectEl, slug, selectedId) {
    if (!selectEl) return;
    if (!slug) {
      selectEl.innerHTML = `<option value="">${escapeHtml(ui.selectEraOption || 'Choose an era...')}</option>`;
      selectEl.disabled = true;
      return;
    }
    const eras = getPlayerCrosshairEras(slug);
    selectEl.disabled = eras.length === 0;
    const opts = [
      `<option value="">${escapeHtml(ui.selectEraOption || 'Choose an era...')}</option>`,
      ...eras.map((rec) => {
        const dateStr = rec.observedDate || rec.year;
        const statusStr = rec.verificationStatus === 'verified' ? ui.sourcedShort : ui.awaitingSourceShort;
        const parts = [rec.gameVersion || 'CS2', dateStr, rec.team || null, statusStr].filter(Boolean);
        return `<option value="${escapeHtml(rec.id)}"${rec.id === selectedId ? ' selected' : ''}>${escapeHtml(parts.join(' · '))}</option>`;
      }),
    ];
    selectEl.innerHTML = opts.join('');
    if (selectedId) selectEl.value = selectedId;
  }

  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      if (stateA?.id) url.searchParams.set('a', stateA.id);
      else url.searchParams.delete('a');
      if (stateB?.id) url.searchParams.set('b', stateB.id);
      else url.searchParams.delete('b');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // Ignore history restriction
    }
  }

  function applyBackdrop(stageEl, imgEl) {
    if (!stageEl || !imgEl) return;
    if (activeBackdrop === 'dark-wall') {
      imgEl.classList.add('hidden');
      stageEl.style.backgroundColor = '#141417';
      stageEl.style.backgroundImage =
        'radial-gradient(circle at center, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.45) 100%)';
    } else if (activeBackdrop === 'bright-wall') {
      imgEl.classList.add('hidden');
      stageEl.style.backgroundColor = '#d6c6a8';
      stageEl.style.backgroundImage =
        'radial-gradient(circle at center, rgba(255,255,255,0.22) 0%, rgba(164,142,106,0.35) 100%)';
    } else {
      const map = backdropMap.get(activeBackdrop) || CS2_MAP_BACKDROPS[0];
      stageEl.style.backgroundColor = '#09090b';
      stageEl.style.backgroundImage = 'none';
      if (imgEl.getAttribute('src') !== map.src) imgEl.setAttribute('src', map.src);
      imgEl.setAttribute('alt', map.label);
      imgEl.classList.remove('hidden');
    }
  }

  function renderSideMeta(container, rec, sideKey, otherRec) {
    if (!container) return;
    const sideTitle = sideKey === 'a' ? ui.sideALabel || 'Side A' : ui.sideBLabel || 'Side B';

    if (!rec) {
      let samePlayerHint = '';
      if (otherRec) {
        const otherEras = getPlayerCrosshairEras(otherRec.slug).filter((e) => e.id !== otherRec.id);
        if (otherEras.length > 0) {
          const alt = otherEras[0];
          const altDate = alt.observedDate || alt.year;
          samePlayerHint = `<button type="button" data-fill-side="${sideKey}" data-fill-id="${escapeHtml(alt.id)}"
            class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-medium cursor-pointer transition-colors">
            ${escapeHtml(ui.compareErasBtn || 'Compare eras')}: ${escapeHtml(otherRec.player)} (<bdi dir="ltr">${escapeHtml(altDate)}</bdi>)
          </button>`;
        }
      }
      container.innerHTML = `<div class="rounded-xl border border-dashed border-white/10 bg-[#09090b] p-4 text-xs text-zinc-400 space-y-1">
        <div class="font-semibold text-zinc-300">${escapeHtml(sideTitle)}</div>
        <p>${escapeHtml(ui.selectPlayerOption || 'Choose a player...')}</p>
        ${samePlayerHint}
      </div>`;
      return;
    }

    const isVerified = rec.verificationStatus === 'verified';
    const dateStr = rec.observedDate || rec.year;
    const hasProfile = VERIFIED_PLAYER_SLUGS.has(rec.slug);
    const profileHref = `${profileBase}${encodeURIComponent(rec.slug + '-cs2-crosshair')}/`;
    const editorHref = `${editorBase}?player=${encodeURIComponent(rec.slug)}&preset=${encodeURIComponent(rec.id)}#crosshair-section`;
    const primaryHref = rec.primarySourceUrl || rec.sourceUrl || rec.liquipediaUrl || null;
    const sourceBadgeCls = isVerified
      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
      : 'bg-zinc-900 border-white/15 text-zinc-300';
    const gameCls =
      rec.gameVersion === 'CS2'
        ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
        : 'bg-sky-500/15 border-sky-400/35 text-sky-200';

    container.innerHTML = `<div class="rounded-xl border border-white/10 bg-[#09090b] p-3.5 sm:p-4 space-y-3 min-w-0">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[11px] font-mono uppercase tracking-wider text-zinc-500">${escapeHtml(sideTitle)}</div>
          <div class="flex items-center gap-2 flex-wrap mt-0.5">
            ${
              hasProfile
                ? `<a href="${profileHref}" class="text-base font-bold text-zinc-50 hover:text-amber-300 underline decoration-white/20 hover:decoration-amber-400">${escapeHtml(rec.player)}</a>`
                : `<span class="text-base font-bold text-zinc-50">${escapeHtml(rec.player)}</span>`
            }
            <span class="px-1.5 py-0.5 rounded text-[10px] font-mono border ${gameCls}">${escapeHtml(rec.gameVersion || 'CS2')}</span>
          </div>
        </div>
        <span class="px-2 py-0.5 rounded-md text-[11px] font-medium border ${sourceBadgeCls}">
          ${isVerified ? '✓ ' : ''}${escapeHtml(isVerified ? ui.sourcedShort : ui.awaitingSourceShort)}
        </span>
      </div>

      <dl class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-[#111113] border border-white/[0.06] rounded-lg px-2.5 py-1.5 min-w-0">
          <dt class="text-[10px] text-zinc-500 truncate">${escapeHtml(ui.eraLabel || 'Era / Date')}</dt>
          <dd class="font-mono text-zinc-100 mt-0.5 truncate"><bdi dir="ltr">${escapeHtml(dateStr)}</bdi></dd>
        </div>
        <div class="bg-[#111113] border border-white/[0.06] rounded-lg px-2.5 py-1.5 min-w-0">
          <dt class="text-[10px] text-zinc-500 truncate">${escapeHtml(ui.eraTeamLabel || ui.teamLabel || 'Team')}</dt>
          <dd class="text-zinc-200 mt-0.5 truncate">${escapeHtml(rec.team || '—')}</dd>
        </div>
      </dl>

      ${
        isVerified && primaryHref
          ? `<div class="text-[11px] text-zinc-400 flex flex-wrap items-center gap-2">
              <a href="${escapeHtml(primaryHref)}" target="_blank" rel="noopener noreferrer nofollow"
                class="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium break-all">
                ${escapeHtml(rec.refTitle || rec.sourceName || ui.primaryRef || 'Primary reference')} ↗
              </a>
            </div>`
          : `<p class="text-[11px] text-zinc-500">${escapeHtml(ui.noPrimarySourceNote || '')}</p>`
      }

      <div class="space-y-2 pt-1 border-t border-white/[0.06]">
        <code dir="ltr" class="block w-full bg-[#111113] border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-amber-200 overflow-x-auto whitespace-nowrap">${escapeHtml(rec.shareCode)}</code>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-cmp-copy="${sideKey}"
            class="px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-200 text-zinc-950 font-semibold text-xs cursor-pointer transition-colors"
          >
            ${escapeHtml(ui.copyCode || 'Copy code')}
          </button>
          <a
            href="${editorHref}"
            data-cmp-editor="${sideKey}"
            data-preset-id="${escapeHtml(rec.id)}"
            class="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-semibold text-xs transition-colors"
          >
            ${escapeHtml(ui.openPresetEditor || 'Open in editor')} →
          </a>
        </div>
      </div>
    </div>`;
  }

  function renderDiffTable() {
    if (!el.diffSection || !el.diffBody) return;
    if (!stateA || !stateB) {
      el.diffSection.classList.add('hidden');
      el.identicalBanner?.classList.add('hidden');
      el.emptyHint?.classList.toggle('hidden', Boolean(stateA && stateB));
      return;
    }

    el.emptyHint?.classList.add('hidden');
    el.diffSection.classList.remove('hidden');

    const aDate = stateA.observedDate || stateA.year;
    const bDate = stateB.observedDate || stateB.year;
    if (el.diffHeadA) {
      el.diffHeadA.innerHTML = `${escapeHtml(stateA.player)} <span class="text-zinc-500 font-mono text-[10px]">(<bdi dir="ltr">${escapeHtml(aDate)}</bdi>)</span>`;
    }
    if (el.diffHeadB) {
      el.diffHeadB.innerHTML = `${escapeHtml(stateB.player)} <span class="text-zinc-500 font-mono text-[10px]">(<bdi dir="ltr">${escapeHtml(bDate)}</bdi>)</span>`;
    }

    const sA = stateA.settings || {};
    const sB = stateB.settings || {};
    const onText = ui.onLabel || 'On';
    const offText = ui.offLabel || 'Off';

    const reticleRows = [
      {
        label: ui.style || 'Style',
        rawA: Number(sA.style ?? 4),
        rawB: Number(sB.style ?? 4),
        valA: String(Number(sA.style ?? 4)),
        valB: String(Number(sB.style ?? 4)),
      },
      {
        label: ui.length || 'Length',
        rawA: fmtNum(sA.length),
        rawB: fmtNum(sB.length),
        valA: fmtNum(sA.length),
        valB: fmtNum(sB.length),
      },
      {
        label: ui.thickness || 'Thickness',
        rawA: fmtNum(sA.thickness),
        rawB: fmtNum(sB.thickness),
        valA: fmtNum(sA.thickness),
        valB: fmtNum(sB.thickness),
      },
      {
        label: ui.gap || 'Gap',
        rawA: fmtNum(sA.gap),
        rawB: fmtNum(sB.gap),
        valA: fmtNum(sA.gap),
        valB: fmtNum(sB.gap),
      },
      {
        label: ui.color || 'Color',
        rawA: formatRgb(sA),
        rawB: formatRgb(sB),
        valA: `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0" style="background:${rgbCss(sA)}"></span><bdi dir="ltr">${escapeHtml(formatRgb(sA))}</bdi></span>`,
        valB: `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0" style="background:${rgbCss(sB)}"></span><bdi dir="ltr">${escapeHtml(formatRgb(sB))}</bdi></span>`,
        isHtml: true,
      },
      {
        label: ui.alphaLabel || 'Alpha',
        rawA: Math.round(Number(sA.alpha ?? 255)),
        rawB: Math.round(Number(sB.alpha ?? 255)),
        valA: String(Math.round(Number(sA.alpha ?? 255))),
        valB: String(Math.round(Number(sB.alpha ?? 255))),
      },
      {
        label: ui.outline || 'Outline',
        rawA: Number(sA.outlineMode ?? 0) > 0,
        rawB: Number(sB.outlineMode ?? 0) > 0,
        valA: Number(sA.outlineMode ?? 0) > 0 ? onText : offText,
        valB: Number(sB.outlineMode ?? 0) > 0 ? onText : offText,
      },
      {
        label: ui.outlineThicknessLabel || 'Outline thickness',
        rawA: fmtNum(sA.outlineThickness ?? 0),
        rawB: fmtNum(sB.outlineThickness ?? 0),
        valA: fmtNum(sA.outlineThickness ?? 0),
        valB: fmtNum(sB.outlineThickness ?? 0),
      },
      {
        label: ui.centerDot || 'Center dot',
        rawA: Boolean(sA.centerDotEnabled),
        rawB: Boolean(sB.centerDotEnabled),
        valA: sA.centerDotEnabled ? onText : offText,
        valB: sB.centerDotEnabled ? onText : offText,
      },
      {
        label: ui.tStyle || 'T-Style',
        rawA: Boolean(sA.tStyleEnabled),
        rawB: Boolean(sB.tStyleEnabled),
        valA: sA.tStyleEnabled ? onText : offText,
        valB: sB.tStyleEnabled ? onText : offText,
      },
      {
        label: ui.followRecoil || 'Follow recoil',
        rawA: Boolean(sA.followRecoil),
        rawB: Boolean(sB.followRecoil),
        valA: sA.followRecoil ? onText : offText,
        valB: sB.followRecoil ? onText : offText,
      },
      {
        label: ui.sniperWidthLabel || 'Sniper width',
        rawA: fmtNum(sA.sniperWidth ?? 1),
        rawB: fmtNum(sB.sniperWidth ?? 1),
        valA: fmtNum(sA.sniperWidth ?? 1),
        valB: fmtNum(sB.sniperWidth ?? 1),
      },
    ];

    const contextRows = [
      {
        label: ui.gameLabel || 'Game',
        rawA: stateA.gameVersion || 'CS2',
        rawB: stateB.gameVersion || 'CS2',
        valA: stateA.gameVersion || 'CS2',
        valB: stateB.gameVersion || 'CS2',
      },
      {
        label: ui.eraLabel || 'Era / Date',
        rawA: aDate,
        rawB: bDate,
        valA: `<bdi dir="ltr">${escapeHtml(aDate)}</bdi>`,
        valB: `<bdi dir="ltr">${escapeHtml(bDate)}</bdi>`,
        isHtml: true,
      },
      {
        label: ui.eraTeamLabel || ui.teamLabel || 'Team',
        rawA: stateA.team || '—',
        rawB: stateB.team || '—',
        valA: stateA.team || '—',
        valB: stateB.team || '—',
      },
      {
        label: ui.sourceLabel || 'Source',
        rawA: stateA.verificationStatus,
        rawB: stateB.verificationStatus,
        valA: stateA.verificationStatus === 'verified' ? `✓ ${ui.sourcedShort}` : ui.awaitingSourceShort,
        valB: stateB.verificationStatus === 'verified' ? `✓ ${ui.sourcedShort}` : ui.awaitingSourceShort,
      },
    ];

    const reticleDiffCount = reticleRows.filter((r) => String(r.rawA) !== String(r.rawB)).length;

    if (el.identicalBanner) {
      el.identicalBanner.classList.toggle('hidden', reticleDiffCount > 0);
    }
    if (el.diffBadge) {
      el.diffBadge.textContent = (ui.diffCountBadge || '{count} differences').replace('{count}', String(reticleDiffCount));
      el.diffBadge.className =
        reticleDiffCount > 0
          ? 'px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 border border-amber-400/35 text-amber-200'
          : 'px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/35 text-emerald-200';
    }

    const renderRow = (r, isContext = false) => {
      const differs = String(r.rawA) !== String(r.rawB);
      const rowCls = differs
        ? isContext
          ? 'bg-white/[0.025]'
          : 'bg-amber-500/[0.07]'
        : 'bg-transparent';
      const statusPill = differs
        ? `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold border bg-amber-500/15 border-amber-400/35 text-amber-200">${escapeHtml(ui.differentLabel || 'Different')}</span>`
        : `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium border border-white/10 bg-zinc-900 text-zinc-500">${escapeHtml(ui.sameLabel || 'Same')}</span>`;
      const valAOut = r.isHtml ? r.valA : escapeHtml(r.valA);
      const valBOut = r.isHtml ? r.valB : escapeHtml(r.valB);
      return `<tr class="${rowCls}" data-diff-row="${differs ? 'different' : 'same'}">
        <th scope="row" class="py-2 px-2.5 sm:px-3 text-start font-medium text-zinc-300 align-top">
          <div class="text-xs leading-snug">${escapeHtml(r.label)}</div>
          ${statusPill}
        </th>
        <td class="py-2 px-2.5 sm:px-3 font-mono text-xs ${differs ? 'text-amber-100 font-semibold' : 'text-zinc-300'} align-top break-words">${valAOut}</td>
        <td class="py-2 px-2.5 sm:px-3 font-mono text-xs ${differs ? 'text-amber-100 font-semibold' : 'text-zinc-300'} align-top break-words">${valBOut}</td>
      </tr>`;
    };

    el.diffBody.innerHTML = [
      ...reticleRows.map((r) => renderRow(r, false)),
      ...contextRows.map((r) => renderRow(r, true)),
    ].join('');
  }

  function renderAll() {
    if (el.invalidBanner && el.invalidText) {
      if (invalidIds.length > 0) {
        el.invalidText.textContent = invalidIds
          .map((id) => (ui.invalidPresetWarning || 'Preset ID "{id}" was not found.').replace('{id}', id))
          .join(' ');
        el.invalidBanner.classList.remove('hidden');
      } else {
        el.invalidBanner.classList.add('hidden');
      }
    }

    applyBackdrop(el.stageA, el.bgImgA);
    applyBackdrop(el.stageB, el.bgImgB);

    drawReticleScaled(el.canvasA, stateA?.settings || null, activeScale);
    drawReticleScaled(el.canvasB, stateB?.settings || null, activeScale);

    el.emptyOverlayA?.classList.toggle('hidden', Boolean(stateA));
    el.emptyOverlayB?.classList.toggle('hidden', Boolean(stateB));

    if (el.captionA) {
      el.captionA.innerHTML = stateA
        ? `<span class="font-semibold text-zinc-100">${escapeHtml(stateA.player)}</span> <span class="text-zinc-400">· <bdi dir="ltr">${escapeHtml(stateA.observedDate || stateA.year)}</bdi></span>`
        : escapeHtml(ui.sideALabel || 'Side A');
    }
    if (el.captionB) {
      el.captionB.innerHTML = stateB
        ? `<span class="font-semibold text-zinc-100">${escapeHtml(stateB.player)}</span> <span class="text-zinc-400">· <bdi dir="ltr">${escapeHtml(stateB.observedDate || stateB.year)}</bdi></span>`
        : escapeHtml(ui.sideBLabel || 'Side B');
    }

    renderSideMeta(el.metaA, stateA, 'a', stateB);
    renderSideMeta(el.metaB, stateB, 'b', stateA);
    renderDiffTable();
    syncUrl();
  }

  function setSide(side, rec, clearInvalid = true) {
    if (clearInvalid) invalidIds = [];
    if (side === 'a') {
      stateA = rec || null;
      populatePlayerSelect(el.playerA, el.searchA?.value || '', stateA?.slug || '');
      populateEraSelect(el.eraA, stateA?.slug || '', stateA?.id || '');
    } else {
      stateB = rec || null;
      populatePlayerSelect(el.playerB, el.searchB?.value || '', stateB?.slug || '');
      populateEraSelect(el.eraB, stateB?.slug || '', stateB?.id || '');
    }
    renderAll();
  }

  // Initial URL query load (?a=...&b=...)
  const params = new URLSearchParams(window.location.search);
  const paramA = (params.get('a') || '').trim();
  const paramB = (params.get('b') || '').trim();
  if (paramA) {
    const recA = getProCrosshairById(paramA);
    if (recA) stateA = recA;
    else invalidIds.push(paramA);
  }
  if (paramB) {
    const recB = getProCrosshairById(paramB);
    if (recB) stateB = recB;
    else invalidIds.push(paramB);
  }

  populatePlayerSelect(el.playerA, '', stateA?.slug || '');
  populateEraSelect(el.eraA, stateA?.slug || '', stateA?.id || '');
  populatePlayerSelect(el.playerB, '', stateB?.slug || '');
  populateEraSelect(el.eraB, stateB?.slug || '', stateB?.id || '');
  renderAll();

  // Bind Side A & Side B search/selects
  el.searchA?.addEventListener('input', () => {
    populatePlayerSelect(el.playerA, el.searchA.value, el.playerA?.value || stateA?.slug || '');
  });
  el.searchB?.addEventListener('input', () => {
    populatePlayerSelect(el.playerB, el.searchB.value, el.playerB?.value || stateB?.slug || '');
  });

  el.playerA?.addEventListener('change', () => {
    const slug = el.playerA.value;
    if (!slug) {
      setSide('a', null);
      return;
    }
    const eras = getPlayerCrosshairEras(slug);
    setSide('a', eras[0] || null);
  });
  el.playerB?.addEventListener('change', () => {
    const slug = el.playerB.value;
    if (!slug) {
      setSide('b', null);
      return;
    }
    const eras = getPlayerCrosshairEras(slug);
    // If same player as Side A and has a second era, default to the second era for immediate era comparison!
    const preferred = stateA && stateA.slug === slug && eras.length > 1 ? eras.find((e) => e.id !== stateA.id) || eras[0] : eras[0];
    setSide('b', preferred || null);
  });

  el.eraA?.addEventListener('change', () => {
    const id = el.eraA.value;
    setSide('a', id ? getProCrosshairById(id) : null);
  });
  el.eraB?.addEventListener('change', () => {
    const id = el.eraB.value;
    setSide('b', id ? getProCrosshairById(id) : null);
  });

  // Shared preview controls
  el.backdropSelect?.addEventListener('change', () => {
    activeBackdrop = el.backdropSelect.value || CS2_MAP_BACKDROPS[0].id;
    renderAll();
  });
  el.scaleSelect?.addEventListener('change', () => {
    activeScale = Number(el.scaleSelect.value || 1.5);
    renderAll();
  });

  // Swap, Clear, Copy link
  el.swapBtn?.addEventListener('click', () => {
    const prevA = stateA;
    stateA = stateB;
    stateB = prevA;
    invalidIds = [];
    populatePlayerSelect(el.playerA, el.searchA?.value || '', stateA?.slug || '');
    populateEraSelect(el.eraA, stateA?.slug || '', stateA?.id || '');
    populatePlayerSelect(el.playerB, el.searchB?.value || '', stateB?.slug || '');
    populateEraSelect(el.eraB, stateB?.slug || '', stateB?.id || '');
    renderAll();
  });

  el.clearBtn?.addEventListener('click', () => {
    stateA = null;
    stateB = null;
    invalidIds = [];
    if (el.searchA) el.searchA.value = '';
    if (el.searchB) el.searchB.value = '';
    populatePlayerSelect(el.playerA, '', '');
    populateEraSelect(el.eraA, '', '');
    populatePlayerSelect(el.playerB, '', '');
    populateEraSelect(el.eraB, '', '');
    renderAll();
  });

  el.copyLinkBtn?.addEventListener('click', async () => {
    syncUrl();
    const ok = await copyTextSafe(window.location.href);
    if (ok) {
      announce(ui.shareLinkCopied || 'Comparison link copied');
    }
  });

  // Quick compare examples & delegated side buttons
  root.addEventListener('click', async (e) => {
    const quickBtn = e.target.closest('[data-quick-a]');
    if (quickBtn) {
      const recA = getProCrosshairById(quickBtn.dataset.quickA);
      const recB = getProCrosshairById(quickBtn.dataset.quickB);
      invalidIds = [];
      stateA = recA || null;
      stateB = recB || null;
      if (el.searchA) el.searchA.value = '';
      if (el.searchB) el.searchB.value = '';
      populatePlayerSelect(el.playerA, '', stateA?.slug || '');
      populateEraSelect(el.eraA, stateA?.slug || '', stateA?.id || '');
      populatePlayerSelect(el.playerB, '', stateB?.slug || '');
      populateEraSelect(el.eraB, stateB?.slug || '', stateB?.id || '');
      renderAll();
      return;
    }

    const fillBtn = e.target.closest('[data-fill-side]');
    if (fillBtn) {
      const side = fillBtn.dataset.fillSide;
      const rec = getProCrosshairById(fillBtn.dataset.fillId);
      if (rec) setSide(side, rec);
      return;
    }

    const copySideBtn = e.target.closest('[data-cmp-copy]');
    if (copySideBtn) {
      const side = copySideBtn.dataset.cmpCopy;
      const rec = side === 'a' ? stateA : stateB;
      if (rec?.shareCode && (await copyTextSafe(rec.shareCode))) {
        announce(`${rec.player}: ${ui.copied || 'Copied!'}`);
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCrosshairCompareStudio);
} else {
  initCrosshairCompareStudio();
}
