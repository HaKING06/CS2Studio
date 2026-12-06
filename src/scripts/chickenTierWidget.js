import { notify, t } from './clientBridge.js';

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

export function mountChickenGuidePage() {
  const root = document.getElementById('chicken-guide-page');
  if (!root) return;

  const searchEl = document.getElementById('chicken-search-input');
  const breedBtns = document.querySelectorAll('[data-chicken-breed]');
  const tierBtns = document.querySelectorAll('[data-chicken-tier]');
  const countEl = document.getElementById('chicken-visible-count');
  const cards = document.querySelectorAll('[data-chicken-card]');

  let activeBreed = 'all';
  let activeTier = 'all';
  let query = '';

  function filterGallery() {
    let visibleCount = 0;
    const q = query.trim().toLowerCase();

    cards.forEach((card) => {
      const b = (card.getAttribute('data-breed') || '').toLowerCase();
      const tr = (card.getAttribute('data-tier') || '').toLowerCase();
      const hay = (card.getAttribute('data-search') || '').toLowerCase();

      const breedOk = activeBreed === 'all' || b === activeBreed.toLowerCase();
      const tierOk = activeTier === 'all' || tr === activeTier.toLowerCase();
      const qOk = !q || hay.includes(q);
      const show = breedOk && tierOk && qOk;

      card.classList.toggle('hidden', !show);
      if (show) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} / ${cards.length}`;
    }

    breedBtns.forEach((btn) => {
      const isAct = (btn.getAttribute('data-chicken-breed') || '') === activeBreed;
      btn.setAttribute('aria-pressed', String(isAct));
      btn.classList.toggle('bg-amber-500/20', isAct);
      btn.classList.toggle('border-amber-500/50', isAct);
      btn.classList.toggle('text-amber-200', isAct);
      btn.classList.toggle('bg-[#09090b]', !isAct);
      btn.classList.toggle('border-white/10', !isAct);
      btn.classList.toggle('text-zinc-400', !isAct);
    });

    tierBtns.forEach((btn) => {
      const isAct = (btn.getAttribute('data-chicken-tier') || '') === activeTier;
      btn.setAttribute('aria-pressed', String(isAct));
      btn.classList.toggle('bg-zinc-800', isAct);
      btn.classList.toggle('border-white/25', isAct);
      btn.classList.toggle('text-zinc-50', isAct);
      btn.classList.toggle('bg-[#09090b]', !isAct);
      btn.classList.toggle('border-white/10', !isAct);
      btn.classList.toggle('text-zinc-400', !isAct);
    });
  }

  breedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBreed = btn.getAttribute('data-chicken-breed') || 'all';
      filterGallery();
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTier = btn.getAttribute('data-chicken-tier') || 'all';
      filterGallery();
    });
  });

  searchEl?.addEventListener('input', () => {
    query = searchEl.value || '';
    filterGallery();
  });

  root.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy-chicken-cmd]');
    if (!copyBtn) return;
    const cmd = copyBtn.getAttribute('data-copy-chicken-cmd') || '';
    if (cmd && (await copyTextSafe(cmd))) {
      notify('success', `${t('common.copy') || 'Copied'}: ${cmd}`);
    }
  });

  filterGallery();
}
