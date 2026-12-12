import { COMMAND_CATEGORIES, COMMAND_PRESET_PACKS, CS2_COMMANDS } from '../utils/cs2CommandsData.js';
import { notify, t } from './clientBridge.js';

const QUEUE_STORAGE_KEY = 'cs2_command_queue_v1';

function readQueue() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

async function copyTextToClipboard(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    notify('success', message);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    notify('success', message);
  }
}

function getCatLabel(catId) {
  const map = {
    all: 'commands.catAll',
    '1v1-wallhack': 'commands.catWallhack',
    '1v1-server': 'commands.catLobby',
    'practice-grenades': 'commands.catNades',
    'bots-aim': 'commands.catBots',
    'chickens-pets': 'commands.catChickens',
    'fps-telemetry': 'commands.catFps',
    'hud-radar': 'commands.catHud',
    'demo-binds': 'commands.catDemo',
  };
  return t(map[catId] || 'commands.catAll');
}

export function mountCommandsStudio() {
  const root = document.getElementById('commands-studio');
  if (!root) return;

  const performanceCheck = root.querySelector('#performance-check');
  if (performanceCheck) {
    const frame = performanceCheck.querySelector('#performance-frame');
    const network = performanceCheck.querySelector('#performance-network');
    const results = performanceCheck.querySelectorAll('[data-performance-result]');
    const copyButton = performanceCheck.querySelector('[data-copy-telemetry]');
    const telemetry = performanceCheck.querySelector('#performance-telemetry');

    function showPerformanceResult() {
      const signals = [frame.value, network.value];
      let result = 'unknown';
      if (!signals.includes('unknown')) {
        if (signals.every((signal) => signal === 'yes')) result = 'both';
        else if (frame.value === 'yes') result = 'frame';
        else if (network.value === 'yes') result = 'network';
        else result = 'neither';
      }
      for (const panel of results) {
        panel.hidden = panel.dataset.performanceResult !== result;
      }
    }

    frame.addEventListener('change', showPerformanceResult);
    network.addEventListener('change', showPerformanceResult);
    showPerformanceResult();
    copyButton.addEventListener('click', () => {
      copyTextToClipboard(telemetry.textContent, copyButton.dataset.copied);
    });
  }

  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const useTr = lang === 'tr';

  const searchInput = document.getElementById('cmd-search-input');
  const categoryBar = document.getElementById('cmd-category-bar');
  const safetyButtons = document.querySelectorAll('[data-safety-filter]');
  const scopeButtons = document.querySelectorAll('[data-scope-filter]');
  const packsGrid = document.getElementById('cmd-packs-grid');
  const cardsGrid = document.getElementById('cmd-cards-grid');
  const countEl = document.getElementById('cmd-results-count');
  const emptyEl = document.getElementById('cmd-empty-state');

  const queueBox = document.getElementById('cmd-queue-box');
  const queueOutput = document.getElementById('cmd-queue-output');
  const queueCountEl = document.getElementById('cmd-queue-count');
  const btnCopyQueue = document.getElementById('cmd-copy-queue');
  const btnDownloadQueue = document.getElementById('cmd-download-queue');
  const btnClearQueue = document.getElementById('cmd-clear-queue');

  const modal = document.getElementById('cmd-guide-modal');
  const openModalBtn = document.getElementById('btn-open-cmd-guide');
  const closeModalBtns = document.querySelectorAll('[data-close-cmd-guide]');

  let activeCategory = 'all';
  let activeSafety = 'all'; // 'all' | 'safe' | 'cheats'
  let activeScope = 'all'; // 'all' | 'local' | 'server'
  let searchQuery = '';

  if (typeof window !== 'undefined' && window.location?.search) {
    try {
      const qParam = new URLSearchParams(window.location.search).get('q');
      if (qParam) {
        searchQuery = qParam;
        if (searchInput) searchInput.value = qParam;
      }
    } catch {
      // ignore invalid query params
    }
  }

  let queue = readQueue();
  const selectedVariantMap = new Map();

  function toggleGuideModal(show) {
    if (!modal) return;
    modal.classList.toggle('hidden', !show);
    modal.classList.toggle('flex', show);
  }

  openModalBtn?.addEventListener('click', () => toggleGuideModal(true));
  closeModalBtns.forEach((btn) => {
    btn.addEventListener('click', () => toggleGuideModal(false));
  });
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) toggleGuideModal(false);
  });
  document.addEventListener?.('keydown', (e) => {
    if (e.key === 'Escape') toggleGuideModal(false);
  });

  function renderQueue() {
    if (!queueOutput || !queueCountEl || !queueBox) return;
    queueCountEl.textContent = String(queue.length);
    if (queue.length === 0) {
      queueOutput.textContent = t('commands.queueEmpty');
      queueOutput.classList.add('text-zinc-500');
      queueOutput.classList.remove('text-amber-300');
      return;
    }
    queueOutput.classList.remove('text-zinc-500');
    queueOutput.classList.add('text-amber-300');
    queueOutput.textContent = queue.join('; ');
  }

  function addToQueue(cmdStr) {
    const parts = String(cmdStr || '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    let changed = false;
    for (const part of parts) {
      if (!queue.includes(part)) {
        queue.push(part);
        changed = true;
      }
    }
    if (!changed && parts.length > 0) {
      notify('info', t('commands.alreadyQueued'));
      return;
    }
    writeQueue(queue);
    renderQueue();
    notify('success', t('commands.addedQueue'));
  }

  function renderCategoryBar() {
    if (!categoryBar) return;
    categoryBar.replaceChildren();
    COMMAND_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = activeCategory === cat.id;
      btn.className = [
        'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border',
        isActive
          ? 'bg-zinc-50 text-zinc-950 border-zinc-50'
          : 'bg-[#111113] text-zinc-300 border-white/[0.08] hover:border-white/20 hover:text-zinc-50',
      ].join(' ');
      btn.textContent = getCatLabel(cat.id);
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        renderCategoryBar();
        renderCards();
      });
      categoryBar.appendChild(btn);
    });
  }

  function renderPacks() {
    if (!packsGrid) return;
    packsGrid.replaceChildren();
    COMMAND_PRESET_PACKS.forEach((pack) => {
      const card = document.createElement('div');
      card.className = 'cs2-panel p-4 flex flex-col justify-between gap-3';

      const header = document.createElement('div');
      header.className = 'flex items-start justify-between gap-2';

      const titleWrap = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.className = 'text-sm font-semibold text-zinc-100';
      h3.textContent = t(`commands.${pack.key}Title`);
      const p = document.createElement('p');
      p.className = 'text-xs text-zinc-400 mt-1 leading-relaxed';
      p.textContent = t(`commands.${pack.key}Desc`);
      titleWrap.appendChild(h3);
      titleWrap.appendChild(p);

      const badge = document.createElement('span');
      badge.className = pack.cheatsRequired
        ? 'shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap'
        : 'shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap';
      badge.textContent = pack.cheatsRequired ? 'sv_cheats 1' : t('commands.mmSafeBadge');

      header.appendChild(titleWrap);
      header.appendChild(badge);

      const codeBox = document.createElement('div');
      codeBox.className =
        'bg-[#09090b] border border-white/[0.08] rounded-lg px-3 py-2 text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-nowrap';
      codeBox.textContent = pack.commands;

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-2';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className =
        'flex-1 px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-200 text-zinc-950 text-xs font-medium cursor-pointer transition-colors';
      copyBtn.textContent = t('commands.copyPack');
      copyBtn.addEventListener('click', () => {
        copyTextToClipboard(pack.commands, t('commands.packCopied'));
      });

      const queueBtn = document.createElement('button');
      queueBtn.type = 'button';
      queueBtn.className =
        'px-3 py-1.5 rounded-lg border border-white/10 bg-[#18181b] hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer transition-colors whitespace-nowrap';
      queueBtn.textContent = `+ ${t('commands.addToQueue')}`;
      queueBtn.addEventListener('click', () => addToQueue(pack.commands));

      actions.appendChild(copyBtn);
      actions.appendChild(queueBtn);

      card.appendChild(header);
      card.appendChild(codeBox);
      card.appendChild(actions);
      packsGrid.appendChild(card);
    });
  }

  function renderCards() {
    if (!cardsGrid) return;
    const q = searchQuery.trim().toLowerCase();

    const filtered = CS2_COMMANDS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (activeSafety === 'safe' && item.cheats) return false;
      if (activeSafety === 'cheats' && !item.cheats) return false;
      if (activeScope !== 'all' && item.scope !== activeScope) return false;
      if (!q) return true;
      const hay = [
        item.cmd,
        item.offCmd || '',
        item.titleEn,
        item.titleTr,
        item.descEn,
        item.descTr,
        item.noteEn || '',
        item.noteTr || '',
        item.keywords,
        item.category,
        (item.variants || []).join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} / ${CS2_COMMANDS.length}`;
    }

    cardsGrid.replaceChildren();
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', filtered.length > 0);
    }

    filtered.forEach((item) => {
      const currentCmd = selectedVariantMap.get(item.id) || item.cmd;
      const card = document.createElement('article');
      card.className = 'cs2-panel p-4 flex flex-col justify-between gap-3';

      const topRow = document.createElement('div');
      topRow.className = 'space-y-1.5';

      const badgeRow = document.createElement('div');
      badgeRow.className = 'flex flex-wrap items-center justify-between gap-1.5';

      const catTag = document.createElement('span');
      catTag.className = 'text-[11px] font-medium text-zinc-500';
      catTag.textContent = getCatLabel(item.category);

      const badgesWrap = document.createElement('div');
      badgesWrap.className = 'flex flex-wrap items-center gap-1';

      const scopeBadge = document.createElement('span');
      const isLocal = item.scope !== 'server';
      scopeBadge.className = isLocal
        ? 'px-1.5 py-0.5 rounded text-[10px] font-medium bg-sky-500/10 text-sky-300 border border-sky-500/25 whitespace-nowrap'
        : 'px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-500/10 text-purple-300 border border-purple-500/25 whitespace-nowrap';
      scopeBadge.textContent = isLocal ? t('commands.scopeLocalBadge') : t('commands.scopeServerBadge');

      const badge = document.createElement('span');
      badge.className = item.cheats
        ? 'px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap'
        : 'px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap';
      badge.textContent = item.cheats ? t('commands.cheatBadgeShort') : t('commands.mmSafeBadge');

      badgesWrap.appendChild(scopeBadge);
      badgesWrap.appendChild(badge);
      badgeRow.appendChild(catTag);
      badgeRow.appendChild(badgesWrap);

      const title = document.createElement('h3');
      title.className = 'text-sm font-semibold text-zinc-100 leading-snug';
      title.textContent = useTr ? item.titleTr : item.titleEn;

      topRow.appendChild(badgeRow);
      topRow.appendChild(title);

      const desc = document.createElement('p');
      desc.className = 'text-xs text-zinc-300 leading-relaxed';
      desc.textContent = useTr ? item.descTr : item.descEn;

      const noteBox = document.createElement('div');
      const noteText = useTr ? (item.noteTr || item.noteEn) : (item.noteEn || '');
      if (noteText) {
        noteBox.className = 'text-[11px] leading-relaxed px-2.5 py-1.5 rounded-lg bg-[#0c0c0f] border border-white/[0.06] text-zinc-400';
        noteBox.textContent = noteText;
      }

      const cmdBar = document.createElement('div');
      cmdBar.className =
        'bg-[#09090b] border border-white/[0.08] rounded-lg px-3 py-2 flex items-center justify-between gap-2';

      const codeEl = document.createElement('code');
      codeEl.className = 'text-xs font-mono text-zinc-100 overflow-x-auto whitespace-nowrap select-all';
      codeEl.textContent = currentCmd;

      cmdBar.appendChild(codeEl);

      card.appendChild(topRow);
      card.appendChild(desc);
      if (noteText) card.appendChild(noteBox);
      card.appendChild(cmdBar);

      if (Array.isArray(item.variants) && item.variants.length > 1) {
        const varWrap = document.createElement('div');
        varWrap.className = 'flex flex-wrap gap-1.5';
        item.variants.forEach((v) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          const selected = v === currentCmd;
          pill.className = [
            'px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors',
            selected
              ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
              : 'bg-[#09090b] border-white/[0.08] text-zinc-400 hover:text-zinc-200 hover:border-white/20',
          ].join(' ');
          pill.textContent = v;
          pill.addEventListener('click', () => {
            selectedVariantMap.set(item.id, v);
            renderCards();
          });
          varWrap.appendChild(pill);
        });
        card.appendChild(varWrap);
      }

      const btnRow = document.createElement('div');
      btnRow.className = 'flex items-center gap-2 pt-0.5';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className =
        'flex-1 px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-200 text-zinc-950 text-xs font-medium cursor-pointer transition-colors';
      copyBtn.textContent = t('commands.copyCommand');
      copyBtn.addEventListener('click', () => {
        copyTextToClipboard(currentCmd, `${t('commands.copied')}: ${currentCmd}`);
      });

      const queueBtn = document.createElement('button');
      queueBtn.type = 'button';
      queueBtn.className =
        'px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#18181b] hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer transition-colors whitespace-nowrap';
      queueBtn.textContent = `+ ${t('commands.queueShort')}`;
      queueBtn.addEventListener('click', () => addToQueue(currentCmd));

      btnRow.appendChild(copyBtn);
      btnRow.appendChild(queueBtn);

      if (item.offCmd && currentCmd !== item.offCmd) {
        const offBtn = document.createElement('button');
        offBtn.type = 'button';
        offBtn.className =
          'px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#09090b] hover:border-rose-500/40 text-xs font-medium text-zinc-400 hover:text-rose-300 cursor-pointer transition-colors whitespace-nowrap';
        offBtn.textContent = t('commands.offReset');
        offBtn.addEventListener('click', () => {
          copyTextToClipboard(item.offCmd, `${t('commands.copied')}: ${item.offCmd}`);
        });
        btnRow.appendChild(offBtn);
      }

      card.appendChild(btnRow);
      cardsGrid.appendChild(card);
    });
  }

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderCards();
  });

  document.querySelectorAll('[data-quick-query]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qVal = btn.getAttribute('data-quick-query') || '';
      searchQuery = qVal;
      if (searchInput) searchInput.value = qVal;
      renderCards();
    });
  });

  safetyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSafety = btn.getAttribute('data-safety-filter') || 'all';
      safetyButtons.forEach((b) => {
        const active = b.getAttribute('data-safety-filter') === activeSafety;
        b.className = [
          'px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap',
          active
            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            : 'bg-[#09090b] text-zinc-400 border-white/[0.08] hover:text-zinc-200',
        ].join(' ');
      });
      renderCards();
    });
  });

  scopeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeScope = btn.getAttribute('data-scope-filter') || 'all';
      scopeButtons.forEach((b) => {
        const active = b.getAttribute('data-scope-filter') === activeScope;
        b.className = [
          'px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap',
          active
            ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
            : 'bg-[#09090b] text-zinc-400 border-white/[0.08] hover:text-zinc-200',
        ].join(' ');
      });
      renderCards();
    });
  });

  btnCopyQueue?.addEventListener('click', () => {
    if (queue.length === 0) return;
    copyTextToClipboard(queue.join('; '), t('commands.queueCopied'));
  });

  btnDownloadQueue?.addEventListener('click', () => {
    if (queue.length === 0) return;
    const content = [
      '// CS2 Studio (CS2 Stüdyo) — Custom 1v1 / Practice Console Pack',
      '// Place inside csgo/cfg/cs2studio_pack.cfg and type: exec cs2studio_pack',
      ...queue,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cs2studio_pack.cfg';
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'cs2studio_pack.cfg');
  });

  btnClearQueue?.addEventListener('click', () => {
    queue = [];
    writeQueue(queue);
    renderQueue();
  });

  renderCategoryBar();
  renderPacks();
  renderCards();
  renderQueue();
}
