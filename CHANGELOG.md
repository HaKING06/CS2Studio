# Changelog

## 0.18.0

- **20-Language Editorial Poster System (`1,820` Native `1200×630` WebP Posters + `12` Text-Free Master Artworks, `scripts/build_localized_posters.py`, `src/utils/posterPaths.js`):**
  - Generated `12` new text-free `16:9` CS2Studio master artworks via Nano Banana (`home`, `spray-arena`, `weapons`, `sensitivity`, `binds`, `trade-up`, `calculators`, `servers`, `commands`, `performance`, `chickens`, `about`), combined with `10` existing clean CS2Studio editorial/tournament/map masters (`22` total, stored in `public/assets/posters/masters/*.webp`).
  - Built a headless Chromium + Pillow multi-worker localized poster pipeline rendering crisp `1200×630` WebP (`quality=80`, avg `~37.6 KB`) posters across all `20` languages with native typography (`DM Sans`, `Segoe UI`, `Yu Gothic UI` JA, `Microsoft YaHei UI` ZH, `Malgun Gothic` KO), true horizontally mirrored Arabic RTL layouts (`dir="rtl"`, `scaleX(-1)` backgrounds + flipped scrims), contextual SVG pro reticles, Aim Lab optical scopes, and verified Valve Major Diamond Coin / Singapore Lion crests:
    - `24` core & crosshair sub-pages × `20` languages = `480` posters (`core-*.webp`)
    - `17` editorial guides × `20` languages = `340` posters (`art-*.webp`)
    - `25` historical Valve Majors/RMR × `20` languages = `500` posters (`tourn-*.webp`)
    - Top `25` most-searched verified pro profiles (`donk`, `ZywOo`, `m0NESY`, `NiKo`, `s1mple`, `XANTARES`, `ropz`, `molodoy`, `Techno4K`, `rain`, `FalleN`, `KSCERATO`, `b1t`, `sh1ro`, `jL`, `device`, `karrigan`, `frozen`, `EliGE`, `Twistzz`, `woxic`, `Wicadia`, `Calyx`, `blameF`, `electroNic`) × `20` languages = `500` posters (`pro-*.webp`; remaining `490` verified pro profiles keep their data-driven `/assets/editorial/players/{slug}-og.webp` covers).
- **Open Graph, Twitter Cards, Structured Data & Visible Article Covers (`BaseLayout.astro`, `ArticlesWidget.astro`, `ArticleDetailWidget.astro`, `articlesData.js`, `proCrosshairArticles.js`):**
  - Wired every single page across all `20` languages to its matching localized `1200×630` WebP poster in `og:image`, `og:image:type="image/webp"`, `og:image:alt`, `twitter:image`, `twitter:image:alt`, and JSON-LD (`SoftwareApplication`, `TechArticle`, `Article`, `SportsEvent`).
  - Updated `/articles/` hub cards and individual editorial guide hero visuals to display uncropped `aspect-[1200/630]` localized posters while preserving the official Valve Chicken Egg / Catalana / Feed sprite trio on the Rush Hour chicken guide.
- **Full Google Image Sitemaps Coverage (`core.xml.ts`, `articles.xml.ts`, `tournaments.xml.ts`, `players-[lang].xml.ts`, `players-root.xml.ts`):**
  - Upgraded all `24` sub-sitemaps so every core page (`441`), paginated player directory page (`336`), editorial guide (`357`), tournament hub & historical Major (`546`), and top pro profile emits its own native-language `<image:image><image:loc>` poster URL while keeping `dist/` safely below Cloudflare Workers' `20,000`-file limit.

## 0.17.0

