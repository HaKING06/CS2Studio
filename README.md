<div align="center">

![CS2 Studio promotional banner](./public/assets/promo-banner.png)

# CS2 STUDIO `v0.18.0`

**The 100% Client-Side Counter-Strike 2 Competitive Suite — 1,820 Native 20-Language `1200×630` WebP Editorial Posters (22 Text-Free Master Artworks, True Mirrored Arabic RTL & Crisp CJK Typography, Open Graph & Google Image Sitemaps), 3D Spray Arena v2.0 (Real CC0 Tactical Audio, 3D Brass Shell Ejection, AWP 1×/2× Scope, Recoil Master Toggles & Live 2D Recoil Telemetry), 30-Weapon Hitbox Damage/TTK & MR12 Economy Studio, Aim Lab (Dust2 Reaction Test, A↔D Counter-Strafe & 30s Micro-Flick), 20-Language Universal `Ctrl+K` Search (20 Tools + 17 Guides + 515 Pros), Grouped Glass Navigation, Sensitivity/eDPI/PSA, Safe Source 2 Binds & Video Matrix, 8-Map Callouts & Live Radar, Trade-Up/Armory/Case Odds, 2027 Medal/Premier/SteamID, 20-Language Tournaments Archive, 59 Community Servers, Config Lab, Performance Check & Autoexec Exporter.**

