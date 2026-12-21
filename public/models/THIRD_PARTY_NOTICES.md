# Third-Party Assets & Libraries

## 3D Dust2 Map Slice (`public/models/de_dust2_slice.glb`) & Ejected Brass Shell Physics
Authentic Dust2 A-site & Long corridor GLB environment mesh and pooled instanced brass shell casing ejection system:
- **Source**: `StarKnightt/counter-strike-in-browser` (`public/models/dust2_a.webp.glb`, `src/fx/Shells.js`) — MIT License, Copyright (c) 2026 StarKnightt.
- **Textures**: Baked Poly Haven CC0 WebP PBR maps (`diff`, `nor`, `rough`) optimized for <25 MiB Cloudflare Pages static delivery.

## Tactical Range Audio Bank (`public/audio/*.ogg`)
28 real-world tactical gunshot, distant echo, reload Foley, bolt-action cycling, brass shell drop, bullet impact, ricochet, headshot, and concrete footstep recordings (290.8 KB total):
- **License**: **CC0 1.0 Universal (Public Domain)** via Freesound contributors, sliced and normalized from `StarKnightt/counter-strike-in-browser/public/audio/`:
  - Rifle & Distant Shots (`ak47_fire.ogg`, `ak47_distant_a/b.ogg`): ninebilly (`freesound.org/s/520934/`), serøutōnin--deprivəd (`freesound.org/s/855654/`), SuperPhat (`freesound.org/s/404560/`), morganpurkis (`freesound.org/s/384717/`, `384715/`) — CC0.
  - Rifle Reload Sequence (`ak47_reload_1..3.ogg`): serøutōnin--deprivəd (`freesound.org/s/674742/`) — CC0.
  - Sniper Shot & Bolt Cycle (`awp_fire.ogg`, `awp_bolt_1..2.ogg`): qubodup (`freesound.org/s/816114/`), SuperPhat (`freesound.org/s/514228/`), Zott820 (`freesound.org/s/370345/`) — CC0.
  - Brass Shell Drops (`brass_1..5.ogg`): GrayJoy (`freesound.org/s/210102/`) — CC0.
  - Headshot, Flesh & Concrete Impacts / Ricochets (`headshot.ogg`, `impact_flesh_1..3.ogg`, `impact_concrete_1..4.ogg`, `ricochet_1..2.ogg`): MadPanCake (`660769`), Pablobd (`511194`), u1769092 (`423301`), pushkin (`144444`), modusmogulus (`789388`), aust_paul (`30932`) — CC0.
  - Concrete Footsteps (`step_concrete_1..4.ogg`): florianreichelt (`freesound.org/s/459964/`) — CC0.

## 3D CS2 Weapon Models (`public/models/*.glb`)
Realistic Source 2 Counter-Strike 2 `.glb` weapon meshes (`ak47.glb`, `awp.glb`, `deagle.glb`, `famas.glb`, `galil.glb`, `glock.glb`, `m4a1s.glb`, `m4a4.glb`, `mp9.glb`, `usps.glb`):
- **Source**: `LielXD/CS2-WeaponPaints-Website` (`src/[models]/`) — MIT License, Copyright (c) 2024 LielXD.
- **Note**: Each GLB retains only Valve's HD/legacy geometry layers; CS2 Studio strips the legacy node at load time and renders the HD mesh (`body_hd`).

## CS2 Recoil Pattern Matrices
- Derived from Artanis-RCS (`MIT License`) Counter-Strike 2 weapon recoil impulse tables (`dx`, `dy`, `delayMs`, `cumX`, `cumY`).

## Esports Pro Crosshair Database & Avatars (`/src/data/proCrosshairs.json`, `/public/assets/avatars/`)
- **Source**: `AntonyPerez0/cs2-pro-configs` — MIT License, Copyright (c) 2026 AntonyPerez0 (`data/index.json`, `data/crosshair.json`, `data/classic.json`, `data/top10.json`, `data/avatars/`).
- Freely licensed fallback portraits in `/public/assets/avatars/free/` retain their respective Creative Commons (CC0 / CC BY / CC BY-SA) credits from Wikimedia Commons / Flickr.

## Real 1080p CS2 Map Screenshots (`public/assets/maps/*.webp`)
- Authentic Counter-Strike 2 Panorama 1080p in-game map captures (Dust2, Mirage, Inferno, Nuke, Ancient, Anubis, Overpass, Train) owned by Valve Corporation, displayed purely as non-commercial interactive crosshair testing backdrops and WebGL fallback imagery.

## Weapon UI Silhouettes (`public/assets/weapons/*.svg`)
- Used strictly for Buy Binds keyboard tiles and weapon selection badges.

## Official Valve CS2 / CS:GO Tournament Coins, Trophies, Emblems & Era Team Stickers (`public/assets/tournaments/`, `public/assets/major/`, `public/assets/teams/`)
- Authentic Counter-Strike: Global Offensive & Counter-Strike 2 in-game Event Coins, Pick’Em Trophies, Championship Trophies, Event Emblem Stickers, 2020 RMR Sticker Capsule, and edition-specific Team Stickers owned by Valve Corporation (`Steam Economy CDN` / `CS2 Panorama`, cataloged via MIT-licensed `ByMykel/CSGO-API` and `ByMykel/counter-strike-image-tracker`).
- Optimized locally as WebP/SVG assets and displayed strictly on a non-commercial community archive basis under Valve’s Steam Subscriber Agreement Fan Content guidelines (CS2 Studio is an independent, non-commercial fan project with zero ads, paywalls, or resale, and is not affiliated with or endorsed by Valve Corporation). Every individual asset’s source URL and usage basis is recorded in `src/data/tournaments/*.json`.
