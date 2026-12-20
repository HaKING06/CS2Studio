const STEAM_BASE = 76561197960265728n;
const MAX_ACCOUNT_ID = 4294967295n;

function parseSteamInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return { error: 'empty' };

  if (/steamcommunity\.com\/id\//i.test(s)) {
    return { error: 'vanity' };
  }

  let accountId = null;

  // 1. Steam Trade Offer URL (?partner=12345)
  const partnerMatch = s.match(/[?&]partner=(\d+)/i);
  if (partnerMatch) {
    accountId = BigInt(partnerMatch[1]);
  }

  // 2. Steam Profile URL (/profiles/7656119...)
  if (accountId === null) {
    const profMatch = s.match(/\/profiles\/(\d{17})/i);
    if (profMatch) {
      const id64 = BigInt(profMatch[1]);
      if (id64 >= STEAM_BASE) accountId = id64 - STEAM_BASE;
    }
  }

  // 3. SteamID2 (STEAM_0:Y:Z or STEAM_1:Y:Z)
  if (accountId === null) {
    const s2Match = s.match(/^STEAM_[0-5]:([01]):(\d+)$/i);
    if (s2Match) {
      const y = BigInt(s2Match[1]);
      const z = BigInt(s2Match[2]);
      accountId = (z << 1n) | y;
    }
  }

  // 4. SteamID3 ([U:1:12345] or U:1:12345)
  if (accountId === null) {
    const s3Match = s.match(/^\[?U:1:(\d+)\]?$/i);
    if (s3Match) {
      accountId = BigInt(s3Match[1]);
    }
  }

  // 5. Raw numeric (SteamID64 or AccountID)
  if (accountId === null && /^\d+$/.test(s)) {
    const num = BigInt(s);
    if (num >= STEAM_BASE && num <= STEAM_BASE + MAX_ACCOUNT_ID) {
      accountId = num - STEAM_BASE;
    } else if (num >= 1n && num <= MAX_ACCOUNT_ID) {
      accountId = num;
    }
  }

  if (accountId === null || accountId < 1n || accountId > MAX_ACCOUNT_ID) {
    return { error: 'invalid' };
  }

  const steamId64 = STEAM_BASE + accountId;
  const y = accountId & 1n;
  const z = accountId >> 1n;

  return {
    accountId: accountId.toString(),
    steamId64: steamId64.toString(),
    steamId3: `[U:1:${accountId.toString()}]`,
    steamId2Zero: `STEAM_0:${y.toString()}:${z.toString()}`,
    steamId2One: `STEAM_1:${y.toString()}:${z.toString()}`,
  };
}

const PREMIER_TIERS = [
  { min: 0, max: 4999, key: 'pGray', hex: '#a1a1aa', badgeCls: 'border-zinc-500/50 bg-zinc-500/15 text-zinc-200' },
  { min: 5000, max: 9999, key: 'pLightBlue', hex: '#38bdf8', badgeCls: 'border-sky-400/50 bg-sky-500/15 text-sky-300' },
  { min: 10000, max: 14999, key: 'pBlue', hex: '#3b82f6', badgeCls: 'border-blue-500/50 bg-blue-500/15 text-blue-300' },
  { min: 15000, max: 19999, key: 'pPurple', hex: '#a855f7', badgeCls: 'border-purple-500/50 bg-purple-500/15 text-purple-300' },
  { min: 20000, max: 24999, key: 'pPink', hex: '#ec4899', badgeCls: 'border-pink-500/50 bg-pink-500/15 text-pink-300' },
  { min: 25000, max: 29999, key: 'pRed', hex: '#ef4444', badgeCls: 'border-rose-500/50 bg-rose-500/15 text-rose-300' },
  { min: 30000, max: Infinity, key: 'pGold', hex: '#f59e0b', badgeCls: 'border-amber-400/60 bg-amber-500/20 text-amber-300' },
];

