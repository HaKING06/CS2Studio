export function mountArticlesHub() {
  const init = () => {
    const root = document.getElementById('articles-hub-page');
    if (!root || root.dataset.mounted === '1') return;
    root.dataset.mounted = '1';

    const searchEl = document.getElementById('articles-search-input');
    const catBtns = document.querySelectorAll('[data-article-cat]');
    const cards = document.querySelectorAll('[data-article-card]');
    const countEl = document.getElementById('articles-visible-count');

    const params = new URLSearchParams(window.location.search);
    let activeCat = params.get('cat') || 'all';
    let query = params.get('q') || '';
    if (searchEl && query) searchEl.value = query;

    function filterArticles() {
      let visible = 0;
      const q = query.trim().toLowerCase();

      cards.forEach((card) => {
        const cat = card.getAttribute('data-category') || '';
        const hay = (card.getAttribute('data-search') || '').toLowerCase();
        const show = (activeCat === 'all' || cat === activeCat) && (!q || hay.includes(q));
        card.classList.toggle('hidden', !show);
        if (show) visible += 1;
      });

      if (countEl) {
        countEl.textContent = `${visible} / ${cards.length}`;
      }

      catBtns.forEach((btn) => {
        const isAct = (btn.getAttribute('data-article-cat') || '') === activeCat;
        btn.setAttribute('aria-pressed', String(isAct));
        btn.classList.toggle('bg-amber-500/20', isAct);
        btn.classList.toggle('border-amber-500/50', isAct);
        btn.classList.toggle('text-amber-200', isAct);
        btn.classList.toggle('bg-[#09090b]', !isAct);
        btn.classList.toggle('border-white/10', !isAct);
        btn.classList.toggle('text-zinc-400', !isAct);
      });
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        activeCat = btn.getAttribute('data-article-cat') || 'all';
        filterArticles();
      });
    });

    searchEl?.addEventListener('input', () => {
      query = searchEl.value || '';
      filterArticles();
    });

    filterArticles();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}

export function mountArticleDetail() {
  const btns = document.querySelectorAll('[data-copy-article-code]');
  btns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy-article-code') || '';
      const doneText = btn.getAttribute('data-copy-done') || 'Copied!';
      const origText = btn.getAttribute('data-copy-orig') || 'Copy';
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = `✓ ${doneText}`;
        setTimeout(() => {
          btn.textContent = origText;
        }, 1600);
      } catch {
        // Fallback ignore if clipboard denied
      }
    });
  });
}
