import { loadState, saveState } from '../utils/storage.js';

const KEY_CODE_MAP = {
  Space: 'space',
  Tab: 'tab',
  CapsLock: 'capslock',
  ShiftLeft: 'shift',
  ShiftRight: 'rshift',
  ControlLeft: 'ctrl',
  ControlRight: 'rctrl',
  AltLeft: 'alt',
  AltRight: 'ralt',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Enter: 'enter',
  Backspace: 'backspace',
  Insert: 'ins',
  Delete: 'del',
  Home: 'home',
  End: 'end',
  PageUp: 'pgup',
  PageDown: 'pgdn',
  ArrowUp: 'uparrow',
  ArrowDown: 'downarrow',
  ArrowLeft: 'leftarrow',
  ArrowRight: 'rightarrow',
};

function eventToCs2Key(e) {
  if (KEY_CODE_MAP[e.code]) return KEY_CODE_MAP[e.code];
  if (/^Key([A-Z])$/.test(e.code)) return e.code.slice(3).toLowerCase();
  if (/^Digit([0-9])$/.test(e.code)) return e.code.slice(5);
  if (/^F([1-9]|1[0-2])$/.test(e.code)) return e.code.toLowerCase();
  if (/^Numpad([0-9])$/.test(e.code)) return `kp_${e.code.slice(6)}`;
  return null;
}

const DEFAULT_BINDS = [
  { id: 'smoke', enabled: true, key: 'c', cmd: (k) => `bind "${k}" "toggle cl_crosshairsize 1000 2"` },
  { id: 'radar', enabled: true, key: 'capslock', cmd: (k) => `bind "${k}" "toggle cl_radar_scale 0.35 0.70"` },
  { id: 'clutch', enabled: true, key: 'n', cmd: (k) => `bind "${k}" "toggle voice_modenable 0 1"` },
  { id: 'scroll', enabled: true, key: 'mwheeldown', cmd: (k) => k === 'mwheeldown' ? `bind "mwheeldown" "+jump"\nbind "mwheelup" "+jump"` : `bind "${k}" "+jump"` },
  { id: 'c4', enabled: true, key: 'x', cmd: (k) => `bind "${k}" "slot3; slot5; drop"` },
  { id: 'hands', enabled: true, key: 'h', cmd: (k) => `bind "${k}" "switchhands"` },
  { id: 'awp', enabled: false, key: 'q', cmd: (k) => `alias "+qswitch" "slot3"\nalias "-qswitch" "lastinv"\nbind "${k}" "+qswitch"` },
  { id: 'vol', enabled: false, key: 'j', cmd: (k) => `bind "${k}" "toggle volume 0.35 0.75"` },
  {
    id: 'practice',
    enabled: false,
    key: 'alt',
    cmd: (k) => `bind "${k}" "noclip"\nbind "p" "sv_rethrow_last_grenade"\nbind "o" "ent_fire smokegrenade_projectile kill"`,
  },
];

const VIDEO_TIERS = {
  esports: {
    contrast: 'Enabled',
    vsync: 'Disabled',
    msaa: '4x MSAA',
    shadow: 'High',
    dynShadow: 'All',
    model: 'Low',
    filter: 'Bilinear',
    shader: 'Low',
    particle: 'Low',
    ao: 'Disabled',
    hdr: 'Performance',
    reflex: 'Enabled + Boost',
  },
  balanced: {
    contrast: 'Enabled',
    vsync: 'Disabled',
    msaa: '4x MSAA',
    shadow: 'High',
    dynShadow: 'All',
    model: 'Medium',
    filter: 'Anisotropic 4x',
    shader: 'Low',
    particle: 'Medium',
    ao: 'Medium',
    hdr: 'Quality',
    reflex: 'Enabled',
  },
  clarity: {
    contrast: 'Enabled',
    vsync: 'Disabled',
    msaa: '8x MSAA',
    shadow: 'Very High',
    dynShadow: 'All',
    model: 'High',
    filter: 'Anisotropic 16x',
    shader: 'High',
    particle: 'High',
    ao: 'High',
    hdr: 'Quality',
    reflex: 'Enabled',
  },
};

