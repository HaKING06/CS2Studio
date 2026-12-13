/**
 * Shared client-side progressive enhancement for CS2Studio Tournaments Archive bracket trees:
 *  - Orthogonal SVG pool-flow connectors on all 6-column PGL Swiss trees (strictly verified score pools)
 *  - Orthogonal SVG progression connectors on all Playoffs trees (QF0+QF1 -> SF0, QF2+QF3 -> SF1, SF0+SF1 -> GF)
 *  - Accessible stage tabs (Playoffs default, instant switch to Swiss/GSL stages)
 *  - Swiss Tree / Match List toggle & mobile round quick-jump
 *
 * Strictly zero network requests and zero state mutations to user Pick'Em storage.
 */

const SWISS_EDGES = [
  ['r1-0-0', 'r2-1-0'],
  ['r1-0-0', 'r2-0-1'],
  ['r2-1-0', 'r3-2-0'],
  ['r2-1-0', 'r3-1-1'],
  ['r2-0-1', 'r3-1-1'],
  ['r2-0-1', 'r3-0-2'],
  ['r3-2-0', 'q-3-0'],
  ['r3-2-0', 'r4-2-1'],
  ['r3-1-1', 'r4-2-1'],
  ['r3-1-1', 'r4-1-2'],
  ['r3-0-2', 'r4-1-2'],
  ['r3-0-2', 'e-0-3'],
  ['r4-2-1', 'q-3-1'],
  ['r4-2-1', 'r5-2-2'],
  ['r4-1-2', 'r5-2-2'],
  ['r4-1-2', 'e-1-3'],
  ['r5-2-2', 'q-3-2'],
  ['r5-2-2', 'e-2-3'],
];

const PLAYOFF_EDGES = [
  ['qf-0', 'sf-0'],
  ['qf-1', 'sf-0'],
  ['qf-2', 'sf-1'],
  ['qf-3', 'sf-1'],
  ['sf-0', 'gf-0'],
  ['sf-1', 'gf-0'],
];

