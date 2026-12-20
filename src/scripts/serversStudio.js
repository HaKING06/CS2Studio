/**
 * Client-side controller for the CS2 Community Servers & Empty-Map Free-Roam Hub.
 * 100% local, zero external API calls, zero localStorage mutations.
 */

function fmt(tpl, vars = {}) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}

async function copyText(text, btn, copiedLabel, defaultLabel) {
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btn) {
      const prev = btn.dataset.origLabel || btn.textContent || defaultLabel;
      btn.dataset.origLabel = prev;
      btn.textContent = copiedLabel;
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.textContent = prev;
      }, 1500);
    }
  } catch {
    // Clipboard blocked
  }
}

export function mountServersHub() {
  const root = document.getElementById('cs2-servers-hub');
  if (!root) return;

  let maps = [];
  let ui = { btnCopy: 'Copy', btnCopied: 'Copied!', resultsCount: '{shown} / {total}', roamOnlineUnavailable: '' };
  try {
    maps = JSON.parse(root.dataset.maps || '[]');
    ui = { ...ui, ...JSON.parse(root.dataset.ui || '{}') };
  } catch {
    // Ignore parse errors
  }

  // =========================================================================
  // 1. INTERACTIVE EMPTY MAP FREE-ROAM & SKIN-INSPECT BUILDER
  // =========================================================================
  let selectedMapId = maps[0]?.id || 'de_mirage';
  const mapBtns = Array.from(root.querySelectorAll('.roam-map-btn'));
  const presetBtns = Array.from(root.querySelectorAll('.roam-preset-btn'));

  const chkKick = document.getElementById('roam-opt-kick');
  const chkNoclip = document.getElementById('roam-opt-noclip');
  const chkAmmo = document.getElementById('roam-opt-ammo');
  const chkNadeCam = document.getElementById('roam-opt-nadecam');
  const chkHud = document.getElementById('roam-opt-hud');

  const previewImg = document.getElementById('roam-preview-img');
  const previewName = document.getElementById('roam-preview-name');
  const previewNote = document.getElementById('roam-preview-note');
  const previewPool = document.getElementById('roam-preview-pool');

  const cmdStep1El = document.getElementById('roam-cmd-step1');
  const cmdStep2El = document.getElementById('roam-cmd-step2');
  const cmdOnlineEl = document.getElementById('roam-cmd-online');
  const btnCopyOnline = document.getElementById('roam-copy-online');
  const onlineNoteEl = document.getElementById('roam-online-note');
  const origInspectHint = onlineNoteEl ? onlineNoteEl.textContent : '';

  const buildStep2Command = () => {
    const parts = ['sv_cheats 1'];
    if (chkKick?.checked) parts.push('bot_kick');
    parts.push(
      'mp_roundtime_defuse 60',
      'mp_roundtime 60',
      'mp_freezetime 0',
      'mp_warmup_end',
      'mp_buy_anywhere 1',
      'mp_maxmoney 60000',
      'mp_startmoney 60000',
    );
    if (chkAmmo?.checked) {
      parts.push('sv_infinite_ammo 1', 'ammo_grenade_limit_total 5');
    }
    if (chkNadeCam?.checked) {
      parts.push(
        'sv_grenade_trajectory_prac_pipreview 1',
        'sv_grenade_trajectory_prac_trailtime 8',
        'sv_showimpacts 1',
        'bind "n" "sv_rethrow_last_grenade"',
      );
    }
    if (chkHud?.checked) {
      parts.push('cl_drawhud 0');
    }
    parts.push('mp_restartgame 1');
    if (chkNoclip?.checked) {
      parts.push('bind "v" "noclip"');
    }
    return parts.join('; ');
  };

  const renderRoamBuilder = () => {
    const m = maps.find((item) => item.id === selectedMapId) || maps[0];
    if (!m) return;

    mapBtns.forEach((b) => {
      const act = b.getAttribute('data-roam-map') === m.id;
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
      b.classList.toggle('border-amber-400/70', act);
      b.classList.toggle('bg-amber-500/15', act);
      b.classList.toggle('text-white', act);
      b.classList.toggle('border-white/[0.08]', !act);
      b.classList.toggle('bg-[#09090b]', !act);
      b.classList.toggle('text-zinc-300', !act);
    });

    if (previewImg) {
      previewImg.src = m.image;
      previewImg.alt = m.name;
    }
    if (previewName) previewName.textContent = m.name;
    if (previewNote) previewNote.textContent = m.note || '';
    if (previewPool) previewPool.textContent = m.pool || '';

    if (cmdStep1El) cmdStep1El.textContent = `map ${m.id}`;
    if (cmdStep2El) cmdStep2El.textContent = buildStep2Command();

    if (cmdOnlineEl && btnCopyOnline && onlineNoteEl) {
      if (m.inspectHost) {
        cmdOnlineEl.textContent = `connect ${m.inspectHost}`;
        cmdOnlineEl.classList.remove('hidden');
        btnCopyOnline.classList.remove('hidden');
        onlineNoteEl.textContent = origInspectHint;
      } else {
        cmdOnlineEl.textContent = '';
        cmdOnlineEl.classList.add('hidden');
        btnCopyOnline.classList.add('hidden');
        onlineNoteEl.textContent = ui.roamOnlineUnavailable;
      }
    }
  };

  mapBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMapId = btn.getAttribute('data-roam-map') || selectedMapId;
      renderRoamBuilder();
    });
  });

  const applyPreset = (presetId) => {
    presetBtns.forEach((b) => {
      const act = b.getAttribute('data-roam-preset') === presetId;
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
      b.classList.toggle('border-amber-500/60', act);
      b.classList.toggle('bg-amber-500/15', act);
      b.classList.toggle('text-amber-200', act);
      b.classList.toggle('border-zinc-800', !act);
      b.classList.toggle('bg-zinc-900/80', !act);
      b.classList.toggle('text-zinc-300', !act);
    });

    if (presetId === 'roam') {
      if (chkKick) chkKick.checked = true;
      if (chkNoclip) chkNoclip.checked = true;
      if (chkAmmo) chkAmmo.checked = false;
      if (chkNadeCam) chkNadeCam.checked = false;
      if (chkHud) chkHud.checked = false;
    } else if (presetId === 'utility') {
      if (chkKick) chkKick.checked = true;
      if (chkNoclip) chkNoclip.checked = true;
      if (chkAmmo) chkAmmo.checked = true;
      if (chkNadeCam) chkNadeCam.checked = true;
      if (chkHud) chkHud.checked = false;
    } else if (presetId === 'cinematic') {
      if (chkKick) chkKick.checked = true;
      if (chkNoclip) chkNoclip.checked = true;
      if (chkAmmo) chkAmmo.checked = false;
      if (chkNadeCam) chkNadeCam.checked = false;
      if (chkHud) chkHud.checked = true;
    }
    renderRoamBuilder();
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-roam-preset')));
  });

  [chkKick, chkNoclip, chkAmmo, chkNadeCam, chkHud].forEach((el) => {
    el?.addEventListener('change', renderRoamBuilder);
  });

  // Builder copy buttons
  root.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl && targetEl.textContent) {
        copyText(targetEl.textContent.trim(), btn, ui.btnCopied, ui.btnCopy);
      }
    });
  });

  // Download freeroam.cfg
  const btnDownloadCfg = document.getElementById('roam-download-cfg');
  btnDownloadCfg?.addEventListener('click', () => {
    const lines = [
      '// CS2 Studio — Empty Map Free-Roam & Practice Config',
      '// Place in: Steam\\steamapps\\common\\Counter-Strike Global Offensive\\game\\csgo\\cfg\\freeroam.cfg',
      `// Usage: First run "map ${selectedMapId}" in console, then run "exec freeroam"`,
      '',
      ...buildStep2Command().split('; '),
      'echo "[CS2 Studio] Empty-map free-roam config loaded! Press V for noclip."',
      '',
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `freeroam_${selectedMapId}.cfg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Server card copy buttons
  root.querySelectorAll('.srv-copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const txt = btn.getAttribute('data-copy-text') || '';
      copyText(txt, btn, ui.btnCopied, ui.btnCopy);
    });
  });

  // =========================================================================
  // 2. DIRECTORY CATEGORY, REGION & SEARCH FILTERS + SHAREABLE URL PARAMS
  // =========================================================================
  const catBtns = Array.from(root.querySelectorAll('.srv-cat-btn'));
  const cards = Array.from(root.querySelectorAll('.srv-card'));
  const searchInput = document.getElementById('srv-search-input');
  const regionSelect = document.getElementById('srv-region-select');
  const countEl = document.getElementById('srv-results-count');
  const clearBtn = document.getElementById('srv-clear-btn');
  const emptyState = document.getElementById('srv-empty-state');
  const emptyResetBtn = document.getElementById('srv-empty-reset');

  let activeCat = 'all';
  let activeRegion = 'all';
  let activeQuery = '';

  const validCats = new Set(catBtns.map((b) => b.getAttribute('data-srv-cat')));

  const syncUrlParams = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (activeCat !== 'all') params.set('cat', activeCat);
      else params.delete('cat');
      if (activeRegion !== 'all') params.set('region', activeRegion);
      else params.delete('region');
      if (activeQuery.trim()) params.set('q', activeQuery.trim());
      else params.delete('q');
      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Ignore history API restrictions
    }
  };

  const applyFilters = (pushUrl = true) => {
    const q = activeQuery.trim().toLowerCase();
    let shown = 0;

    for (const card of cards) {
      const cCat = card.getAttribute('data-cat') || '';
      const cReg = card.getAttribute('data-region') || '';
      const cRegionsAttr = card.getAttribute('data-regions') || cReg;
      const cRegions = cRegionsAttr.split(',').filter(Boolean);
      const cSearch = card.getAttribute('data-search') || '';

      const okCat = activeCat === 'all' || cCat === activeCat;
      const okReg =
        activeRegion === 'all' ||
        cReg === activeRegion ||
        cRegions.includes(activeRegion);
      const okQ = !q || cSearch.includes(q);

      const visible = okCat && okReg && okQ;
      card.classList.toggle('hidden', !visible);
      if (visible) shown++;
    }

    catBtns.forEach((btn) => {
      const isAct = btn.getAttribute('data-srv-cat') === activeCat;
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      btn.classList.toggle('border-amber-500/60', isAct);
      btn.classList.toggle('bg-amber-500/15', isAct);
      btn.classList.toggle('text-amber-200', isAct);
      btn.classList.toggle('border-zinc-800', !isAct);
      btn.classList.toggle('bg-zinc-900/70', !isAct);
      btn.classList.toggle('text-zinc-300', !isAct);
    });

    if (countEl) {
      countEl.textContent = fmt(ui.resultsCount, { shown, total: cards.length });
    }

    const hasActiveFilter = activeCat !== 'all' || activeRegion !== 'all' || q.length > 0;
    clearBtn?.classList.toggle('hidden', !hasActiveFilter);

    if (emptyState) {
      emptyState.classList.toggle('hidden', shown > 0);
      emptyState.classList.toggle('flex', shown === 0);
    }

    if (pushUrl) syncUrlParams();
  };

  // Restore from URL on load
  try {
    const params = new URLSearchParams(window.location.search);
    const pCat = params.get('cat');
    const pReg = params.get('region');
    const pQ = params.get('q');
    if (pCat && validCats.has(pCat)) activeCat = pCat;
    if (pReg && regionSelect) {
      const validReg = Array.from(regionSelect.options).some((o) => o.value === pReg);
      if (validReg) {
        activeRegion = pReg;
        regionSelect.value = pReg;
      }
    }
    if (pQ && searchInput) {
      activeQuery = pQ;
      searchInput.value = pQ;
    }
  } catch {
    // Ignore
  }

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-srv-cat') || 'all';
      applyFilters(true);
    });
  });

  regionSelect?.addEventListener('change', () => {
    activeRegion = regionSelect.value || 'all';
    applyFilters(true);
  });

  searchInput?.addEventListener('input', () => {
    activeQuery = searchInput.value || '';
    applyFilters(true);
  });

  const resetFilters = () => {
    activeCat = 'all';
    activeRegion = 'all';
    activeQuery = '';
    if (regionSelect) regionSelect.value = 'all';
    if (searchInput) searchInput.value = '';
    applyFilters(true);
  };

  clearBtn?.addEventListener('click', resetFilters);
  emptyResetBtn?.addEventListener('click', resetFilters);

  renderRoamBuilder();
  applyFilters(false);
}