function sanitizeCs2Key(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_+\-.,/\\[\]';`]/g, '')
    .slice(0, 16);
}

function initBindsVideoStudio() {
  const root = document.getElementById('cs2-binds-root');
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  let ui = {};
  try {
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    ui = {};
  }

  const state = DEFAULT_BINDS.map((b) => ({ ...b }));
  const cfgPre = document.getElementById('binds-cfg-preview');
  const countEl = document.getElementById('binds-enabled-count');
  const conflictBox = document.getElementById('binds-conflict-box');
  const conflictText = document.getElementById('binds-conflict-text');
  const copyBtn = document.getElementById('binds-copy-btn');
  const dlBtn = document.getElementById('binds-dl-btn');
  const saveAutoBtn = document.getElementById('binds-save-autoexec-btn');
  const resetBtn = document.getElementById('binds-reset-btn');
  const launchCopyBtn = document.getElementById('binds-launch-copy');

  function buildCfg() {
    const active = state.filter((b) => b.enabled && sanitizeCs2Key(b.key));
    const lines = [
      '// CS2Studio Safe Source 2 Gameplay Binds (v0.16.0)',
      '// Place in game/csgo/cfg/binds.cfg and run: exec binds',
      '',
    ];
    for (const item of active) {
      const key = sanitizeCs2Key(item.key);
      lines.push(`// ${item.id.toUpperCase()}`);
      lines.push(item.cmd(key));
      lines.push('');
    }
    if (active.length === 0) {
      lines.push('// Enable at least one bind above to generate commands.');
    }
    return lines.join('\n').trim() + '\n';
  }

  function renderBinds() {
    const active = state.filter((b) => b.enabled);
    if (countEl) countEl.textContent = String(active.length);

    // Duplicate key detection across active binds
    const keyCounts = new Map();
    for (const item of active) {
      const k = sanitizeCs2Key(item.key);
      if (!k) continue;
      keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    }
    const dupes = [...keyCounts.entries()].filter(([, n]) => n > 1).map(([k]) => k.toUpperCase());

    if (conflictBox && conflictText) {
      if (dupes.length > 0) {
        conflictText.textContent = `${ui.conflictWarn || 'Duplicate key:'} ${dupes.join(', ')}`;
        conflictBox.classList.remove('hidden');
      } else {
        conflictBox.classList.add('hidden');
      }
    }

    root.querySelectorAll('[data-bind-row]').forEach((row) => {
      const id = row.getAttribute('data-bind-row');
      const item = state.find((b) => b.id === id);
      if (!item) return;
      const checkbox = row.querySelector('[data-bind-toggle]');
      const input = row.querySelector('[data-bind-key]');
      if (checkbox) checkbox.checked = item.enabled;
      if (input && document.activeElement !== input) input.value = item.key;
      const isDupe = item.enabled && dupes.includes(sanitizeCs2Key(item.key).toUpperCase());
      row.classList.toggle('border-amber-500/45', item.enabled && !isDupe);
      row.classList.toggle('border-rose-500/60', isDupe);
      row.classList.toggle('opacity-65', !item.enabled);
    });

    if (cfgPre) cfgPre.textContent = buildCfg();
  }

  root.querySelectorAll('[data-bind-row]').forEach((row) => {
    const id = row.getAttribute('data-bind-row');
    const item = state.find((b) => b.id === id);
    if (!item) return;
    const checkbox = row.querySelector('[data-bind-toggle]');
    const input = row.querySelector('[data-bind-key]');
    const captureBtn = row.querySelector('[data-bind-capture]');

    checkbox?.addEventListener('change', () => {
      item.enabled = Boolean(checkbox.checked);
      renderBinds();
    });

    input?.addEventListener('input', () => {
      const cleaned = sanitizeCs2Key(input.value);
      item.key = cleaned;
      renderBinds();
    });

    captureBtn?.addEventListener('click', () => {
      if (!input) return;
      const prev = item.key;
      input.value = '';
      input.placeholder = ui.pressKeyHint || 'Press a key…';
      input.focus();
      const onKeyDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
          item.key = prev;
        } else {
          const mapped = eventToCs2Key(e);
          if (mapped) item.key = mapped;
        }
        window.removeEventListener('keydown', onKeyDown, true);
        input.placeholder = '';
        input.blur();
        renderBinds();
      };
      window.addEventListener('keydown', onKeyDown, true);
    });
  });

  copyBtn?.addEventListener('click', async () => {
    const txt = buildCfg();
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // ignore clipboard fallback
    }
    const orig = copyBtn.textContent;
    copyBtn.textContent = ui.btnCopied || 'Copied!';
    setTimeout(() => {
      copyBtn.textContent = ui.btnCopy || orig;
    }, 1600);
  });

  dlBtn?.addEventListener('click', () => {
    const blob = new Blob([buildCfg()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'binds.cfg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  saveAutoBtn?.addEventListener('click', () => {
    const appState = loadState();
    appState.gameplayBindsCfg = buildCfg();
    saveState(appState);
    const orig = saveAutoBtn.textContent;
    saveAutoBtn.textContent = ui.btnSavedAutoexec || 'Saved!';
    setTimeout(() => {
      saveAutoBtn.textContent = ui.btnSaveAutoexec || orig;
    }, 1800);
  });

  resetBtn?.addEventListener('click', () => {
    state.forEach((b, idx) => {
      b.enabled = DEFAULT_BINDS[idx].enabled;
      b.key = DEFAULT_BINDS[idx].key;
    });
    renderBinds();
  });

  launchCopyBtn?.addEventListener('click', async () => {
    const launchCode = document.getElementById('binds-launch-code')?.textContent?.trim() || '';
    try {
      await navigator.clipboard.writeText(launchCode);
    } catch {
      // ignore
    }
    const orig = launchCopyBtn.textContent;
    launchCopyBtn.textContent = ui.btnCopied || 'Copied!';
    setTimeout(() => {
      launchCopyBtn.textContent = ui.btnCopy || orig;
    }, 1500);
  });

  // Video Matrix Tier Switcher
  const tierBtns = root.querySelectorAll('[data-video-tier]');
  const tierNoteEl = document.getElementById('video-tier-note');
  const tierNotes = {
    esports: ui.tierEsportsNote || '',
    balanced: ui.tierBalancedNote || '',
    clarity: ui.tierClarityNote || '',
  };

  function applyVideoTier(tierKey) {
    const preset = VIDEO_TIERS[tierKey] || VIDEO_TIERS.esports;
    tierBtns.forEach((btn) => {
      const active = btn.getAttribute('data-video-tier') === tierKey;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('bg-amber-500', active);
      btn.classList.toggle('text-black', active);
      btn.classList.toggle('border-amber-400', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('text-zinc-300', !active);
      btn.classList.toggle('border-zinc-800', !active);
    });
    if (tierNoteEl && tierNotes[tierKey]) {
      tierNoteEl.textContent = tierNotes[tierKey];
    }
    root.querySelectorAll('[data-video-val]').forEach((cell) => {
      const k = cell.getAttribute('data-video-val');
      if (k && preset[k]) cell.textContent = preset[k];
    });
  }

  tierBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.getAttribute('data-video-tier');
      if (t) applyVideoTier(t);
    });
  });

  renderBinds();
  applyVideoTier('esports');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBindsVideoStudio);
} else {
  initBindsVideoStudio();
}
document.addEventListener('astro:page-load', initBindsVideoStudio);
