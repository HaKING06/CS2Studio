# Changelog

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