function drawConnectors(treeEl, attrName, edges) {
  if (!treeEl) return;
  const prevSvg = treeEl.querySelector(':scope > svg.pgl-connector-svg');
  if (prevSvg) prevSvg.remove();

  const treeRect = treeEl.getBoundingClientRect();
  if (!treeRect.width || !treeRect.height) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'pgl-connector-svg pointer-events-none absolute inset-0 w-full h-full z-[1]');
  svg.setAttribute('viewBox', `0 0 ${treeRect.width} ${treeRect.height}`);
  svg.setAttribute('aria-hidden', 'true');

  for (const [fromId, toId] of edges) {
    const aEl = treeEl.querySelector(`[${attrName}="${fromId}"]`);
    const bEl = treeEl.querySelector(`[${attrName}="${toId}"]`);
    if (!aEl || !bEl) continue;

    const aRect = aEl.getBoundingClientRect();
    const bRect = bEl.getBoundingClientRect();
    if (!aRect.width || !bRect.width) continue;

    const x1 = aRect.right - treeRect.left;
    const y1 = aRect.top + aRect.height / 2 - treeRect.top;
    const x2 = bRect.left - treeRect.left;
    const y2 = bRect.top + bRect.height / 2 - treeRect.top;
    const midX = x1 + (x2 - x1) / 2;

    const pathEl = document.createElementNS(svgNS, 'path');
    pathEl.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} H ${midX.toFixed(1)} V ${y2.toFixed(1)} H ${x2.toFixed(1)}`);
    pathEl.setAttribute('fill', 'none');
    pathEl.setAttribute('stroke', 'rgba(255,255,255,0.16)');
    pathEl.setAttribute('stroke-width', '1.25');
    svg.appendChild(pathEl);
  }

  treeEl.prepend(svg);
}

function redrawAllVisibleTrees(scope = document) {
  scope.querySelectorAll('[data-pgl-swiss-tree]').forEach((el) => {
    drawConnectors(el, 'data-pgl-node', SWISS_EDGES);
  });
  scope.querySelectorAll('[data-pgl-playoffs-tree]').forEach((el) => {
    drawConnectors(el, 'data-po-node', PLAYOFF_EDGES);
  });
}

export function mountTournamentTrees() {
  const root = document.getElementById('tournament-stages-root');
  if (!root) return;

  // 1. Stage tabs (Playoffs active by default; fallback keeps all panels visible without JS)
  const tabBtns = Array.from(root.querySelectorAll('[data-tourn-stage-tab]'));
  const panels = Array.from(root.querySelectorAll('[data-tourn-stage-panel]'));

  const activateStage = (stageId) => {
    for (const btn of tabBtns) {
      const isAct = btn.getAttribute('data-tourn-stage-tab') === stageId;
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      btn.classList.toggle('bg-zinc-800', isAct);
      btn.classList.toggle('text-zinc-50', isAct);
      btn.classList.toggle('border-white/15', isAct);
      btn.classList.toggle('text-zinc-400', !isAct);
      btn.classList.toggle('border-transparent', !isAct);
    }
    for (const panel of panels) {
      const isMatch = panel.getAttribute('data-tourn-stage-panel') === stageId;
      panel.classList.toggle('hidden', !isMatch);
    }
    requestAnimationFrame(() => redrawAllVisibleTrees(root));
  };

  if (tabBtns.length > 0 && panels.length > 0) {
    const defaultStage = root.getAttribute('data-default-stage') || tabBtns[tabBtns.length - 1].getAttribute('data-tourn-stage-tab');
    activateStage(defaultStage);

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-tourn-stage-tab');
        if (sid) activateStage(sid);
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const delta = e.key === 'ArrowRight' ? 1 : -1;
          const nextIdx = (idx + delta + tabBtns.length) % tabBtns.length;
          const nextBtn = tabBtns[nextIdx];
          nextBtn.focus();
          const sid = nextBtn.getAttribute('data-tourn-stage-tab');
          if (sid) activateStage(sid);
        }
      });
    });
  }

  // 2. Swiss Tree / Match List Toggle + Mobile Round Quick-Jump
  root.querySelectorAll('[data-swiss-stage]').forEach((widget) => {
    const viewBtns = Array.from(widget.querySelectorAll('[data-swiss-view-btn]'));
    const viewPanels = Array.from(widget.querySelectorAll('[data-swiss-view-panel]'));
    const jumpBar = widget.querySelector('[data-swiss-round-jumps]');
    const scrollBox = widget.querySelector('.pgl-swiss-scroll');

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-swiss-view-btn');
        viewBtns.forEach((b) => {
          const active = b.getAttribute('data-swiss-view-btn') === target;
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
          b.classList.toggle('bg-zinc-800', active);
          b.classList.toggle('text-zinc-50', active);
          b.classList.toggle('text-zinc-400', !active);
        });
        viewPanels.forEach((p) => {
          const match = p.getAttribute('data-swiss-view-panel') === target;
          p.classList.toggle('hidden', !match);
          if (target === 'list' && match) p.classList.add('flex');
        });
        if (jumpBar) jumpBar.classList.toggle('hidden', target === 'list');
        if (target === 'tree') {
          requestAnimationFrame(() => redrawAllVisibleTrees(widget));
        }
      });
    });

    widget.querySelectorAll('[data-swiss-jump-col]').forEach((jBtn) => {
      jBtn.addEventListener('click', () => {
        const idx = jBtn.getAttribute('data-swiss-jump-col');
        const colEl = widget.querySelector(`[data-swiss-col="${idx}"]`);
        if (scrollBox && colEl) {
          const targetLeft = Math.max(0, colEl.offsetLeft - 8);
          scrollBox.scrollTo({ left: targetLeft, behavior: 'smooth' });
        }
      });
    });
  });

  // 3. Initial connector draw + ResizeObserver
  requestAnimationFrame(() => redrawAllVisibleTrees(root));
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => redrawAllVisibleTrees(root));
    root.querySelectorAll('[data-pgl-swiss-tree], [data-pgl-playoffs-tree]').forEach((el) => ro.observe(el));
  }
}
