import { buildCrosshairMiniSvg } from '../utils/crosshairCanvas.js';
import {
  VERIFIED_PLAYER_SLUGS,
  filterProCrosshairs,
  getProCrosshairById,
  getPlayerCrosshairEras,
  resolveCanonicalPlayerSlug,
} from '../utils/proCrosshairs.js';
import { decodeAnyShareCode, encodeCrosshairCode, encodeOct2026ShareCode } from '../utils/shareCode.js';
import { notify, t } from './clientBridge.js';

const PAGE_SIZE = 20;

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

function teamBadgeHtml(pro) {
  const monogram = (pro.team || 'CS')
    .replace(/Team\s+/i, '')
    .slice(0, 2)
    .toUpperCase();
  const color = pro.teamColor || '#f59e0b';
  return `<span class="inline-flex items-center justify-center w-5 h-5 rounded-md text-[9px] font-mono font-semibold shrink-0 border" style="background:${color}1a;border-color:${color}44;color:${color}">${escapeHtml(monogram)}</span>`;
}

function playerAvatarHtml(pro) {
  const initials = escapeHtml((pro.player || '?').slice(0, 2).toUpperCase());
  const color = pro.teamColor || '#f59e0b';
  if (!pro.avatar) {
    return `<div class="w-9 h-9 rounded-lg flex items-center justify-center font-semibold text-xs border shrink-0" style="background:${color}1a;border-color:${color}44;color:${color}">${initials}</div>`;
  }
  return `<div class="relative w-9 h-9 shrink-0">
    <img src="${escapeHtml(pro.avatar)}" alt="${escapeHtml(pro.player)}" width="36" height="36" loading="lazy"
      onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
      class="w-9 h-9 rounded-lg object-cover border border-white/10 bg-zinc-900" />
    <div style="display:none;background:${color}1a;border-color:${color}44;color:${color}"
      class="w-9 h-9 rounded-lg items-center justify-center font-semibold text-xs border">${initials}</div>
  </div>`;
}

/**
 * Shared esports Pro Crosshair Database controller used cleanly on both /crosshair and /spray-arena.
 */
