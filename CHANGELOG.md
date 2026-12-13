# Changelog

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
