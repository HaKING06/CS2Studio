// Verified CS2 Competitive Weapon Ballistics & MR12 Economy Constants
// Source: Valve Counter-Strike 2 weapon_script / items_game.txt specifications

export const CS2_WEAPONS_DATA = [
  // Rifles
  { id: 'ak47', name: 'AK-47', category: 'rifle', side: 'T', price: 2700, killAward: 300, damage: 36, armorPen: 0.775, rangeMod: 0.98, rpm: 600, mag: 30, reserve: 90, moveSpeed: 215, reloadSec: 2.43 },
  { id: 'm4a4', name: 'M4A4', category: 'rifle', side: 'CT', price: 2900, killAward: 300, damage: 33, armorPen: 0.70, rangeMod: 0.97, rpm: 666, mag: 30, reserve: 90, moveSpeed: 225, reloadSec: 3.07 },
  { id: 'm4a1s', name: 'M4A1-S', category: 'rifle', side: 'CT', price: 2900, killAward: 300, damage: 38, armorPen: 0.70, rangeMod: 0.94, rpm: 600, mag: 20, reserve: 80, moveSpeed: 225, reloadSec: 3.07 },
  { id: 'galil', name: 'Galil AR', category: 'rifle', side: 'T', price: 1800, killAward: 300, damage: 30, armorPen: 0.775, rangeMod: 0.98, rpm: 666, mag: 35, reserve: 90, moveSpeed: 215, reloadSec: 3.03 },
  { id: 'famas', name: 'FAMAS', category: 'rifle', side: 'CT', price: 1950, killAward: 300, damage: 30, armorPen: 0.70, rangeMod: 0.96, rpm: 666, mag: 25, reserve: 90, moveSpeed: 220, reloadSec: 3.30 },
  { id: 'aug', name: 'AUG', category: 'rifle', side: 'CT', price: 3300, killAward: 300, damage: 28, armorPen: 0.90, rangeMod: 0.98, rpm: 600, mag: 30, reserve: 90, moveSpeed: 220, reloadSec: 3.77 },
  { id: 'sg553', name: 'SG 553', category: 'rifle', side: 'T', price: 3000, killAward: 300, damage: 30, armorPen: 1.00, rangeMod: 0.98, rpm: 545, mag: 30, reserve: 90, moveSpeed: 210, reloadSec: 2.77 },

  // Snipers
  { id: 'awp', name: 'AWP', category: 'sniper', side: 'Both', price: 4750, killAward: 100, damage: 115, armorPen: 0.975, rangeMod: 0.99, rpm: 41, mag: 5, reserve: 30, moveSpeed: 200, reloadSec: 3.67 },
  { id: 'ssg08', name: 'SSG 08', category: 'sniper', side: 'Both', price: 1700, killAward: 300, damage: 88, armorPen: 0.85, rangeMod: 0.98, rpm: 48, mag: 10, reserve: 90, moveSpeed: 230, reloadSec: 3.70 },
  { id: 'scar20', name: 'SCAR-20', category: 'sniper', side: 'CT', price: 5000, killAward: 300, damage: 80, armorPen: 0.825, rangeMod: 0.98, rpm: 240, mag: 20, reserve: 90, moveSpeed: 215, reloadSec: 3.07 },
  { id: 'g3sg1', name: 'G3SG1', category: 'sniper', side: 'T', price: 5000, killAward: 300, damage: 80, armorPen: 0.825, rangeMod: 0.98, rpm: 240, mag: 20, reserve: 90, moveSpeed: 215, reloadSec: 4.67 },

  // SMGs
  { id: 'mp9', name: 'MP9', category: 'smg', side: 'CT', price: 1250, killAward: 600, damage: 26, armorPen: 0.60, rangeMod: 0.87, rpm: 857, mag: 30, reserve: 120, moveSpeed: 240, reloadSec: 2.13 },
  { id: 'mac10', name: 'MAC-10', category: 'smg', side: 'T', price: 1050, killAward: 600, damage: 29, armorPen: 0.575, rangeMod: 0.80, rpm: 800, mag: 30, reserve: 100, moveSpeed: 240, reloadSec: 2.57 },
  { id: 'mp7', name: 'MP7', category: 'smg', side: 'Both', price: 1500, killAward: 600, damage: 29, armorPen: 0.625, rangeMod: 0.85, rpm: 750, mag: 30, reserve: 120, moveSpeed: 220, reloadSec: 3.13 },
  { id: 'mp5sd', name: 'MP5-SD', category: 'smg', side: 'Both', price: 1500, killAward: 600, damage: 27, armorPen: 0.625, rangeMod: 0.85, rpm: 750, mag: 30, reserve: 120, moveSpeed: 235, reloadSec: 2.97 },
  { id: 'ump45', name: 'UMP-45', category: 'smg', side: 'Both', price: 1200, killAward: 600, damage: 35, armorPen: 0.65, rangeMod: 0.75, rpm: 666, mag: 25, reserve: 100, moveSpeed: 230, reloadSec: 3.43 },
  { id: 'p90', name: 'P90', category: 'smg', side: 'Both', price: 2350, killAward: 300, damage: 26, armorPen: 0.69, rangeMod: 0.86, rpm: 857, mag: 50, reserve: 100, moveSpeed: 230, reloadSec: 3.37 },
  { id: 'bizon', name: 'PP-Bizon', category: 'smg', side: 'Both', price: 1400, killAward: 600, damage: 27, armorPen: 0.63, rangeMod: 0.80, rpm: 750, mag: 64, reserve: 120, moveSpeed: 240, reloadSec: 2.43 },

  // Pistols
  { id: 'usps', name: 'USP-S', category: 'pistol', side: 'CT', price: 200, killAward: 300, damage: 35, armorPen: 0.505, rangeMod: 0.91, rpm: 352, mag: 12, reserve: 24, moveSpeed: 240, reloadSec: 2.17 },
  { id: 'glock', name: 'Glock-18', category: 'pistol', side: 'T', price: 200, killAward: 300, damage: 30, armorPen: 0.47, rangeMod: 0.85, rpm: 400, mag: 20, reserve: 120, moveSpeed: 240, reloadSec: 2.27 },
  { id: 'p250', name: 'P250', category: 'pistol', side: 'Both', price: 300, killAward: 300, damage: 38, armorPen: 0.64, rangeMod: 0.85, rpm: 400, mag: 13, reserve: 26, moveSpeed: 240, reloadSec: 2.27 },
  { id: 'fiveseven', name: 'Five-SeveN', category: 'pistol', side: 'CT', price: 500, killAward: 300, damage: 32, armorPen: 0.9115, rangeMod: 0.81, rpm: 400, mag: 20, reserve: 100, moveSpeed: 240, reloadSec: 2.27 },
  { id: 'tec9', name: 'Tec-9', category: 'pistol', side: 'T', price: 500, killAward: 300, damage: 33, armorPen: 0.906, rangeMod: 0.79, rpm: 500, mag: 18, reserve: 90, moveSpeed: 240, reloadSec: 2.57 },
  { id: 'cz75', name: 'CZ75-Auto', category: 'pistol', side: 'Both', price: 500, killAward: 100, damage: 31, armorPen: 0.7765, rangeMod: 0.85, rpm: 600, mag: 12, reserve: 12, moveSpeed: 240, reloadSec: 2.73 },
  { id: 'deagle', name: 'Desert Eagle', category: 'pistol', side: 'Both', price: 700, killAward: 300, damage: 53, armorPen: 0.932, rangeMod: 0.81, rpm: 267, mag: 7, reserve: 35, moveSpeed: 230, reloadSec: 2.20 },
  { id: 'dualies', name: 'Dual Berettas', category: 'pistol', side: 'Both', price: 300, killAward: 300, damage: 38, armorPen: 0.575, rangeMod: 0.79, rpm: 500, mag: 30, reserve: 120, moveSpeed: 240, reloadSec: 3.77 },
  { id: 'revolver', name: 'R8 Revolver', category: 'pistol', side: 'Both', price: 600, killAward: 300, damage: 86, armorPen: 0.932, rangeMod: 0.94, rpm: 120, mag: 8, reserve: 8, moveSpeed: 220, reloadSec: 2.27 },

  // Heavy
  { id: 'xm1014', name: 'XM1014', category: 'heavy', side: 'Both', price: 2000, killAward: 900, damage: 120, armorPen: 0.80, rangeMod: 0.70, rpm: 171, mag: 7, reserve: 32, moveSpeed: 215, reloadSec: 2.80 },
  { id: 'mag7', name: 'MAG-7', category: 'heavy', side: 'CT', price: 1300, killAward: 900, damage: 240, armorPen: 0.75, rangeMod: 0.45, rpm: 71, mag: 5, reserve: 32, moveSpeed: 225, reloadSec: 2.47 },
  { id: 'nova', name: 'Nova', category: 'heavy', side: 'Both', price: 1050, killAward: 900, damage: 234, armorPen: 0.50, rangeMod: 0.70, rpm: 68, mag: 8, reserve: 32, moveSpeed: 220, reloadSec: 3.73 },
];