function initCalculatorsHub() {
  const root = document.getElementById('cs2-calculators-root');
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  let ui = {};
  try {
    ui = JSON.parse(root.dataset.ui || '{}');
  } catch {
    ui = {};
  }
  const lang = root.dataset.lang || 'en';

  // --- 1. 2027 Service Medal XP Calculator ---
  const curRankIn = document.getElementById('medal-rank');
  const curXpIn = document.getElementById('medal-curxp');
  const curTierIn = document.getElementById('medal-curtier');
  const targetTierIn = document.getElementById('medal-targettier');
  const weeklyIn = document.getElementById('medal-weekly');
  const resXpEl = document.getElementById('medal-res-xp');
  const resWeeksEl = document.getElementById('medal-res-weeks');
  const resDateEl = document.getElementById('medal-res-date');

  function recalcMedal() {
    const curRank = Math.max(1, Math.min(40, Math.round(Number(curRankIn?.value) || 1)));
    const curXp = Math.max(0, Math.min(4999, Math.round(Number(curXpIn?.value) || 0)));
    const curTier = Math.max(0, Math.min(5, Math.round(Number(curTierIn?.value) || 0)));
    let targetTier = Math.max(1, Math.min(6, Math.round(Number(targetTierIn?.value) || 1)));
    const weeklyXp = Math.max(500, Math.min(100000, Math.round(Number(weeklyIn?.value) || 11166)));

    if (targetTier <= curTier) {
      targetTier = Math.min(6, curTier + 1);
      if (targetTierIn) targetTierIn.value = String(targetTier);
    }

    const tiersToEarn = Math.max(0, targetTier - curTier);
    // Current climb from curRank + curXp to Rank 40 (Rank 40 = 0 remaining for first claim)
    const xpToFinishCurrent = Math.max(0, (40 - curRank) * 5000 - curXp);
    // Each additional prestige after resetting to Rank 1 requires 39 ranks * 5,000 = 195,000 XP
    const extraPrestiges = Math.max(0, tiersToEarn - 1);
    const totalXp = xpToFinishCurrent + extraPrestiges * 195000;
    const weeks = totalXp === 0 ? 0 : Math.ceil(totalXp / weeklyXp);

    if (resXpEl) resXpEl.textContent = `${totalXp.toLocaleString()} XP`;
    if (resWeeksEl) resWeeksEl.textContent = String(weeks);

    if (resDateEl) {
      const jan1_2027 = new Date(Date.UTC(2027, 0, 1));
      const now = new Date();
      const projected = new Date(now.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
      if (totalXp === 0 && now < jan1_2027) {
        resDateEl.textContent = ui.medalUnlockedNow || 'Jan 1, 2027';
      } else {
        const finalDate = projected < jan1_2027 ? jan1_2027 : projected;
        try {
          resDateEl.textContent = new Intl.DateTimeFormat(lang, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          }).format(finalDate);
        } catch {
          resDateEl.textContent = finalDate.toISOString().slice(0, 10);
        }
      }
    }
  }

  [curRankIn, curXpIn, curTierIn, targetTierIn, weeklyIn].forEach((el) => {
    el?.addEventListener('input', recalcMedal);
    el?.addEventListener('change', recalcMedal);
  });

  root.querySelectorAll('[data-medal-pace]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-medal-pace');
      if (weeklyIn && v) {
        weeklyIn.value = v;
        recalcMedal();
      }
    });
  });

  // --- 2. Premier Rating Color Tiers ---
  const premSlider = document.getElementById('premier-slider');
  const premInput = document.getElementById('premier-input');
  const premBadge = document.getElementById('premier-live-badge');
  const premTierName = document.getElementById('premier-tier-name');
  const premNextPts = document.getElementById('premier-next-pts');

  function updatePremier(rawVal) {
    const rating = Math.max(0, Math.min(35000, Math.round(Number(rawVal) || 0)));
    if (premSlider && Number(premSlider.value) !== rating) premSlider.value = String(rating);
    if (premInput && Number(premInput.value) !== rating) premInput.value = String(rating);

    const tierIdx = PREMIER_TIERS.findIndex((t) => rating >= t.min && rating <= t.max);
    const tier = PREMIER_TIERS[tierIdx >= 0 ? tierIdx : 0];
    const nextTier = PREMIER_TIERS[tierIdx + 1] || null;

    if (premBadge) {
      premBadge.textContent = rating.toLocaleString();
      premBadge.style.borderColor = tier.hex;
      premBadge.style.color = tier.hex;
    }
    if (premTierName) {
      premTierName.textContent = ui[tier.key] || tier.key;
      premTierName.style.color = tier.hex;
    }
    if (premNextPts) {
      if (nextTier) {
        const diff = nextTier.min - rating;
        premNextPts.textContent = `+${diff.toLocaleString()} → ${nextTier.min.toLocaleString()}`;
      } else {
        premNextPts.textContent = ui.premierTopBadge || '30,000+ Gold';
      }
    }

    root.querySelectorAll('[data-premier-row]').forEach((row) => {
      const k = row.getAttribute('data-premier-row');
      const active = k === tier.key;
      row.classList.toggle('ring-1', active);
      row.classList.toggle('ring-amber-400/70', active);
      row.classList.toggle('bg-white/[0.06]', active);
    });
  }

  premSlider?.addEventListener('input', () => updatePremier(premSlider.value));
  premInput?.addEventListener('input', () => updatePremier(premInput.value));

  // --- 3. Offline BigInt SteamID Converter ---
  const steamIn = document.getElementById('steam-input');
  const steamSampleBtn = document.getElementById('steam-sample-btn');
  const steamErrEl = document.getElementById('steam-error');
  const steamOutWrap = document.getElementById('steam-results');
  const outId64 = document.getElementById('steam-out-64');
  const outId3 = document.getElementById('steam-out-3');
  const outId20 = document.getElementById('steam-out-20');
  const outId21 = document.getElementById('steam-out-21');
  const outAcc = document.getElementById('steam-out-acc');
  const linkSteam = document.getElementById('steam-link-profile');
  const linkCsstats = document.getElementById('steam-link-csstats');
  const linkLeetify = document.getElementById('steam-link-leetify');
  const linkFaceit = document.getElementById('steam-link-faceit');

  function updateSteam() {
    const parsed = parseSteamInput(steamIn?.value);
    if (parsed.error) {
      if (steamErrEl) {
        if (parsed.error === 'empty') {
          steamErrEl.classList.add('hidden');
        } else {
          steamErrEl.textContent = parsed.error === 'vanity' ? (ui.steamErrVanity || '') : (ui.steamErrInvalid || '');
          steamErrEl.classList.remove('hidden');
        }
      }
      steamOutWrap?.classList.add('opacity-45');
      return;
    }

    steamErrEl?.classList.add('hidden');
    steamOutWrap?.classList.remove('opacity-45');
    if (outId64) outId64.textContent = parsed.steamId64;
    if (outId3) outId3.textContent = parsed.steamId3;
    if (outId20) outId20.textContent = parsed.steamId2Zero;
    if (outId21) outId21.textContent = parsed.steamId2One;
    if (outAcc) outAcc.textContent = parsed.accountId;

    if (linkSteam) linkSteam.href = `https://steamcommunity.com/profiles/${parsed.steamId64}`;
    if (linkCsstats) linkCsstats.href = `https://csstats.gg/player/${parsed.steamId64}`;
    if (linkLeetify) linkLeetify.href = `https://leetify.com/app/profile/${parsed.steamId64}`;
    if (linkFaceit) linkFaceit.href = `https://faceitfinder.com/profile/${parsed.steamId64}`;
  }

  steamIn?.addEventListener('input', updateSteam);
  steamSampleBtn?.addEventListener('click', () => {
    if (steamIn) {
      steamIn.value = '1800489426';
      updateSteam();
    }
  });

  root.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const txt = targetId ? document.getElementById(targetId)?.textContent?.trim() : '';
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
      } catch {
        // ignore
      }
      const orig = btn.textContent;
      btn.textContent = ui.btnCopied || 'Copied!';
      setTimeout(() => {
        btn.textContent = ui.btnCopy || orig;
      }, 1400);
    });
  });

  // Initial state
  recalcMedal();
  updatePremier(15000);
  updateSteam();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCalculatorsHub);
} else {
  initCalculatorsHub();
}
document.addEventListener('astro:page-load', initCalculatorsHub);
