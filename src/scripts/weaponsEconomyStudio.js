import {
  CS2_WEAPONS_DATA,
  MR12_LOSS_BONUS,
  MR12_BOMB_PLANT_BONUS,
  calcWeaponHitboxStats,
} from '../data/cs2WeaponsData.js';

export function mountWeaponsEconomyStudio() {
  const root = document.getElementById('weapons-economy-studio');
  if (!root) return;

  let ui = {};
  try {
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    ui = {};
  }

  // Tabs
  const tabBtns = root.querySelectorAll('[data-we-tab]');
  const panels = {
    weapons: document.getElementById('we-panel-weapons'),
    economy: document.getElementById('we-panel-economy'),
  };

  function setTab(tabId) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.weTab === tabId;
      btn.setAttribute('aria-selected', String(active));
      btn.classList.toggle('bg-amber-500/15', active);
      btn.classList.toggle('border-amber-500/45', active);
      btn.classList.toggle('text-amber-200', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('border-white/10', !active);
      btn.classList.toggle('text-zinc-400', !active);
    });
    Object.entries(panels).forEach(([k, el]) => {
      el?.classList.toggle('hidden', k !== tabId);
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.weTab));
  });

  // Weapon Comparison Controls
  const selectA = document.getElementById('we-select-a');
  const selectB = document.getElementById('we-select-b');
  const distSlider = document.getElementById('we-distance-slider');
  const distValEl = document.getElementById('we-distance-val');
  const kevlarEl = document.getElementById('we-kevlar-toggle');
  const helmetEl = document.getElementById('we-helmet-toggle');
  const cardsEl = document.getElementById('we-compare-cards');
  const helmetAdviceEl = document.getElementById('we-helmet-advice');
  const tableBodyEl = document.getElementById('we-table-body');
  const catBtns = root.querySelectorAll('[data-we-cat]');

  let activeCat = 'all';

  function getWeapon(id) {
    return CS2_WEAPONS_DATA.find((w) => w.id === id) || CS2_WEAPONS_DATA[0];
  }

  function renderHitboxRow(label, dmg, stk, ttkMs, isHead = false) {
    const pct = Math.min(100, dmg);
    const barColor = dmg >= 100 ? 'bg-rose-500' : dmg >= 50 ? 'bg-amber-500' : 'bg-emerald-500';
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-xs gap-2">
          <span class="text-zinc-300 truncate">${label}</span>
          <span class="inline-flex items-center gap-1.5 font-mono text-[11px] shrink-0">
            <strong dir="ltr" class="${dmg >= 100 ? 'text-rose-400' : 'text-zinc-100'}">${dmg}</strong>
            <span class="text-zinc-600">·</span>
            <span class="text-zinc-400"><bdi dir="ltr">${stk}</bdi> ${ui.stkShort || 'STK'}</span>
            <span class="text-zinc-600">·</span>
            <span dir="ltr" class="${!isHead ? 'text-amber-300' : 'text-emerald-400'}">${ttkMs}ms</span>
          </span>
        </div>
        <div class="h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
          <div class="h-full rounded-full ${barColor} transition-all duration-150" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }

  function renderWeaponCard(weapon, otherWeapon, distance, kevlar, helmet, badgeText) {
    const st = calcWeaponHitboxStats(weapon, distance, kevlar, helmet);
    const other = calcWeaponHitboxStats(otherWeapon, distance, kevlar, helmet);
    const fasterTtk = st.chestTtkMs < other.chestTtkMs;
    const oneTapText =
      st.oneTapHelmetMeters >= 900
        ? '∞ m'
        : st.oneTapHelmetMeters > 0
          ? `${st.oneTapHelmetMeters.toFixed(1)} m`
          : ui.neverOneTap || 'Cannot 1-tap helmet';

    return `
      <div class="rounded-xl border border-white/[0.09] bg-[#0c0c0f] p-4 sm:p-5 space-y-4">
        <div class="flex items-start justify-between gap-2 border-b border-white/[0.07] pb-3">
          <div>
            <span class="text-[10px] font-mono uppercase tracking-wider text-amber-400">${badgeText}</span>
            <h3 class="text-lg font-bold text-white mt-0.5">${weapon.name}</h3>
          </div>
          <div class="text-right font-mono" dir="ltr">
            <div class="text-sm font-bold text-emerald-400">$${weapon.price.toLocaleString('en-US')}</div>
            <div class="text-[11px] text-zinc-400">${weapon.side} · ${weapon.mag}/${weapon.reserve}</div>
          </div>
        </div>

        <div class="space-y-2.5">
          ${renderHitboxRow(ui.hitboxHead || 'Head (4.0×)', st.head, st.headStk, st.headTtkMs, true)}
          ${renderHitboxRow(ui.hitboxChest || 'Chest (1.0×)', st.chest, st.chestStk, st.chestTtkMs)}
          ${renderHitboxRow(ui.hitboxStomach || 'Stomach (1.25×)', st.stomach, st.stomachStk, st.stomachTtkMs)}
          ${renderHitboxRow(ui.hitboxLegs || 'Legs (0.75×)', st.legs, st.legsStk, Math.round(((st.legsStk - 1) * 60000) / weapon.rpm))}
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-white/[0.07] text-xs">
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.colTtk || 'Body TTK'}</div>
            <div dir="ltr" class="font-mono font-semibold mt-0.5 ${fasterTtk ? 'text-emerald-400' : 'text-zinc-100'}">${st.chestTtkMs} ms</div>
          </div>
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.armorPenLabel || 'Armor Pen'}</div>
            <div dir="ltr" class="font-mono font-semibold text-zinc-100 mt-0.5">${(weapon.armorPen * 100).toFixed(1)}%</div>
          </div>
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.rpmLabel || 'RPM'}</div>
            <div dir="ltr" class="font-mono font-semibold text-zinc-100 mt-0.5">${weapon.rpm} RPM</div>
          </div>
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.killAwardLabel || 'Kill Award'}</div>
            <div dir="ltr" class="font-mono font-semibold text-amber-300 mt-0.5">$${weapon.killAward}</div>
          </div>
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.speedLabel || 'Move Speed'}</div>
            <div dir="ltr" class="font-mono font-semibold text-zinc-100 mt-0.5">${weapon.moveSpeed} u/s</div>
          </div>
          <div class="rounded-lg bg-[#09090b] border border-white/[0.06] p-2">
            <div class="text-[10px] text-zinc-500">${ui.reloadLabel || 'Reload'}</div>
            <div dir="ltr" class="font-mono font-semibold text-zinc-100 mt-0.5">${weapon.reloadSec.toFixed(2)}s</div>
          </div>
        </div>

        <div class="rounded-lg bg-amber-500/[0.07] border border-amber-500/20 px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span class="text-zinc-300">${ui.oneTapLabel || '1-Tap Helmet Range'}</span>
          <span dir="ltr" class="font-mono font-semibold text-amber-300">${oneTapText}</span>
        </div>
      </div>
    `;
  }

  function renderWeaponsView() {
    const dist = Number(distSlider?.value || 15);
    if (distValEl) distValEl.textContent = `${dist} m (${Math.round(dist * 39.37)}u)`;

    const hasKevlar = Boolean(kevlarEl?.checked);
    if (helmetEl && !hasKevlar) {
      helmetEl.checked = false;
      helmetEl.disabled = true;
    } else if (helmetEl) {
      helmetEl.disabled = false;
    }
    const hasHelmet = hasKevlar && Boolean(helmetEl?.checked);

    const wA = getWeapon(selectA?.value || 'ak47');
    const wB = getWeapon(selectB?.value || 'm4a1s');

    if (cardsEl) {
      cardsEl.innerHTML =
        renderWeaponCard(wA, wB, dist, hasKevlar, hasHelmet, ui.weaponA || 'Weapon A') +
        renderWeaponCard(wB, wA, dist, hasKevlar, hasHelmet, ui.weaponB || 'Weapon B');
    }

    if (helmetAdviceEl) {
      const aHeadHelm = calcWeaponHitboxStats(wA, dist, true, true).head;
      const aHeadNoHelm = calcWeaponHitboxStats(wA, dist, true, false).head;
      const saves = aHeadHelm >= 100;
      const helmetMatters = aHeadNoHelm >= 100 && aHeadHelm < 100;
      helmetAdviceEl.textContent = `${wA.name} (${dist}m): ${
        saves
          ? ui.helmetSave || '1-taps through helmet at this range.'
          : helmetMatters
            ? ui.helmetBuy || 'Helmet stops 1-tap headshot at this distance.'
            : ui.helmetBuy || 'Helmet strongly recommended.'
      }`;
    }

    if (tableBodyEl) {
      const list = activeCat === 'all' ? CS2_WEAPONS_DATA : CS2_WEAPONS_DATA.filter((w) => w.category === activeCat);
      tableBodyEl.innerHTML = list
        .map((w) => {
          const st = calcWeaponHitboxStats(w, dist, hasKevlar, hasHelmet);
          const isSelected = w.id === wA.id || w.id === wB.id;
          return `
            <tr data-pick-weapon="${w.id}" class="border-b border-white/[0.05] hover:bg-white/[0.04] cursor-pointer transition-colors ${isSelected ? 'bg-amber-500/[0.06]' : ''}">
              <td class="py-2.5 px-3 font-medium text-zinc-100 whitespace-nowrap">
                ${w.name}
                <span class="ms-1.5 text-[10px] font-mono text-zinc-500">${w.side}</span>
              </td>
              <td dir="ltr" class="py-2.5 px-3 font-mono text-emerald-400">$${w.price}</td>
              <td dir="ltr" class="py-2.5 px-3 font-mono ${st.head >= 100 ? 'text-rose-400 font-semibold' : 'text-zinc-200'}">${st.head} (${st.headStk})</td>
              <td dir="ltr" class="py-2.5 px-3 font-mono text-zinc-200">${st.chest} (${st.chestStk})</td>
              <td dir="ltr" class="py-2.5 px-3 font-mono text-amber-300">${st.chestTtkMs} ms</td>
              <td dir="ltr" class="py-2.5 px-3 font-mono text-zinc-400">$${w.killAward}</td>
            </tr>
          `;
        })
        .join('');
    }
  }

  tableBodyEl?.addEventListener('click', (e) => {
    const tr = e.target.closest('[data-pick-weapon]');
    if (!tr || !selectB) return;
    selectB.value = tr.dataset.pickWeapon;
    renderWeaponsView();
  });

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.weCat;
      catBtns.forEach((b) => {
        const on = b.dataset.weCat === activeCat;
        b.classList.toggle('bg-amber-500/20', on);
        b.classList.toggle('border-amber-500/50', on);
        b.classList.toggle('text-amber-200', on);
        b.classList.toggle('bg-[#09090b]', !on);
        b.classList.toggle('border-white/10', !on);
        b.classList.toggle('text-zinc-400', !on);
      });
      renderWeaponsView();
    });
  });

  [selectA, selectB, distSlider, kevlarEl, helmetEl].forEach((el) => {
    el?.addEventListener('input', renderWeaponsView);
    el?.addEventListener('change', renderWeaponsView);
  });

  // MR12 Economy & 5-Player Squad Planner
  const sideEl = document.getElementById('eco-side');
  const lossTierEl = document.getElementById('eco-loss-tier');
  const moneyEl = document.getElementById('eco-money');
  const bombEl = document.getElementById('eco-bomb-planted');
  const targetEl = document.getElementById('eco-target-buy');
  const outIncomeEl = document.getElementById('eco-out-income');
  const outBankEl = document.getElementById('eco-out-bank');
  const outSafeEl = document.getElementById('eco-out-safe');
  const teamInputs = root.querySelectorAll('[data-team-money]');
  const teamTotalEl = document.getElementById('eco-team-total');
  const teamAvgEl = document.getElementById('eco-team-avg');
  const teamCallEl = document.getElementById('eco-team-call');

  function fmtUsd(n) {
    return `$${Math.max(0, Math.round(n)).toLocaleString('en-US')}`;
  }

  function renderEconomyView() {
    const side = sideEl?.value || 'CT';
    const tier = Math.max(0, Math.min(4, Number(lossTierEl?.value || 1)));
    const curMoney = Math.max(0, Math.min(16000, Number(moneyEl?.value || 2400)));
    const targetBuy = Math.max(2000, Number(targetEl?.value || 4700));
    const bombBonus = side === 'T' && bombEl?.checked ? MR12_BOMB_PLANT_BONUS : 0;

    if (bombEl) {
      bombEl.disabled = side !== 'T';
      if (side !== 'T') bombEl.checked = false;
    }

    const lossIncome = MR12_LOSS_BONUS[tier] + bombBonus;
    const projectedBank = Math.min(16000, curMoney + lossIncome);
    const safeSpend = Math.max(0, projectedBank - targetBuy);

    if (outIncomeEl) outIncomeEl.textContent = fmtUsd(lossIncome);
    if (outBankEl) outBankEl.textContent = fmtUsd(projectedBank);
    if (outSafeEl) outSafeEl.textContent = fmtUsd(safeSpend);

    // 5-Player Squad Totals
    let sum = 0;
    let count = 0;
    let canFullBuyCount = 0;
    teamInputs.forEach((inp) => {
      const v = Math.max(0, Math.min(16000, Number(inp.value) || 0));
      sum += v;
      count += 1;
      if (v >= targetBuy - 400) canFullBuyCount += 1;
    });
    const avg = count ? sum / count : 0;
    if (teamTotalEl) teamTotalEl.textContent = fmtUsd(sum);
    if (teamAvgEl) teamAvgEl.textContent = fmtUsd(avg);

    let call = ui.callFullEco || 'FULL ECO';
    let callTone = 'text-rose-300 border-rose-500/35 bg-rose-500/10';
    if (avg >= targetBuy - 350 && canFullBuyCount >= 4) {
      call = ui.callFullBuy || 'FULL BUY';
      callTone = 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10';
    } else if (avg >= 3300 || canFullBuyCount >= 3) {
      call = ui.callHeroDrop || 'HERO BUY / DROP';
      callTone = 'text-amber-200 border-amber-500/40 bg-amber-500/10';
    } else if (avg + lossIncome >= targetBuy + 700) {
      call = ui.callHalfBuy || 'HALF BUY';
      callTone = 'text-sky-300 border-sky-500/35 bg-sky-500/10';
    }

    if (teamCallEl) {
      teamCallEl.textContent = call;
      teamCallEl.className = `rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold ${callTone}`;
    }
  }

  [sideEl, lossTierEl, moneyEl, bombEl, targetEl, ...teamInputs].forEach((el) => {
    el?.addEventListener('input', renderEconomyView);
    el?.addEventListener('change', renderEconomyView);
  });

  setTab('weapons');
  renderWeaponsView();
  renderEconomyView();
}