export const MR12_LOSS_BONUS = [1400, 1900, 2400, 2900, 3400];
export const MR12_WIN_ELIM = 3250;
export const MR12_WIN_BOMB = 3500;
export const MR12_BOMB_PLANT_BONUS = 800;

export const UNITS_PER_METER = 39.37;

export function calcWeaponHitboxStats(weapon, distanceMeters = 15, hasKevlar = true, hasHelmet = true) {
  const units = Math.max(0, Number(distanceMeters) || 0) * UNITS_PER_METER;
  const distFactor = Math.pow(weapon.rangeMod, units / 500);
  const raw = weapon.damage * distFactor;

  const head = Math.floor(raw * 4.0 * (hasHelmet ? weapon.armorPen : 1.0));
  const chest = Math.floor(raw * 1.0 * (hasKevlar ? weapon.armorPen : 1.0));
  const stomach = Math.floor(raw * 1.25 * (hasKevlar ? weapon.armorPen : 1.0));
  const legs = Math.floor(raw * 0.75); // Armor never reduces leg damage in CS2

  const stk = (dmg) => (dmg > 0 ? Math.ceil(100 / dmg) : 99);
  const ttk = (shots) => (shots <= 1 ? 0 : Math.round(((shots - 1) * 60000) / weapon.rpm));

  const headStk = stk(head);
  const chestStk = stk(chest);
  const stomachStk = stk(stomach);
  const legsStk = stk(legs);

  // Max 1-tap headshot distance vs helmet (in meters)
  const baseHeadHelm = weapon.damage * 4.0 * weapon.armorPen;
  let oneTapHelmetMeters = 0;
  if (baseHeadHelm >= 100 && weapon.rangeMod < 1) {
    const maxUnits = (500 * Math.log(100 / baseHeadHelm)) / Math.log(weapon.rangeMod);
    oneTapHelmetMeters = Math.max(0, Math.round((maxUnits / UNITS_PER_METER) * 10) / 10);
  } else if (baseHeadHelm >= 100) {
    oneTapHelmetMeters = 999;
  }

  return {
    head,
    chest,
    stomach,
    legs,
    headStk,
    chestStk,
    stomachStk,
    legsStk,
    headTtkMs: ttk(headStk),
    chestTtkMs: ttk(chestStk),
    stomachTtkMs: ttk(stomachStk),
    dpsChest: Math.round((chest * weapon.rpm) / 60),
    oneTapHelmetMeters,
  };
}
