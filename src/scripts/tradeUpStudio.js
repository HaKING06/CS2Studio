function parseLocaleFloat(raw) {
  if (raw === null || raw === undefined) return NaN;
  const s = String(raw).trim().replace(',', '.');
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function getWearInfo(f, ui) {
  if (f < 0.07) return { code: 'FN', label: ui.wearFN || 'Factory New', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' };
  if (f < 0.15) return { code: 'MW', label: ui.wearMW || 'Minimal Wear', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300' };
  if (f < 0.38) return { code: 'FT', label: ui.wearFT || 'Field-Tested', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' };
  if (f < 0.45) return { code: 'WW', label: ui.wearWW || 'Well-Worn', cls: 'border-orange-500/40 bg-orange-500/15 text-orange-300' };
  return { code: 'BS', label: ui.wearBS || 'Battle-Scarred', cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300' };
}

function initTradeUpStudio() {
  const root = document.getElementById('cs2-tradeup-root');
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  let ui = {};
  try {
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    ui = {};
  }

  let slotCount = 10;

  const modeBtns = root.querySelectorAll('[data-tu-mode]');
  const slotCards = Array.from(root.querySelectorAll('[data-tu-slot]'));
  const avgEl = document.getElementById('tu-avg-float');
  const errEl = document.getElementById('tu-error-box');
  const bulkInput = document.getElementById('tu-bulk-float');
  const bulkBtn = document.getElementById('tu-bulk-apply');

  function getCollectionConfig(collKey) {
    const poolEl = root.querySelector(`[data-coll-pool="${collKey}"]`);
    const minEl = root.querySelector(`[data-coll-min="${collKey}"]`);
    const maxEl = root.querySelector(`[data-coll-max="${collKey}"]`);
    const pool = Math.max(1, Math.min(20, Math.round(parseLocaleFloat(poolEl?.value) || 1)));
    let minF = parseLocaleFloat(minEl?.value);
    let maxF = parseLocaleFloat(maxEl?.value);
    if (!Number.isFinite(minF) || minF < 0) minF = 0;
    if (!Number.isFinite(maxF) || maxF > 1) maxF = 1;
    if (maxF < minF) maxF = minF;
    return { pool, minF, maxF };
  }

  function recalcTradeUp() {
    let sum = 0;
    let valid = true;
    const counts = { A: 0, B: 0, C: 0 };

    slotCards.forEach((card, idx) => {
      const active = idx < slotCount;
      card.classList.toggle('hidden', !active);
      if (!active) return;

      const fIn = card.querySelector('[data-slot-float]');
      const cSel = card.querySelector('[data-slot-coll]');
      const val = parseLocaleFloat(fIn?.value);
      const isOk = Number.isFinite(val) && val >= 0 && val <= 1;
      fIn?.classList.toggle('border-rose-500', !isOk);
      fIn?.classList.toggle('border-zinc-700', isOk);
      if (!isOk) {
        valid = false;
        return;
      }
      sum += val;
      const ck = cSel?.value || 'A';
      if (counts[ck] !== undefined) counts[ck] += 1;
    });

    if (errEl) errEl.classList.toggle('hidden', valid);
    if (!valid) {
      if (avgEl) avgEl.textContent = '—';
      return;
    }

    const avg = sum / slotCount;
    if (avgEl) avgEl.textContent = avg.toFixed(6);

    const cfgA = getCollectionConfig('A');
    const cfgB = getCollectionConfig('B');
    const cfgC = getCollectionConfig('C');
    const cfgs = { A: cfgA, B: cfgB, C: cfgC };

    const totalTickets =
      counts.A * cfgA.pool +
      counts.B * cfgB.pool +
      counts.C * cfgC.pool;

    ['A', 'B', 'C'].forEach((ck) => {
      const row = root.querySelector(`[data-coll-row="${ck}"]`);
      if (!row) return;
      const cnt = counts[ck];
      const { pool, minF, maxF } = cfgs[ck];
      const cntEl = row.querySelector('[data-coll-count]');
      const oddsEl = row.querySelector('[data-coll-odds]');
      const outEl = row.querySelector('[data-coll-outfloat]');
      const wearEl = row.querySelector('[data-coll-wear]');

      if (cntEl) cntEl.textContent = `${cnt}/${slotCount}`;
      row.classList.toggle('opacity-45', cnt === 0);

      if (cnt === 0 || totalTickets === 0) {
        if (oddsEl) oddsEl.textContent = '0.00%';
        if (outEl) outEl.textContent = '—';
        if (wearEl) {
          wearEl.textContent = '—';
          wearEl.className = 'inline-flex rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-500';
        }
        return;
      }

      const collPct = ((cnt * pool) / totalTickets) * 100;
      const perSkinPct = (cnt / totalTickets) * 100;
      const outFloat = avg * (maxF - minF) + minF;
      const wear = getWearInfo(outFloat, ui);

      if (oddsEl) {
        oddsEl.textContent = pool > 1
          ? `${collPct.toFixed(2)}% (${perSkinPct.toFixed(2)}% × ${pool})`
          : `${collPct.toFixed(2)}%`;
      }
      if (outEl) outEl.textContent = outFloat.toFixed(6);
      if (wearEl) {
        wearEl.textContent = `${wear.code} · ${wear.label}`;
        wearEl.className = `inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${wear.cls}`;
      }
    });
  }

  function setMode(n) {
    slotCount = n === 5 ? 5 : 10;
    modeBtns.forEach((btn) => {
      const active = Number(btn.getAttribute('data-tu-mode')) === slotCount;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('bg-amber-500', active);
      btn.classList.toggle('text-black', active);
      btn.classList.toggle('border-amber-400', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('text-zinc-300', !active);
      btn.classList.toggle('border-zinc-800', !active);
    });
    recalcTradeUp();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(Number(btn.getAttribute('data-tu-mode')));
    });
  });

  slotCards.forEach((card) => {
    card.querySelector('[data-slot-float]')?.addEventListener('input', recalcTradeUp);
    card.querySelector('[data-slot-coll]')?.addEventListener('change', recalcTradeUp);
  });

  root.querySelectorAll('[data-coll-pool], [data-coll-min], [data-coll-max]').forEach((el) => {
    el.addEventListener('input', recalcTradeUp);
  });

  bulkBtn?.addEventListener('click', () => {
    const val = parseLocaleFloat(bulkInput?.value);
    if (!Number.isFinite(val) || val < 0 || val > 1) return;
    slotCards.forEach((card, idx) => {
      if (idx < slotCount) {
        const fIn = card.querySelector('[data-slot-float]');
        if (fIn) fIn.value = val.toFixed(4);
      }
    });
    recalcTradeUp();
  });

  function applyPreset(name) {
    const setColl = (ck, pool, minF, maxF) => {
      const p = root.querySelector(`[data-coll-pool="${ck}"]`);
      const mn = root.querySelector(`[data-coll-min="${ck}"]`);
      const mx = root.querySelector(`[data-coll-max="${ck}"]`);
      if (p) p.value = String(pool);
      if (mn) mn.value = String(minF);
      if (mx) mx.value = String(maxF);
    };

    if (name === 'fn') {
      setMode(10);
      setColl('A', 2, '0.00', '1.00');
      setColl('B', 2, '0.00', '0.80');
      setColl('C', 1, '0.06', '0.80');
      slotCards.forEach((card) => {
        const fIn = card.querySelector('[data-slot-float]');
        const cSel = card.querySelector('[data-slot-coll]');
        if (fIn) fIn.value = '0.0600';
        if (cSel) cSel.value = 'A';
      });
    } else if (name === 'mix') {
      setMode(10);
      setColl('A', 1, '0.00', '0.70');
      setColl('B', 2, '0.00', '1.00');
      setColl('C', 3, '0.00', '0.80');
      slotCards.forEach((card, idx) => {
        const fIn = card.querySelector('[data-slot-float]');
        const cSel = card.querySelector('[data-slot-coll]');
        if (fIn) fIn.value = idx < 5 ? '0.0450' : '0.0950';
        if (cSel) cSel.value = idx < 5 ? 'A' : 'B';
      });
    } else if (name === 'covert') {
      setMode(5);
      setColl('A', 2, '0.00', '0.08');
      setColl('B', 2, '0.06', '0.80');
      setColl('C', 1, '0.00', '1.00');
      slotCards.forEach((card, idx) => {
        const fIn = card.querySelector('[data-slot-float]');
        const cSel = card.querySelector('[data-slot-coll]');
        if (fIn) fIn.value = '0.0350';
        if (cSel) cSel.value = idx < 3 ? 'A' : 'B';
      });
    }
    recalcTradeUp();
  }

  root.querySelectorAll('[data-tu-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPreset(btn.getAttribute('data-tu-preset'));
    });
  });

  // --- Reverse Max Input Float Solver ---
  const revTarget = document.getElementById('rev-target');
  const revMin = document.getElementById('rev-min');
  const revMax = document.getElementById('rev-max');
  const revOut = document.getElementById('rev-output');
  const revNote = document.getElementById('rev-note');

  function recalcReverse() {
    const t = parseLocaleFloat(revTarget?.value);
    const mn = parseLocaleFloat(revMin?.value);
    const mx = parseLocaleFloat(revMax?.value);
    if (!Number.isFinite(t) || !Number.isFinite(mn) || !Number.isFinite(mx) || mx <= mn) {
      if (revOut) revOut.textContent = '—';
      if (revNote) revNote.textContent = ui.validErr || '';
      return;
    }
    const maxAvg = (t - mn) / (mx - mn);
    if (maxAvg <= 0) {
      if (revOut) revOut.textContent = '—';
      if (revNote) {
        revNote.className = 'text-xs text-rose-300';
        revNote.textContent = ui.revImpossible || 'Impossible.';
      }
    } else if (maxAvg >= 1) {
      if (revOut) revOut.textContent = '1.000000';
      if (revNote) {
        revNote.className = 'text-xs text-emerald-300';
        revNote.textContent = ui.revAlways || 'Any input float works.';
      }
    } else {
      if (revOut) revOut.textContent = `≤ ${maxAvg.toFixed(6)}`;
      if (revNote) {
        revNote.className = 'text-xs text-zinc-400';
        revNote.textContent = '';
      }
    }
  }

  [revTarget, revMin, revMax].forEach((el) => el?.addEventListener('input', recalcReverse));

  // --- 2. Armory Pass XP Calculator ---
  const armPasses = document.getElementById('armory-passes');
  const armStars = document.getElementById('armory-stars');
  const armRounds = document.getElementById('armory-rounds');
  const armRemXpEl = document.getElementById('armory-rem-xp');
  const armMatchesEl = document.getElementById('armory-matches');
  const armTotalStarsEl = document.getElementById('armory-total-stars');
  const armRedeemSkins = document.getElementById('armory-r-skins');
  const armRedeemCharms = document.getElementById('armory-r-charms');
  const armRedeemCases = document.getElementById('armory-r-cases');
  const armRedeemStickers = document.getElementById('armory-r-stickers');
  const armRedeemLimited = document.getElementById('armory-r-limited');

  function recalcArmory() {
    const passes = Math.max(1, Math.min(5, Math.round(parseLocaleFloat(armPasses?.value) || 1)));
    const starsEarned = Math.max(0, Math.min(40, Math.round(parseLocaleFloat(armStars?.value) || 0)));
    const roundsPerMatch = Math.max(1, Math.min(16, parseLocaleFloat(armRounds?.value) || 10));

    // 1 instant credit on activation + 39 earnable stars (300 Base XP each = 11,700 Base XP total)
    const remainingEarnable = starsEarned <= 1 ? 39 : Math.max(0, 40 - starsEarned);
    const remXp = remainingEarnable * 300;
    const xpPerMatch = roundsPerMatch * 30; // Premier/Competitive: 30 Base XP per round won
    const matchesNeeded = remXp === 0 ? 0 : Math.ceil(remXp / xpPerMatch);
    const totalPool = passes * 40;

    if (armRemXpEl) armRemXpEl.textContent = `${remXp.toLocaleString()} XP`;
    if (armMatchesEl) armMatchesEl.textContent = `~${matchesNeeded}`;
    if (armTotalStarsEl) armTotalStarsEl.textContent = `${totalPool} ★`;
    if (armRedeemSkins) armRedeemSkins.textContent = String(Math.floor(totalPool / 4));
    if (armRedeemCharms) armRedeemCharms.textContent = String(Math.floor(totalPool / 3));
    if (armRedeemCases) armRedeemCases.textContent = String(Math.floor(totalPool / 2));
    if (armRedeemStickers) armRedeemStickers.textContent = String(totalPool);
    if (armRedeemLimited) armRedeemLimited.textContent = String(Math.floor(totalPool / 25));
  }

  [armPasses, armStars, armRounds].forEach((el) => el?.addEventListener('input', recalcArmory));

  // --- 3. Official Valve Case Odds Cumulative Calculator ---
  const casesRange = document.getElementById('odds-cases-range');
  const casesInput = document.getElementById('odds-cases-input');
  const goldChanceEl = document.getElementById('odds-gold-chance');
  const redChanceEl = document.getElementById('odds-red-chance');
  const noGoldEl = document.getElementById('odds-nogold-chance');

  function recalcOdds(val) {
    const n = Math.max(1, Math.min(1000, Math.round(parseLocaleFloat(val) || 1)));
    if (casesRange && Number(casesRange.value) !== n) casesRange.value = String(n);
    if (casesInput && Number(casesInput.value) !== n) casesInput.value = String(n);
    const pGold = 0.0025575; // Official ~0.26% (exact ratio 2/5 of 0.64% ≈ 0.25575%)
    const pRed = 0.0063939;  // Official ~0.64%
    const atLeastOneGold = (1 - Math.pow(1 - pGold, n)) * 100;
    const atLeastOneRed = (1 - Math.pow(1 - pRed, n)) * 100;
    const zeroGold = Math.pow(1 - pGold, n) * 100;
    if (goldChanceEl) goldChanceEl.textContent = `${atLeastOneGold.toFixed(2)}%`;
    if (redChanceEl) redChanceEl.textContent = `${atLeastOneRed.toFixed(2)}%`;
    if (noGoldEl) noGoldEl.textContent = `${zeroGold.toFixed(2)}%`;
  }

  casesRange?.addEventListener('input', () => recalcOdds(casesRange.value));
  casesInput?.addEventListener('input', () => recalcOdds(casesInput.value));

  // Initial calculations
  recalcTradeUp();
  recalcReverse();
  recalcArmory();
  recalcOdds(100);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTradeUpStudio);
} else {
  initTradeUpStudio();
}
document.addEventListener('astro:page-load', initTradeUpStudio);
