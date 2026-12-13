# Changelog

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
