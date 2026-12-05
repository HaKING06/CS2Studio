/**
 * Real HD 1080p CS2 in-game Panorama screenshots used for visual map preview
 * and automatic WebGL fallback — including Season 5 Active Duty de_cache.
 */
export const CS2_MAP_BACKDROPS = [
  { id: 'img-dust2-site', label: 'Dust2 · A Site (Active)', map: 'de_dust2', src: '/assets/maps/de_dust2_site.webp' },
  { id: 'img-dust2-long', label: 'Dust2 · T Alley (Active)', map: 'de_dust2', src: '/assets/maps/de_dust2_long.webp' },
  { id: 'img-cache-mid', label: 'Cache · A / Mid (2026 Active)', map: 'de_cache', src: '/assets/maps/de_cache_mid.webp' },
  { id: 'img-mirage-a', label: 'Mirage · A Site (Active)', map: 'de_mirage', src: '/assets/maps/de_mirage_mid.webp' },
  { id: 'img-mirage-b', label: 'Mirage · B Apps (Active)', map: 'de_mirage', src: '/assets/maps/de_mirage_a.webp' },
  { id: 'img-inferno', label: 'Inferno · B Site (Active)', map: 'de_inferno', src: '/assets/maps/de_inferno_mid.webp' },
  { id: 'img-nuke', label: 'Nuke · Yard (Active)', map: 'de_nuke', src: '/assets/maps/de_nuke_yard.webp' },
  { id: 'img-ancient', label: 'Ancient · Mid (Active)', map: 'de_ancient', src: '/assets/maps/de_ancient_mid.webp' },
  { id: 'img-anubis', label: 'Anubis · Mid (Active)', map: 'de_anubis', src: '/assets/maps/de_anubis_mid.webp' },
  { id: 'img-overpass', label: 'Overpass · A Site', map: 'de_overpass', src: '/assets/maps/de_overpass_a.webp' },
  { id: 'img-train', label: 'Train · Yard', map: 'de_train', src: '/assets/maps/de_train_yard.webp' },
];

export const DEFAULT_FALLBACK_BACKDROP = CS2_MAP_BACKDROPS[0].src;