[![Version](https://img.shields.io/badge/Version-0.18.0-f5a623?style=for-the-badge&logo=counter-strike&logoColor=white)](https://cs2studio.haking.tr)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](./LICENSE)
[![Build](https://img.shields.io/badge/Astro-Static%20MPA-0ea5e9?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build)
[![Cloudflare Pages](https://img.shields.io/badge/Deploy-Cloudflare%20Pages-f38020?style=for-the-badge&logo=cloudflarepages&logoColor=white)](https://pages.cloudflare.com)
[![Buy Me A Coffee](https://img.shields.io/badge/Support-Buy%20Me%20A%20Coffee-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/haking)

🌐 **Live Production**: [https://cs2studio.haking.tr](https://cs2studio.haking.tr) • 📧 **Support**: `cs2studio@haking.tr`

</div>

---

## Core Modules

CS2 Studio runs entirely on static edge HTML + client-side browser storage (`localStorage`) with **zero database or login walls**:

| Route | Module | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Command Dashboard** | Live Obsidian hub with grouped 5-category navigation + 20-language Universal `Ctrl+K` Search (20 tools + 17 guides + 515 pros), Tournaments Archive & Singapore 2026 final results card |
| `/spray-arena` | **3D Dust2 Spray Arena v2.0** | Real CC0 tactical weapon/reload/bolt/brass/headshot/footstep audio, pooled 3D ejected brass shells, AWP `1×/2×` right-click scope, Crouch spread reduction, `0.5×` Slow-Mo / Infinite Ammo / No-Spread / Strafing Target toggles & Live 2D Spray Telemetry analyzer |
| `/weapons` | **Weapons Ballistics, TTK & MR12 Economy** | Side-by-side comparison for all 30 CS2 weapons with exact hitbox damage (`4×/1×/1.25×/0.75×`), distance falloff, armor/helmet penetration, 1-tap range, TTK (ms) & MR12 Loss-Bonus 5-player Squad Buy Planner |
| `/aim-test` | **Aim Lab: Dust2 Reaction, Counter-Strafe & Flick** | 5-trial Dust2 Mid-Doors AWP reaction test (`ms`), exact CS2 `A↔D` counter-strafe physics trainer (`<73 u/s` cutoff, stop-to-shot `ms` & `S/A/B/C` grade), and 30s custom-crosshair micro-flick warmup |
| `/sensitivity` | **Sensitivity, eDPI & Pro Matcher** | Exact yaw converter across 8 FPS games (`Valorant`, `Apex`, `OW2`, `COD`, `R6`, `Fortnite`, `PUBG`), `cm/360°`, live 534-pro eDPI matcher & 7-step PSA finder |
| `/binds` | **Gameplay Bind Wizard & Video Matrix** | 9 VAC-safe Source 2 binds with live key capture, duplicate warning & `binds.cfg` export + 3-tier Pro Video Settings FPS Matrix |
| `/callouts` | **Map Callouts Atlas & Live Radar** | 8 competitive maps × 15 callouts (`120` total) with interactive SVG tactical maps, Quiz streak mode & live `cl_radar_*` customizer (`radar.cfg`) |
| `/trade-up` | **Trade-Up Float, Armory & Case Odds** | Exact Valve formula for 10-skin & 5-Covert Knife/Gloves trade-ups, outcome-weighted odds, FN reverse solver, 1–5 Armory Pass XP planner & official case drop odds |
| `/calculators` | **2027 Medal XP, Premier & SteamID** | Jan 1, 2027 Service Medal Tiers 1–6 weekly multiplier calculator, Premier color tiers (`0–30,000+`) & offline 64-bit BigInt SteamID64/3/2/AccountID converter |
| `/tournaments` | **CS2 & CS:GO Tournaments Archive** | All 25 official Valve Majors (2013–2026) + 2020 RMR Sticker event in 20 languages: original ticket cards, verified-data filters (`Major`, `Sticker capsule`, `Pick’Em`, `Viewer Pass`, year & search), shareable filter URLs, stage-by-stage match history, match-proven eliminations & primary-source Valve verification |
| `/servers` | **CS2 Community Servers & Empty Map Builder** | 59 source-verified global, regional & country-specific servers across 7 categories (`Aim/DM`, `Retake/Scrim`, `1v1/AWP`, `Surf/KZ/Bhop`, `Specialty ZE/JB/HNS`, `Skin Inspect *.epidemic.gg`, `9` Steam Workshop maps), 10 regional filters, added/verified dates, `cs2studio@haking.tr` broken-server reporting, and interactive 11-map empty free-roam command & `.cfg` builder |
| `/about` | **About, Privacy, Cookies & Support (20 Languages)** | Independent solo-developer mission, transparent `localStorage` & Cookies table with live browser storage inspector/reset, and dual Support options (Buy Me a Coffee + Steam Trade Offer) |
| `/singapore-major` | **PGL Major Singapore 2026 (Completed Archive)** | Permanently archived official results (Champion: FURIA 3–1 Natus Vincere, 3rd: G2 Esports 2–1 THE ONE), full Playoffs & Stages 1–3 Swiss match history, verified Major Shop items, read-only "My Saved Picks" viewer for existing browser records, zero live polling |
| `/crosshair` | **CS2 Crosshair Generator (Oct 2026)** | Powered by `@setposgg/cs2-crosshair` + `csgo-sharecode` (`CS...` Oct 2026 pixel codes & legacy `CSGO-...`), **Dynamic Quad / Static Square / Half-Outline / Grenade Lineup Reticle**, 11 CS2 1080p map backdrops (`de_cache` included), 515 source-verified Pro Profiles (642 unique archive players, 1,204 multi-era records), full paginated Directory (`/crosshair/players/`) & Side-by-Side Crosshair Compare (`/crosshair/compare/`) |
| `/viewmodel` | **Live Viewmodel Simulator** | Real-time FOV and `offset_x` / `offset_y` / `offset_z` controls rendered in 3D on Dust2 Long A with Desktop / Couch / Classic presets |
| `/buy-binds` | **Visual Buy Binds Studio** | Full mechanical keyboard layout with SortableJS drag-and-drop & Pro Numpad / F-Key presets |
| `/commands` | **Console Commands Library** | 88+ Source 2 1v1, smoke practice, HUD telemetry & chicken console commands with screen-only vs server scope tags |
| `/performance-check` | **Performance & Telemetry Check** | 100% client-side FPS, frame-time, ping & `0%+` packet-loss analyzer with Steam Telemetry HUD (`0`/`1`/`2`) commands, Before/After table & localized support summary |
| `/config-lab` | **CS2 Config Lab** | 100% local plain-text `.cfg` inspector for duplicate settings, shadowed binds, redefined aliases, unclosed quotes & verified removed CS:GO lines with per-line Accept/Undo & exact export |
| `/chickens` | **CS2 Chicken Update Guide** | Prime Weekly Care Package 2-slot Egg & Feed mechanics, Food Expiration console check & 34 breed renders |
| `/articles` | **CS2 Guides & News** | 14 dedicated CS2 tutorials & patch breakdowns across all 20 languages (including Dec 16, 2026 Update / 2027 Service Medal & CS2 Servers guide) with direct tool links |
| `/autoexec` | **Autoexec.cfg Exporter** | Compiles crosshair, viewmodel, buy binds, sensitivity, FPS tweaks, telemetry, radar & competitive audio into downloadable `autoexec.cfg` |

---

## Localized SEO Static MPA Architecture

- **12,537 Static HTML Pages** (`12,516` canonical indexed pages in `/sitemap.xml` across `24` sub-sitemaps including `/sitemaps/tournaments.xml` + `21` `noindex, follow` Side-by-Side Crosshair Compare routes) generated ahead of time (`output: 'static'`) across the default English root and 20 language prefixes (`/en/`, `/tr/`, `/ru/`, `/de/`, `/pt/`, `/es/`, `/pl/`, `/fr/`, `/zh/`, `/uk/`, `/sv/`, `/da/`, `/fi/`, `/nl/`, `/it/`, `/ja/`, `/ko/`, `/ar/`, `/cs/`, `/ro/`).
- Full `<link rel="canonical">`, `21` `<link rel="alternate" hreflang="...">` entries, **Open Graph / Twitter Card** banners (`1200x630`), **Schema.org `SoftwareApplication` JSON-LD**, `robots.txt`, and multi-lingual `sitemap.xml` on every build.

---

## Local Development

### Prerequisites
- **Node.js 20+** and **npm**

```bash
# Install dependencies
npm install

# Start Astro development server (http://localhost:4321)
npm run dev

# Build static MPA bundle (outputs cleanly to ./dist/)
npm run build

# Preview production dist/ locally
npm run preview
```

> **Note on Custom 3D Models**: All 10 Source 2 weapon `.glb` files and `de_dust2_slice.glb` live in `./public/models/`. You can also drag-and-drop any `.glb` directly onto the 3D viewport in `/spray-arena` or `/viewmodel` for instant local preview.

---

## Deploying to Cloudflare Pages

All static assets—including `./public/models/de_dust2_slice.glb` (`12.82 MB`)—stay well below Cloudflare Pages' 25 MiB single-file ceiling:

1. Push this repository to GitHub.
2. Open **Cloudflare Dashboard → Workers & Pages → Create Application → Pages → Connect to Git**.
3. Configure build settings:
   - **Framework preset**: `Astro`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Attach your custom domain (`cs2studio.haking.tr`) under **Custom domains**.

---

## Support & License

- **Maintainer**: **Halit Güneş** (`CS2 Studio`)
- **Contact / Bug Reports**: `cs2studio@haking.tr`
- **Support Development**: [buymeacoffee.com/haking](https://www.buymeacoffee.com/haking)
- **License**: Released under the [MIT License](./LICENSE). See [`public/models/THIRD_PARTY_NOTICES.md`](./public/models/THIRD_PARTY_NOTICES.md) for 3D mesh and recoil table attributions.