- **3D Spray Arena v2.0 — Real Tactical CC0 Audio, 3D Shell Ejection, Authentic AWP Scope & Live 2D Recoil Telemetry (`SprayArenaWidget.astro`, `sprayArena.js`, `arenaAudioEngine.js`, `sprayArenaV2I18n.js`, `public/audio/*.ogg`):**
  - Integrated `28` verified CC0 1.0 Public Domain `.ogg` weapon/reload/bolt/brass/headshot/flesh/concrete/ricochet/footstep recordings routed through a Web Audio `DynamicsCompressorNode` with per-weapon caliber EQ & outdoor acoustic tail shaping across all `16` arena weapons (attributed in `public/models/THIRD_PARTY_NOTICES.md`).
  - Added pooled 3D ejected brass shell casings (`InstancedMesh`, gravity `15.24 m/s²`, floor bounce + stereo brass-drop audio), concrete dust impact puffs, dynamic FOV micro-kick, authentic right-click **AWP `1×/2×` sniper scope** (auto-unscoping on shot/bolt cycle), **Crouch (`Ctrl`/`C`)** eye-drop & `25%` tighter spread, **Recoil Master Pro modifiers** (`0.5×` Bullet Time Slow-Mo, `Infinite Ammo`, `No Spread`, `Strafing Target` with target-attached bullet decals), inline CS2 sensitivity sync, SFX volume slider, emerald/amber Ghosthair tracking feedback, and a **Live 2D Spray Telemetry & Recoil Analyzer** (`Control Score`, `First 10 Shots`, `Avg Drift cm`, `Best Burst`, localized coaching tips) across all `20` languages with zero hardcoded English HUD labels.
- **CS2 Weapons Ballistics, Hitbox Damage/TTK & MR12 Economy Studio (`/weapons/` & `/[lang]/weapons/`):**
  - Built a side-by-side ballistics studio for all `30` competitive CS2 weapons using Valve's exact Source 2 hitbox multipliers (`Head 4.0×`, `Chest/Arms 1.0×`, `Stomach 1.25×`, `Legs 0.75×` unarmored), distance drop-off (`0–60m`), Kevlar/Helmet penetration, `STK` & `TTK (ms)`, 1-tap helmet range, Helmet tactical advice, filterable 30-weapon live ballistics table, and an **MR12 Loss-Bonus (`$1,400–$3,400`, `+$800` T bomb plant) & 5-Player Squad Economy Buy Planner** in all `20` languages (`FAQPage` JSON-LD included).
- **CS2 Aim Lab: Dust2 Mid-Doors Reaction, Counter-Strafe `A↔D` Trainer & 30s Micro-Flick (`/aim-test/` & `/[lang]/aim-test/`):**
  - Added a 3-mode browser warmup suite in all `20` languages: 5-trial **Dust2 Double-Doors AWP Reaction Test** (`ms` + pro/FACEIT/Premier benchmarks), exact Source 2 **`A↔D` Counter-Strafe Velocity & Timing Trainer** (`215 u/s` AK-47 physics, `<73 u/s` accurate cutoff, real-time velocity timeline graph, stop-to-shot `ms`, `S/A/B/C` grades), and **30-second Micro-Flick Warmup** blitting the player's own saved CS2 Studio crosshair (`FAQPage` JSON-LD included).
- **20-Language Universal `Ctrl+K` Quick Search Upgrade (`QuickSearchModal.astro`, `navV017I18n.js`):**
  - Added Unicode NFD diacritic stripping, Turkish `İ/ı`, Polish `ł`, and Arabic alef/hamza/tashkeel normalization, multi-token matching, native 20-language keyword synonyms for all `20` CS2 Studio tools, live search across all `17` localized editorial guides, lazy-loaded live search across all `515` verified pro player profiles (`/data/pro-directory-index.json`), and keyboard `ArrowUp`/`ArrowDown`/`Enter` navigation.