export function mountProDatabase({ state, onApplyCrosshair }) {
  const dbRootEl = document.getElementById('pro-crosshair-db');
  const profileBase = dbRootEl?.dataset.profileBase || '/articles/';
  const compareBase = dbRootEl?.dataset.compareBase || '/crosshair/compare/';
  const compareLabel = dbRootEl?.dataset.compareLabel || 'Compare';
  const verifiedBadgeLabel = dbRootEl?.dataset.verifiedBadge || 'Sourced';
  const unverifiedBadgeLabel = dbRootEl?.dataset.unverifiedBadge || 'Awaiting source verification';

  const tbodyEl = document.getElementById('pro-db-tbody');
  const searchEl = document.getElementById('pro-db-search');
  const playerSelectEl = document.getElementById('pro-db-player');
  const exactYearSelectEl = document.getElementById('pro-db-exact-year');
  const teamSelectEl = document.getElementById('pro-db-team');
  const colorSelectEl = document.getElementById('pro-db-color');
  const styleSelectEl = document.getElementById('pro-db-style');
  const gameSelectEl = document.getElementById('pro-db-game');
  const verificationSelectEl = document.getElementById('pro-db-verification');
  const multiEraToggleEl = document.getElementById('pro-db-multiera');
  const resetBtnEl = document.getElementById('pro-db-reset');

  const yearBtns = document.querySelectorAll('[data-pro-year]');
  const starBtns = document.querySelectorAll('[data-pro-star]');
  const countEl = document.getElementById('pro-db-count');
  const prevBtnEl = document.getElementById('pro-db-prev');
  const nextBtnEl = document.getElementById('pro-db-next');
  const pageEl = document.getElementById('pro-db-page');

  const shareInputEl = document.getElementById('crosshair-share-code');
  const importBtnEl = document.getElementById('btn-import-crosshair');
  const copyCodeBtnEl = document.getElementById('btn-copy-crosshair');

  let activeYear = 'all';
  let activeExactYear = 'all';
  const urlParams = new URLSearchParams(window.location.search);
  const requestedPreset = urlParams.get('preset');
  const presetRec = requestedPreset ? getProCrosshairById(requestedPreset) : null;
  const requestedPlayer = urlParams.get('player') || presetRec?.slug || null;
  const canonicalRequested = resolveCanonicalPlayerSlug(requestedPlayer);
  let activePlayer = canonicalRequested && getPlayerCrosshairEras(canonicalRequested).length ? canonicalRequested : 'all';
  let activeTeam = 'all';
  let activeColor = 'all';
  let activeStyle = 'all';
  let activeGame = 'all';
  let activeVerification = 'all';
  let multiEraOnly = false;
  let searchQuery = '';
  let page = 1;
  let expandedId = presetRec ? presetRec.id : null;

  function syncFilterControls() {
    yearBtns.forEach((btn) => {
      const isAct = btn.dataset.proYear === activeYear;
      btn.setAttribute('aria-pressed', String(isAct));
      btn.classList.toggle('bg-zinc-800', isAct);
      btn.classList.toggle('border-white/20', isAct);
      btn.classList.toggle('text-zinc-50', isAct);
      btn.classList.toggle('bg-transparent', !isAct);
      btn.classList.toggle('border-transparent', !isAct);
      btn.classList.toggle('text-zinc-400', !isAct);
    });

    starBtns.forEach((btn) => {
      const isAct = (btn.dataset.proStar || '').toLowerCase() === activePlayer.toLowerCase();
      btn.setAttribute('aria-pressed', String(isAct));
      btn.classList.toggle('border-amber-400/60', isAct);
      btn.classList.toggle('bg-amber-500/15', isAct);
      btn.classList.toggle('text-amber-200', isAct);
      btn.classList.toggle('border-white/10', !isAct);
      btn.classList.toggle('bg-[#111113]', !isAct);
      btn.classList.toggle('text-zinc-300', !isAct);
    });

    if (playerSelectEl) playerSelectEl.value = activePlayer;
    if (exactYearSelectEl) exactYearSelectEl.value = activeExactYear;
    if (teamSelectEl) teamSelectEl.value = activeTeam;
    if (colorSelectEl) colorSelectEl.value = activeColor;
    if (styleSelectEl) styleSelectEl.value = activeStyle;
    if (gameSelectEl) gameSelectEl.value = activeGame;
    if (verificationSelectEl) verificationSelectEl.value = activeVerification;
    if (multiEraToggleEl) multiEraToggleEl.checked = multiEraOnly;

    const hasFilters =
      activeYear !== 'all' ||
      activeExactYear !== 'all' ||
      activePlayer !== 'all' ||
      activeTeam !== 'all' ||
      activeColor !== 'all' ||
      activeStyle !== 'all' ||
      activeGame !== 'all' ||
      activeVerification !== 'all' ||
      multiEraOnly ||
      Boolean(searchQuery.trim());

    if (resetBtnEl) {
      resetBtnEl.classList.toggle('border-amber-400/40', hasFilters);
      resetBtnEl.classList.toggle('text-amber-200', hasFilters);
      resetBtnEl.classList.toggle('border-white/10', !hasFilters);
      resetBtnEl.classList.toggle('text-zinc-400', !hasFilters);
    }
  }

  function renderTable() {
    if (!tbodyEl) return;
    syncFilterControls();

    const filtered = filterProCrosshairs({
      search: searchQuery,
      year: activeYear,
      exactYear: activeExactYear,
      team: activeTeam,
      player: activePlayer,
      style: activeStyle,
      color: activeColor,
      gameVersion: activeGame,
      verification: activeVerification,
      multiEraOnly,
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > totalPages) page = totalPages;

    const start = (page - 1) * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    if (countEl) {
      countEl.textContent = total
        ? `${start + 1}–${Math.min(start + PAGE_SIZE, total)} / ${total}`
        : '0 / 0';
    }
    if (pageEl) pageEl.textContent = `${page} / ${totalPages}`;
    if (prevBtnEl) prevBtnEl.disabled = page <= 1;
    if (nextBtnEl) nextBtnEl.disabled = page >= totalPages;

    if (!slice.length) {
      tbodyEl.innerHTML = `<tr><td colspan="5" class="py-8 px-4 text-center text-zinc-500 text-xs">${escapeHtml(t('arena.noResults') || 'No matching pros found.')}</td></tr>`;
      return;
    }

    tbodyEl.innerHTML = slice
      .map((pro) => {
        const isSelected = state.crosshair.activeProId === pro.id || state.crosshair.activeProId === pro.slug;
        const isExpanded = expandedId === pro.id;
        const hasProfile = VERIFIED_PLAYER_SLUGS.has(pro.slug);
        const profileUrl = `${profileBase}${encodeURIComponent(pro.slug + '-cs2-crosshair')}/`;
        const isVerified = pro.verificationStatus === 'verified';
        const dateLabel = pro.observedDate || pro.year;
        const teamText = pro.team || '—';

        const specs = [
          pro.resolution,
          pro.edpi ? `${pro.edpi} eDPI` : null,
          `S${pro.settings.style}·L${pro.settings.length}·G${pro.settings.gap}`,
        ]
          .filter(Boolean)
          .join(' · ');

        const rowHtml = `<tr data-pro-id="${escapeHtml(pro.id)}"
          class="group cursor-pointer transition-colors ${
            isSelected
              ? 'bg-zinc-900/90 hover:bg-zinc-900'
              : 'hover:bg-white/[0.025]'
          }">
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-2.5 min-w-0">
              ${playerAvatarHtml(pro)}
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${hasProfile
                    ? `<a href="${profileUrl}" data-profile-nav="1" class="font-semibold text-sm ${isSelected ? 'text-amber-400' : 'text-zinc-100'} hover:text-amber-300 underline decoration-white/20 hover:decoration-amber-400 truncate">${escapeHtml(pro.player)}</a>`
                    : `<span class="font-semibold text-sm ${isSelected ? 'text-amber-400' : 'text-zinc-100'} group-hover:text-white truncate">${escapeHtml(pro.player)}</span>`}
                  ${Number(pro.eraCount || 1) > 1 ? `<button type="button" data-filter-slug="${escapeHtml(pro.slug)}" title="Show all eras for ${escapeHtml(pro.player)}" class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer">${pro.eraCount} eras</button>` : ''}
                </div>
                <div class="text-[11px] font-mono text-zinc-500 truncate">${escapeHtml(specs)}</div>
              </div>
            </div>
          </td>
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-2">
              ${teamBadgeHtml({ ...pro, team: teamText })}
              <div class="min-w-0">
                <div class="text-xs text-zinc-200 font-medium truncate">${escapeHtml(teamText)}</div>
                <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span class="inline-block text-[10px] font-mono px-1.5 py-0.5 rounded border ${pro.gameVersion === 'CS2' ? 'bg-amber-500/10 border-amber-400/25 text-amber-300' : 'bg-sky-500/10 border-sky-400/25 text-sky-300'}">${escapeHtml(pro.gameVersion || 'CS2')}</span>
                  <span class="inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-white/10 text-zinc-300">${escapeHtml(dateLabel)}</span>
                  <span class="inline-block text-[10px] px-1.5 py-0.5 rounded border ${isVerified ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300' : 'bg-zinc-900 border-white/10 text-zinc-500'}">${escapeHtml(isVerified ? verifiedBadgeLabel : unverifiedBadgeLabel)}</span>
                </div>
              </div>
            </div>
          </td>
          <td class="py-2.5 px-3 text-center">
            <div class="inline-flex items-center justify-center">
              ${buildCrosshairMiniSvg(pro.settings)}
            </div>
          </td>
          <td class="py-2.5 px-3 hidden sm:table-cell">
            <div class="flex items-center gap-1.5">
              <code class="font-mono text-[11px] text-zinc-300 bg-[#09090b] px-2 py-0.5 rounded-md border border-white/[0.08] max-w-[165px] truncate" title="${escapeHtml(pro.shareCode)}">${escapeHtml(pro.shareCode)}</code>
              <button type="button" data-copy-code="${escapeHtml(pro.id)}" title="Copy Share Code"
                class="px-2 py-0.5 rounded-md border border-white/10 bg-[#09090b] hover:bg-zinc-900 text-[11px] text-zinc-300 hover:text-zinc-100 cursor-pointer">
                Copy
              </button>
            </div>
          </td>
          <td class="py-2.5 px-3 text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1.5">
              <a href="${compareBase}?a=${encodeURIComponent(pro.id)}" data-profile-nav="1"
                class="px-2 py-1 rounded-md border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] font-medium text-amber-200 transition-colors">
                ${escapeHtml(compareLabel)}
              </a>
              <button type="button" data-copy-cmds="${escapeHtml(pro.id)}"
                class="px-2 py-1 rounded-md border border-white/10 bg-[#09090b] hover:bg-zinc-900 text-[11px] font-mono text-zinc-300 hover:text-zinc-100 cursor-pointer">
                ${escapeHtml(t('arena.copyCmds') || 'ConVars')}
              </button>
              <button type="button" data-toggle-cmds="${escapeHtml(pro.id)}" title="View Console Commands & Eras"
                class="px-2 py-1 rounded-md border ${isExpanded ? 'border-white/25 text-zinc-100' : 'border-white/10 text-zinc-400'} bg-[#09090b] hover:text-zinc-100 text-[11px] font-mono cursor-pointer">
                { }
              </button>
            </div>
          </td>
        </tr>`;

        if (!isExpanded) return rowHtml;

        const allEras = getPlayerCrosshairEras(pro.slug);
        const eraSwitcherHtml =
          allEras.length > 1
            ? `<div class="flex flex-wrap items-center gap-1.5 mb-2.5 pb-2 border-b border-white/[0.06]">
                <span class="text-[11px] text-zinc-400 font-medium mr-1">Timeline:</span>
                ${allEras
                  .map(
                    (era) => `<button type="button" data-apply-pro-id="${escapeHtml(era.id)}"
                      class="px-2 py-0.5 rounded-md text-[11px] font-mono border cursor-pointer transition-colors ${
                        era.id === pro.id
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                          : 'border-white/10 bg-[#111113] text-zinc-300 hover:text-white'
                      }">${escapeHtml(era.gameVersion || 'CS2')} · ${escapeHtml(era.observedDate || era.year)}${era.team ? ` · ${escapeHtml(era.team)}` : ''}</button>`,
                  )
                  .join('')}
              </div>`
            : '';

        return (
          rowHtml +
          `<tr class="bg-[#09090b]">
            <td colspan="5" class="p-3 border-t border-white/[0.08]">
              ${eraSwitcherHtml}
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span class="text-xs font-medium text-zinc-200">${escapeHtml(pro.player)} (${escapeHtml(dateLabel)}) · Console Commands</span>
                <div class="flex flex-wrap items-center gap-3 text-[11px] font-mono text-zinc-400">
                  <span>Share: <code class="text-zinc-200">${escapeHtml(pro.shareCode)}</code></span>
                  ${pro.sourceUrl ? `<a href="${escapeHtml(pro.sourceUrl)}" target="_blank" rel="noopener noreferrer nofollow" class="text-amber-300 underline">Source ↗</a>` : ''}
                </div>
              </div>
              <pre dir="ltr" class="bg-[#111113] border border-white/[0.08] rounded-lg p-2.5 text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap">${escapeHtml(pro.commands)}</pre>
            </td>
          </tr>`
        );
      })
      .join('');
  }

  function syncShareCodeField() {
    if (shareInputEl) {
      shareInputEl.value = encodeOct2026ShareCode(state.crosshair) || encodeCrosshairCode(state.crosshair);
    }
    renderTable();
  }

  let searchTimer = null;
  searchEl?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = searchEl.value || '';
      page = 1;
      renderTable();
    }, 80);
  });

  playerSelectEl?.addEventListener('change', () => {
    activePlayer = playerSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  exactYearSelectEl?.addEventListener('change', () => {
    activeExactYear = exactYearSelectEl.value || 'all';
    if (activeExactYear !== 'all') activeYear = 'all';
    page = 1;
    renderTable();
  });

  yearBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeYear = btn.dataset.proYear || 'all';
      activeExactYear = 'all';
      page = 1;
      renderTable();
    });
  });

  starBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = (btn.dataset.proStar || '').toLowerCase();
      activePlayer = activePlayer.toLowerCase() === slug ? 'all' : slug;
      page = 1;
      renderTable();
    });
  });

  teamSelectEl?.addEventListener('change', () => {
    activeTeam = teamSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  colorSelectEl?.addEventListener('change', () => {
    activeColor = colorSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  styleSelectEl?.addEventListener('change', () => {
    activeStyle = styleSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  gameSelectEl?.addEventListener('change', () => {
    activeGame = gameSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  verificationSelectEl?.addEventListener('change', () => {
    activeVerification = verificationSelectEl.value || 'all';
    page = 1;
    renderTable();
  });

  multiEraToggleEl?.addEventListener('change', () => {
    multiEraOnly = Boolean(multiEraToggleEl.checked);
    page = 1;
    renderTable();
  });

  resetBtnEl?.addEventListener('click', () => {
    activeYear = 'all';
    activeExactYear = 'all';
    activePlayer = 'all';
    activeTeam = 'all';
    activeColor = 'all';
    activeStyle = 'all';
    activeGame = 'all';
    activeVerification = 'all';
    multiEraOnly = false;
    searchQuery = '';
    if (searchEl) searchEl.value = '';
    page = 1;
    expandedId = null;
    renderTable();
  });

  prevBtnEl?.addEventListener('click', () => {
    if (page > 1) {
      page--;
      renderTable();
    }
  });

  nextBtnEl?.addEventListener('click', () => {
    page++;
    renderTable();
  });

  tbodyEl?.addEventListener('click', async (e) => {
    if (e.target.closest('a[data-profile-nav]') || e.target.closest('a[href]')) {
      return;
    }

    const filterSlugBtn = e.target.closest('[data-filter-slug]');
    if (filterSlugBtn) {
      e.stopPropagation();
      activePlayer = (filterSlugBtn.dataset.filterSlug || 'all').toLowerCase();
      activeYear = 'all';
      activeExactYear = 'all';
      page = 1;
      renderTable();
      return;
    }

    const applyEraBtn = e.target.closest('[data-apply-pro-id]');
    if (applyEraBtn) {
      e.stopPropagation();
      const pro = getProCrosshairById(applyEraBtn.dataset.applyProId);
      if (pro) {
        expandedId = pro.id;
        onApplyCrosshair({ ...pro.settings, activeProId: pro.id });
        if (shareInputEl) shareInputEl.value = encodeOct2026ShareCode(pro.settings) || pro.shareCode;
        notify('success', t('arena.proApplied', { player: `${pro.player} (${pro.observedDate || pro.year})` }));
      }
      return;
    }

    const copyCodeBtn = e.target.closest('[data-copy-code]');
    if (copyCodeBtn) {
      e.stopPropagation();
      const pro = getProCrosshairById(copyCodeBtn.dataset.copyCode);
      if (pro && (await copyTextSafe(pro.shareCode))) {
        notify('success', t('arena.codeCopied'));
      }
      return;
    }

    const copyCmdsBtn = e.target.closest('[data-copy-cmds]');
    if (copyCmdsBtn) {
      e.stopPropagation();
      const pro = getProCrosshairById(copyCmdsBtn.dataset.copyCmds);
      if (pro?.commands && (await copyTextSafe(pro.commands))) {
        notify('success', t('arena.cmdsCopied') || 'Console commands copied!');
      }
      return;
    }

    const toggleCmdsBtn = e.target.closest('[data-toggle-cmds]');
    if (toggleCmdsBtn) {
      e.stopPropagation();
      const id = toggleCmdsBtn.dataset.toggleCmds;
      expandedId = expandedId === id ? null : id;
      renderTable();
      return;
    }

    const row = e.target.closest('tr[data-pro-id]');
    if (!row) return;
    const pro = getProCrosshairById(row.dataset.proId);
    if (!pro) return;
    onApplyCrosshair({ ...pro.settings, activeProId: pro.id });
    if (shareInputEl) shareInputEl.value = encodeOct2026ShareCode(pro.settings) || pro.shareCode;
    notify('success', t('arena.proApplied', { player: `${pro.player} (${pro.observedDate || pro.year})` }));
  });

  importBtnEl?.addEventListener('click', () => {
    const code = shareInputEl?.value?.trim();
    if (!code) return;
    try {
      const parsed = decodeAnyShareCode(code);
      onApplyCrosshair({ ...parsed, activeProId: null });
      notify('success', t('arena.codeImported'));
    } catch {
      notify('error', t('arena.invalidCode'));
    }
  });

  copyCodeBtnEl?.addEventListener('click', async () => {
    const code = shareInputEl?.value?.trim() || encodeCrosshairCode(state.crosshair);
    if (!code) return;
    if (await copyTextSafe(code)) {
      notify('success', t('arena.codeCopied'));
    } else {
      shareInputEl?.select();
    }
  });

  renderTable();
  return { sync: syncShareCodeField };
}