- **Technical SEO & Sitemap Growth:** Added `+42` new canonical URLs (`2 × 21`) to `/sitemaps/core.xml` with `<lastmod>2026-12-21</lastmod>`, reaching **`12,537`** static HTML pages (`12,516` unique canonical URLs across `24` sub-sitemaps, `dist/` safely under Cloudflare's `20,000`-file limit).

## 0.16.0

- **Aesthetic 5-Group Glass Header Redesign, Categorized Mobile Drawer & `Ctrl+K` Quick Search (`BaseLayout.astro`, `QuickSearchModal.astro`, `navV016I18n.js`):**
  - Replaced the crowded 13-link single-row navbar with a clean, spacious 5-group top bar (`Home`, `Aim & Config`, `Maps & Servers`, `Calculators`, `Esports & Guides`) featuring glassmorphic dropdown panels (with subtitles & icons, hover + click + Escape + RTL `start-0`/`end-0` alignment), a categorized `<lg` mobile drawer (`#cs2-mobile-drawer`), and a 100% client-side **`Ctrl+K` / `⌘K` Quick Search** palette indexing all 18 CS2Studio tools and 12 verified pro player shortcuts across all `20` languages (zero English fallback).
- **Sensitivity, eDPI, `cm/360°`, Cross-Game Converter, 534 Pro Matcher & 7-Step PSA Finder (`/sensitivity/` & `/[lang]/sensitivity/`):**
  - Built an exact-yaw converter covering `8` FPS titles (`CS2`, `Valorant`, `Apex Legends`, `Overwatch 2`, `Call of Duty`, `Rainbow Six Siege`, `Fortnite`, `PUBG`), live nearest-neighbor matching against `534` verified pro mouse records from `proPlayersMeta.json`, an interactive 7-step PSA convergence finder, dot/comma decimal parsing, and 1-click Save to Autoexec.
- **Safe Source 2 Gameplay Bind Wizard & Competitive Video FPS Matrix (`/binds/` & `/[lang]/binds/`):**
  - Added `9` VAC-safe Source 2 binds (Smoke Lineup Crosshair, 1-Key Radar Zoom, Clutch Voice Mute, Scroll Wheel Jump, Quick C4 Drop, Switch Hands, AWP Quick-Switch, Footstep Volume Boost, Practice Trio) with custom key capture, duplicate-key warnings, downloadable `binds.cfg`, Autoexec integration, clean Source 2 launch options, and a 3-tier competitive video settings comparison (`Esports Max FPS`, `Balanced Pro`, `High Clarity`).
- **Interactive 8-Map Callouts Atlas, Quiz & Live Radar Customizer (`/callouts/` & `/[lang]/callouts/`):**
  - Built crisp vector tactical radar maps for `8` competitive maps (`Mirage`, `Dust II`, `Inferno`, `Ancient`, `Anubis`, `Nuke`, `Train`, `Cache`) with `120` clickable callouts (`15`/map), zone filters, tactical role inspector, streak-tracked Callout Quiz mode, crawlable SSR index, and a live interactive SVG radar customizer (`cl_radar_scale`, `cl_hud_radar_scale`, `cl_radar_always_centered`, `cl_radar_rotate`, `cl_radar_icon_scale_min`) with `radar.cfg` & Autoexec export.
- **Trade-Up Contract Float Calculator, Armory Pass XP & Official Case Drop Odds (`/trade-up/` & `/[lang]/trade-up/`):**
  - Implemented Valve's exact float formula (`Avg × (Max − Min) + Min`) for both **10-skin standard** and **5-Covert Knife/Gloves** contracts, exact collection ticket weighting (`inputs × pool`), wear tier badges, reverse max average input float solver, `1–5` simultaneous Armory Pass XP/matches/redemption calculator, and official Valve/Perfect World case drop odds with a `1–1,000` cumulative probability calculator.
- **2027 Service Medal XP Calculator, Premier Color Tiers & Offline BigInt SteamID Converter (`/calculators/` & `/[lang]/calculators/`):**
  - Added the January 1, 2027 Service Medal Tiers 1–6 weekly multiplier calculator (`4×/2×/1×/0.175×`), interactive Premier Rating color bracket explorer (`0–30,000+` + Season 5 Jan 11 25-win reminder), and a 100% browser-local 64-bit BigInt `SteamID64 ↔ SteamID3 ↔ SteamID2 ↔ AccountID / Trade URL` converter with zero API key.
- **Technical SEO & Sitemap Growth:** Added `+105` new canonical URLs (`5 × 21`) to `/sitemaps/core.xml` with `<lastmod>2026-12-20</lastmod>`, reaching **`12,495`** static HTML pages (`12,474` unique canonical URLs across `24` sub-sitemaps, `dist/` safely under Cloudflare's `20,000`-file limit).

## 0.15.0

- **Massive Multi-Country & Specialty CS2 Servers Expansion (`23` → `59` Verified Entries across 20 Languages):**
  - Expanded `/servers/` (`src/data/cs2Servers.js`, `src/utils/serversI18nExtended.js`) with `36` new verified global, country-specific, and specialty CS2 networks across `7` categories (adding **Specialty & ZE/JB**) and `10` granular regional filters (`Global`, `EU`, `TR`, `West/Central EU`, `Nordics`, `CIS/Eastern EU`, `Americas/BR/LATAM`, `Asia & Oceania`, `MENA`, `Offline 0 Ping`): Refrag.gg, Gamers Club (BR/LATAM), Esplay (Nordics), BrutalCS Nordic, FASTCUP (CIS), 5EPlay & B5CSGO (CN/Asia), FACEIT Hubs, PopFlash, DatHost, RunAway TR Retake/AWP/ZE/JB, CS2TR.org, KSF Clan Surf, XPLAY Surf/Skins, GhostCap Gaming (SEA/OCE), GFLClan ZE, UNLOZE ZE, NiDE.GG, Mapeadores ZE, ZeddY^ SEA, CS2Browser.net, UPKK Asia, GS4u EU, CSBoost EU, GameTracker.ro, MENA/Gulf routing, CYBERSHOKE Skins, plus `3` new Steam Workshop training/movement maps (`crashz’ Viewmodel Generator 3070284069`, `Movement Hub 3355497176`, `surf_utopia NJV 3070544749`).
  - Added visible **Added / Verified dates** (`addedAt` / `verifiedAt`) and subtle per-card + directory-wide **"Not working? Report"** links (`mailto:cs2studio@haking.tr` with prefilled server context) in all `20` languages.
- **20-Language "Support" ("Destek Ol") Dual-Option Modal & Standalone "About & Cookies" Page (`/about/` & `/[lang]/about/`):**
  - Replaced the top-right coffee link with an accessible 20-language **Support (`♥ Destek Ol`)** button opening `SupportModal.astro` with warm solo-developer copy and two support paths: **Buy Me a Coffee** (`buymeacoffee.com/haking`) and **Steam Trade Offer** (`partner=1800489426`).
  - Launched `/about/` & `/[lang]/about/` (`AboutCookiesWidget.astro`, `supportAboutI18n.js`) covering why CS2 Studio exists, transparent `localStorage` & Cookies explanations (`cs2_lang`, `cs2studio_state_v1`, `cs2studio_singapore2026_v1`), strict zero-upload / zero-ad-tracker privacy guarantees, a live local-storage inspector & safe reset control, dual support cards, and contact (`cs2studio@haking.tr`).
- **Pro Crosshair & Peripherals Archive Upgrade (`507` → `515` Verified Profiles, `536` Full Peripherals/Gear Snapshots):**
  - Upgraded `scripts/sync_pro_crosshairs.mjs` to fix Liquipedia title overrides (`rain`, `bLitz`, `MATYS`, `snow`, `aliStair`, `KaiR0N-`), add newly verified 2025–2026 pros (`Techno4K` EWC 2025 MVP, `xKacpersky`), compute exact Source-engine **`cm / 360°`** (`0.022 yaw`) + **Raw Input** + **Windows Sensitivity** (`534` pros), and extract dated **Peripherals & Pro Gear** snapshots (`Mouse`, `Mousepad`, `Monitor`, `Keyboard`, `Headset`, `Earphones / IEM` for `536` pros) localized in all `20` languages (`proGearI18n.js`).
- **3 New 20-Language Troubleshooting Guides Solving Top CS2 Search Problems (`14` → `17` Editorial Articles/Lang):**
  - `/articles/cs2-packet-loss-jitter-micro-stutter-fps-fix/` — Steam Telemetry HUD, NIC Ethernet power-saving fixes, `cl_net_buffer_ticks`, and frametime vs network diagnosis.
  - `/articles/cs2-vac-unable-to-verify-mic-autoexec-fix/` — VAC session verification (`bcdedit` & integrity), Steam/Windows mic fix, and `autoexec.cfg` / launch option myths.
  - `/articles/cs2-4-3-stretched-black-bars-nvidia-amd-fix/` — NVIDIA Control Panel & AMD Adrenalin 4:3 stretched setup + why pros keep `m_yaw 0.022`.

## 0.14.0

- **Launch 20-Language CS2 Community Servers & Empty-Map Free-Roam Hub (`/servers/` & `/[lang]/servers/`):**
  - Added `23` source-verified entries across `6` filterable categories (`Aim & DM`, `Retake & Scrim`, `1v1 & AWP`, `Surf, KZ & Bhop`, `Skin Inspect`, `Steam Workshop · 0 Ping`) and region/search filters persisted in shareable query URLs (`?cat=&region=&q=`, excluded from sitemaps), covering CYBERSHOKE, WarmupServer, XPLAY.GG, BrutalCS, PRACC, SurfHeaven, CS2KZ (with one-click KZ checkpoint binds), Epidemic.gg / CS2Inspects (all `8` official map subdomains `mirage.epidemic.gg`–`vertigo.epidemic.gg`), RunAway TR, XION TR, AXI-S TR, ASGARD TR, and `6` verified CS2 Steam Workshop training IDs (`3070244462` Aim Botz, `3070389038` CSStats, `3100869952` Recoil Master, `3070758981` Fast Aim/Reflex, `3070715607` Yprac Hub, `3070193546` crashz’ Crosshair v4).
  - Built an interactive **Empty-Map Free-Roam & Practice Connect Code Builder** covering `11` CS2 maps (including `de_cache` and Winter `de_cbble` Cobblestone), `3` instant presets (`Empty Free-Roam`, `Smoke & Utility`, `Clean HUD / Screenshot`), custom toggles, one-click clipboard copy, downloadable `freeroam_<map>.cfg`, and direct online Epidemic skin-inspect command shortcuts.
  - Added a beginner-to-pro **4-Step How-to-Connect & VAC Safety Guide** (`HowTo` + `FAQPage` + `BreadcrumbList` JSON-LD across all 20 languages including Arabic RTL), added `Servers` to desktop/mobile navigation (zero `1280px` overflow across all 20 languages), Home quick workflows, and Commands cross-links.
- **Publish 2 New 20-Language Standalone SEO Articles Based on Last-7-Days CS2 Search Trends (Dec 13–20, 2026):**
  - `/articles/cs2-community-servers-empty-map-connect-guide/` (`2026-12-20`) — full community server, Workshop ID & empty-map connect guide across all `20` languages (`+21` indexed pages).
  - `/articles/cs2-dec-2026-update-2027-service-medal-furia-stickers/` (`2026-12-16`) — official December 16, 2026 patch coverage (FURIA Singapore Champions Autographs & `75%` Major Shop sticker sale, `2027` Service Medal `6` color tiers unlocking Jan 1, 2027, Cache/Mirage/Inferno bug fixes, and Premier Season 5 Jan 11 deadline) across all `20` languages (`+21` indexed pages), plus refreshed `newsFeed` tickers in all `20` locales.
- **Technical SEO & Sitemap Expansion:** Static pages increased from `12,054` → **`12,117`** (`12,096` unique canonical URLs across `24` sub-sitemaps: `core.xml` `+21` with `<lastmod>2026-12-20</lastmod>` for `/servers/`, `articles.xml` `+42` = `294` editorial article URLs).

## 0.13.1

- **Restore Original 6-Column PGL Swiss Tree & Connected Playoffs Bracket Across All Suitable Tournaments (`SwissTreeBracket.astro`, `PlayoffsTreeBracket.astro`, `GslGroupsBoard.astro`, `tournamentTreeConnectors.js`):**
  - Restored the horizontal 6-column PGL Swiss progression tree (`0–0`..`2–2` score pools, orthogonal pool-flow SVG connectors strictly between verified score pools, crimson `QUALIFIED 3–0 / 3–1 / 3–2` and slate `ELIMINATED 0–3 / 1–3 / 2–3` outcome cards, era team logos + short tags + scores) across **PGL Major Singapore 2026** and all **18 Swiss Majors** (`34` Swiss stages), with controlled horizontal scrolling, mobile round quick-jump chips, and a secondary Match List toggle (`0px` page overflow at `390px` & `768px`).
  - Restored the connected **Playoffs single-elimination bracket** (`QF0+QF1→SF0`, `QF2+QF3→SF1`, `SF0+SF1→GF` verified paths, era team logos, series & map scores, winner highlight, plus separate 3rd-place decider only where actually played) across all **25 Valve Majors**.
  - Preserved authentic historical **GSL Group Stage** tables (`2013–2016` Majors) and the authentic 3-tier regional **2020 RMR** (`Legends / Challengers / Contenders`) layout.
  - Localized stage tabs and tree labels across all **20 languages** (`src/utils/tournamentsTreeI18n.js`, fixing untranslated `"Stage 1"` / `"Playoffs"` strings in Turkish and all other locales, including inside read-only `"Tahminlerim"`).
- **Redesign Tournaments Hub Cards from the Lion Reference Card & Host Verified Official Valve Assets (`568` Local WebP Renders):**
  - Rebuilt `TournamentsHubWidget.astro` cards directly from the clean obsidian Lion card aesthetic: left edition emblem (preserving `/assets/major/singapore2026_lion.svg` on Singapore 2026), event title/dates/city, distinct verified in-game Coin/Trophy badge (never merged with the emblem), subtle background era texture, and bottom 3-column summary (Champion + era logo + score, Runner-up/3rd, In-Game Items).
  - Researched, downloaded, and locally optimized **568** official Valve Steam Economy / CS2 Panorama WebP assets (`public/assets/tournaments/{coins,emblems,teams}/`, attributed in `public/models/THIRD_PARTY_NOTICES.md`): `25` edition-specific Coins/Trophies (`12` Diamond Coins `2019–2026`, `11` Gold Pick’Em Trophies `2014–2018`, `2` Championship Trophies `2013–2014`; `2020-rmr` honestly keeps `coin: null`), `24` edition-specific Event Emblems + real `2020 RMR Legends Sticker Capsule`, and **`519`** exact edition-matched team stickers across all `24` Valve sticker editions (`Katowice 2014`–`Cologne 2026` + `2020 RMR`), plus all `32` local Singapore 2026 vector team logos.
- **Era-Accurate Team Identity & Strict Asset Integrity Validation:**
  - Separated `id`, `publishedName`, `shortName`, edition `logo`, `logoStatus`, and `logoSource` per participation across all `26` JSON archives so modern rebrands (`MOUZ` vs `mousesports`, neon `NIP` vs gold `NIP`, `Outsiders`, `THE ONE` / `1win`) never leak into older eras; all `16` `DreamHack Winter 2013` teams transparently display `unverified_era_asset` era monograms because Valve had not yet introduced team stickers in 2013.
  - Preserved all `v0.13.0` closed-archive guarantees (26 routes, 24 sub-sitemaps / `12,033` canonical URLs, read-only `Tahminlerim`, disabled Singapore polling/cron/Pick’Em-editing/simulation).

## 0.13.0

- Launch the 20-language **CS2 & CS:GO Tournaments Archive** (`/tournaments/`, `/[lang]/tournaments/`, `/tournaments/[slug]/`, and `/[lang]/tournaments/[slug]/`), linked in both desktop and mobile main navigation across all 20 `SUPPORTED_LANGUAGES` (including Arabic RTL).
- Build and strictly validate a static local dataset covering **26 verified events** (`src/data/tournaments/`, `scripts/validate_tournaments.mjs`): all **25 official Valve Majors** from DreamHack Winter 2013 through PGL Major Singapore 2026 (including the 6 newest CS2 Majors in full) plus the **2020 CS:GO Regional Major Rankings (2020 RMR)** Valve Sticker Capsule event, with `1,478` verified matches, authentic historical stage names, match-proven eliminations (including Swiss round & W–L record), primary-source Valve Steam announcement links, and neutral historical in-game item disclosures.
- Present the hub with original editorial ticket-style cards, Nano Banana era cover art (`public/assets/editorial/tournaments/`), newest-first ordering, data-driven non-empty filters (`All`, `Majors only`, `Sticker capsule`, `Pick’Em`, `Viewer Pass`, year, search) persisted in shareable query URLs, and 100% static no-JS readability.
- Permanently close **PGL Major Singapore 2026** (`/singapore-major/` and `/[lang]/singapore-major/`): finalize official champion (`FURIA 3–1 Natus Vincere`, 3rd place `G2 Esports 2–1 THE ONE`), remove all live indicators, countdowns, new Pick’Em/coin/simulation controls, client polling, and scheduled cron runs (`.github/workflows/sync-major.yml` manual `workflow_dispatch` only; `scripts/sync_major_data.mjs` skips archived events with zero network calls unless `--force` is passed; `/api/singapore-live` returns `410 Gone`), while preserving existing `localStorage['cs2studio_singapore2026_v1']` picks in a read-only `"My Saved Picks / Tahminlerim"` comparison panel.
- Add `/sitemaps/tournaments.xml` (`546` canonical URLs with real `<lastmod>`, 21 reciprocal `hreflang`/`x-default`, and `<image:image>`) to `/sitemap.xml` (`24` sub-sitemaps, `12,033` unique canonical URLs), add `301` redirects from `/tournaments/pgl-major-singapore-2026/` to `/singapore-major/`, and update `SportsEvent` (`EventCompleted`) & `BreadcrumbList` JSON-LD schemas.

## 0.12.1

- Add sourced Singapore Major crosshair presets for donk and XANTARES and update their English and Turkish search content.
- Separate article publication and modification dates from archived preset observation dates.

## 0.12.0

- Remove the 64-card filter cutoff in the **Pro Player Directory** (`ProPlayerDirectory.astro`): replace `hits.slice(0, 64)` with full client-side pagination (`32` cards/page) over all filtered matches (showing range & total, First/Last and numbered page controls, zero duplicates/drops, automatic page-1 reset on filter change, zero-result reset state, and fetch-failure error with Retry) while keeping all static crawlable directory pages intact and excluding temporary filter states from sitemaps.
- Make sourced vs unverified eras explicit on **Pro Player Profiles** (`ProCrosshairProfile.astro`): every era selector button displays text status (`Sourced` / `Awaiting source verification`, never color alone), the hero banner and default era describe the exact same default record (e.g. XANTARES `2024-03-01` `Eternal Fire` sourced vs `2026` `Aurora` awaiting source verification without clicking), and the active code block shows observation date, era team, and clickable source links right beside the share code while updating all fields, editor `?preset=` link, and compare link together on era switch.
- Launch **Side-by-Side Crosshair Comparison** (`/crosshair/compare/` and `/[lang]/crosshair/compare/`, `noindex, follow`, excluded from sitemaps): reachable from player profiles, the pro directory, and the crosshair editor/database; compares two players or two eras of the same player on the same map backdrop and scale using `drawCrosshairOnCanvas`, highlights differing parameters with explicit text labels (plus an identical-settings banner when 0 parameters differ), shows per-side metadata, source status, independent copy code & exact-`?preset=` non-destructive editor links, Swap, Clear, shareable `?a=&b=` links, invalid-ID recovery, and 390px side-by-side layout without modifying saved `localStorage`.
- Complete native **20-language** coverage (`src/utils/proV012I18n.js`, `42` new keys across all `SUPPORTED_LANGUAGES`, zero English fallbacks, verified Arabic RTL with LTR codes/dates).

## 0.11.0

- Expand the 7 flagship CS2 pro crosshair guides (`donk`, `m0NESY`, `ZywOo`, `s1mple`, `NiKo`, `XANTARES`, `ropz`) and **507** Liquipedia CC-BY-SA source-verified active & classic pro player profiles to all **20 languages** (`10,647` verified player pages, preserving all `v0.10.0` URLs and adding permanent `301` redirects in `public/_redirects` for canonicalized aliases).
- Clean and audit all `640` unique archive players (`1,196` records: `507` verified profiles, `133` transparently awaiting source verification, `526` dated mouse snapshots, `528` dated display snapshots): separate CS2 vs CS:GO eras, display calculated `eDPI` (`DPI × Sens`) explicitly, never merge mismatched dates, and keep unverified archive records clearly distinguished from verified sources.
- Launch a server-rendered, crawlable, paginated **Pro Player Directory** (`/crosshair/players/` and `/[lang]/crosshair/players/`, 16 pages per locale = `336` directory pages) with in-memory player/team/year/CS2-CS:GO/Active-Retired filtering, while keeping `/articles/` focused on editorial guides.
- Upgrade Crosshair Studio deep linking with exact-record `?preset={recordId}` **non-destructive live previews** (saved `localStorage` crosshair stays untouched until explicitly saved) and era-to-era parameter diffs.
- Add a 4-theme **Google Banana** editorial cover series (`1200×630` WebP masters + `640×336` lightweight thumbnails), `507` per-player data-driven `1200×630` WebP Open Graph share covers matching each player’s primary reticle, localized on-page RTL/CJK-ready banners, and a modular `/sitemap.xml` Sitemap Index (`23` sub-sitemaps: `core.xml`, `articles.xml`, `players-root.xml`, and `players-[lang].xml` for all 20 languages).

## 0.10.0

- Publish seven English and Turkish CS2 pro crosshair guides with archive presets, copy buttons and exact-player editor links.
- Add an editorial entry point to Crosshair and Articles and include player guide alternates and cover images in the sitemap.

## 0.9.0

- Launch **CS2 Config Lab** (`/config-lab/` and `/[lang]/config-lab/`, `21` routes across all 20 languages, `504` total static pages): 100% local plain-text `.cfg` analyzer (drag/drop, file picker, paste, realistic sample config) supporting quoted semicolons, `//` comments, CRLF/LF, UTF-8 BOM, `bind`/`unbind`/`unbindall`, `alias`, `exec` (never opened or executed), unclosed-quote detection, unreviewed-command preservation, verified removed CS:GO flags, per-line Before/After Accept/Undo diffs, and byte-exact untouched `.cfg` export.
- Convert the **PGL Major Singapore 2026** page into an archive-first Results & Playoffs Bracket hub: cleaned stage tab labels (`Stage 1`, `Stage 2`, `Stage 3`, `Playoffs`) across all 20 languages, removed legacy `"Starts Dec 10"` / `"(Done)"` / `"(Dec 10)"` strings and fake live indicators, elevated Champion/Grand Final & map scores to the top, moved saved Pick’Em/Coin/Sandbox simulation to a clearly separated secondary area, and tied header/schema/nav live state strictly to verified data.
- Upgrade Home page with two direct troubleshooting workflows (`My game is stuttering` → Performance Check, `Check my config` → Config Lab), cross-links between Autoexec and Config Lab, and data-driven Major Results Archive card across all 20 languages (`ar` RTL tested).

## 0.8.0

- Promote the CS2 performance check to a dedicated standalone tool across `/` and all 20 languages (`/performance-check/` and `/[lang]/performance-check/`), linked from header/mobile nav, Home, Commands `#performance-check` teaser, and Autoexec.
- Add full client-side telemetry validation (distinguishing empty vs valid `0%` packet loss and accepting dot/comma decimals), 5 diagnostic paths, approximate threshold caveats, Steam Telemetry HUD `0`/`1`/`2` setup, same-condition Before/After comparison, and localized shareable measurement summaries.
- Complete native translations across all 20 supported languages (`ar` RTL tested alongside all LTR locales).
- Upgrade PGL Major Singapore 2026 live sync & results archive UI (`liquipediaParser.js`, `swissEngine.js`, `sync_major_data.mjs`, `SingaporeMajorWidget.astro`): map scores, explicit status badges vs scheduled clock, non-regressive merge, snapshot fallback notice, and archive presentation preserving Pick’Em & Coin records.

## 0.7.0

- Add a guided CS2 frame-time and network troubleshooting tool to English and Turkish Commands, with a link from Autoexec.

## 0.6.2

- Rewrite search titles and descriptions for the English and Turkish Crosshair, Commands and Autoexec pages around the tasks users can complete.
- Localize Czech command metadata and clarify the Russian command metadata.

## 0.6.1

- Update the English and Turkish search descriptions for the console command reference.
- Align the package, website version labels and README.
- Align canonical URLs, navigation and sitemap language alternates with the public trailing-slash routes.
- Remove build-time modification dates and advisory priority and frequency values from the sitemap. Preserve documented article dates and images.
