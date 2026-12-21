# CS2Studio Proje Referansı (PROJECT.md)

## 1. Proje Amacı ve Mimari

**CS2Studio (`CS2 Stüdyo`)**, tamamen tarayıcı (client-side) üzerinde çalışan, hesap girişi veya sunucu veritabanı gerektirmeyen bir **Counter-Strike 2 rekabetçi araçlar ve PGL Major Singapore 2026 Pick’Em simülatörü** paketidir.

- **Teknoloji Yığını:** `astro` (`^5.17.1`, `output: 'static'`, `trailingSlash: 'always'`, `site: 'https://cs2studio.haking.tr'`), Tailwind CSS v4 (`@tailwindcss/vite`), Three.js (`^0.187.0`), `@setposgg/cs2-crosshair`, `csgo-sharecode`, `sortablejs`, `sweetalert2`, `lucide`, `file-saver`.
- **Çalışma Kopyaları:**
  - **Ana Git Çalışma Kopyası:** `C:\GitHub\CS2Studio` (`origin`: `https://github.com/HaKING06/CS2Studio.git`)
  - **İkincil Masaüstü Kopyası:** `C:\Users\halit\Desktop\WEB\CS2Studio` klasöründe `.git` bulunmaz; `2026-12-12` tarihinde ana kopya (`eedb10e` + devir dokümanları) ile tek yönlü eşitlenmiştir. Git işlemleri ve birincil geliştirme yine `C:\GitHub\CS2Studio` üzerinde yürütülmelidir.

## 2. Başlıca Modüller ve Kod Konumları

| Modül / Rota | Astro Bileşeni & Sayfalar | İstemci Scripti & Yardımcılar | Doğrulanmış Kapsam |
| :--- | :--- | :--- | :--- |
| **Dashboard** (`/`) | `HomeDashboardWidget.astro`, `src/pages/index.astro`, `src/pages/[lang]/index.astro` | `src/scripts/homeDashboard.js` | Ana özet, Turnuvalar Merkezi & tamamlanmış Singapur 2026 arşiv kartı, kayıtlı özet kartları |
| **Silah Hasar, TTK & MR12 Ekonomi** (`/weapons`) | `WeaponsEconomyWidget.astro`, `src/pages/weapons.astro`, `src/pages/[lang]/weapons.astro` | `src/scripts/weaponsEconomyStudio.js`, `src/data/cs2WeaponsData.js`, `src/utils/weaponsEconomyI18n.js` | Tüm `30` CS2 silahında yan yana hitbox hasarı (`4.0×`/`1.0×`/`1.25×`/`0.75×`), mesafe düşüşü (`0–60m`), zırh/kask delme, TTK (`ms`), tek kafa mesafesi, kask taktik tavsiyesi + MR12 Loss-Bonus (`$1.400–$3.400`) & 5 kişilik takım buy planlayıcı (`20` dil) |
| **Aim Lab: Dust2 Refleks & Counter-Strafe** (`/aim-test`) | `AimLabWidget.astro`, `src/pages/aim-test.astro`, `src/pages/[lang]/aim-test.astro` | `src/scripts/aimLabStudio.js`, `src/utils/aimLabI18n.js`, `src/utils/arenaAudioEngine.js` | `5` turlu Dust2 orta kapı AWP refleks testi (`ms`), gerçek Source 2 `A↔D` counter-strafe hız/frenleme eğitmeni (`<73 u/s` eşiği, canlı hız grafiği, `S/A/B/C` derecesi) ve kullanıcının kayıtlı nişangâhıyla 30 sn Micro-Flick ısınması (`20` dil) |
| **Hassasiyet, eDPI & Pro Eşleştirici** (`/sensitivity`) | `SensitivityWidget.astro`, `src/pages/sensitivity.astro`, `src/pages/[lang]/sensitivity.astro` | `src/scripts/sensitivityStudio.js`, `src/utils/sensitivityI18n.js`, `src/data/proPlayersMeta.json` | `8` FPS oyunu arası kesin yaw dönüşümü (`CS2`, `Valorant`, `Apex`, `OW2`, `COD`, `R6`, `Fortnite`, `PUBG`), `cm/360°`, `534` doğrulanmış esporcu canlı en yakın eDPI eşleştirici, `7` adımlı PSA bulucu ve Autoexec kaydı (`20` dil) |
| **Oynanış Bind Sihirbazı & Pro Video Matrisi** (`/binds`) | `BindsVideoWidget.astro`, `src/pages/binds.astro`, `src/pages/[lang]/binds.astro` | `src/scripts/bindsVideoStudio.js`, `src/utils/bindsVideoI18n.js` | `9` VAC-güvenli Source 2 bind’i (Smoke crosshair, 1 tuş radar zoom, clutch mute, scroll jump, hızlı C4, el değiştirme, AWP quick-switch, ayak sesi, pratik üçlüsü), canlı tuş yakalama, çakışma uyarısı, `binds.cfg` indirme + `3` kademeli rekabetçi video FPS matrisi (`20` dil) |
| **Harita Callout Atlası & Canlı Radar** (`/callouts`) | `CalloutsRadarWidget.astro`, `src/pages/callouts.astro`, `src/pages/[lang]/callouts.astro` | `src/scripts/calloutsRadarStudio.js`, `src/data/cs2CalloutsData.js`, `src/utils/calloutsRadarI18n.js` | `8` rekabetçi haritada (`Mirage`, `Dust II`, `Inferno`, `Ancient`, `Anubis`, `Nuke`, `Train`, `Cache`) `120` tıklanabilir callout, bölge filtreleri, Quiz seri modu ve canlı SVG önizlemeli `cl_radar_*` (`radar.cfg`) özelleştirici (`20` dil) |
| **Trade-Up Float, Armory & Kasa Oranları** (`/trade-up`) | `TradeUpWidget.astro`, `src/pages/trade-up.astro`, `src/pages/[lang]/trade-up.astro` | `src/scripts/tradeUpStudio.js`, `src/utils/tradeUpI18n.js` | Valve’ın kesin formülüyle (`Ort × (Maks − Min) + Min`) `10`’lu standart & `5`’li Covert→Bıçak/Eldiven kontratı, koleksiyon ağırlıklı kesin `%` olasılık, FN/MW ters hesaplayıcı, `1–5` Armory Pass XP/yıldız hesaplayıcı ve resmî kasa kümülatif olasılıkları (`20` dil) |
| **2027 Hizmet Madalyası, Premier & SteamID** (`/calculators`) | `CalculatorsHubWidget.astro`, `src/pages/calculators.astro`, `src/pages/[lang]/calculators.astro` | `src/scripts/calculatorsStudio.js`, `src/utils/calculatorsI18n.js` | `1` Ocak `2027` Hizmet Madalyası (`1–6`. seviye) haftalık `4×/2×/1×/0.175×` XP hesaplayıcı, `0–30.000+` Premier renk katmanları ve API anahtarsız 64-bit `BigInt` `SteamID64 ↔ SteamID3 ↔ SteamID2 ↔ AccountID / Trade URL` çevirici (`20` dil) |
| **CS2 Sunucular & Boş Harita Gezme** (`/servers`) | `ServersHubWidget.astro`, `src/pages/servers.astro`, `src/pages/[lang]/servers.astro` | `src/scripts/serversStudio.js`, `src/data/cs2Servers.js`, `src/utils/serversI18n.js`, `src/utils/serversI18nCore.js`, `src/utils/serversI18nDescriptions.js` | `20` dilde `23` kaynak doğrulamalı topluluk sunucusu/ağ ve Steam Atölye eğitim haritası (`Aim DM`, `Retake`, `1v1`, `Surf/KZ/Bhop`, `Skin Inspect` `*.epidemic.gg`, `Workshop 0 ping`), `11` haritalı etkileşimli Boş Harita Gezme & `freeroam_<map>.cfg` oluşturucu (`de_cache`, kış `de_cbble` dahil), 4 adımlı `HowTo` bağlanma/VAC rehberi ve paylaşılabilir `?cat=&region=&q=` filtreleri |
| **Turnuvalar Merkezi & Detay Arşivleri** (`/tournaments`, `/tournaments/[slug]`) | `TournamentsHubWidget.astro`, `TournamentDetailWidget.astro`, `SwissTreeBracket.astro`, `PlayoffsTreeBracket.astro`, `GslGroupsBoard.astro`, `src/pages/tournaments/*`, `src/pages/[lang]/tournaments/*` | `src/utils/tournaments.js`, `src/utils/tournamentsI18n.js`, `src/utils/tournamentsTreeI18n.js`, `src/scripts/tournamentTreeConnectors.js`, `src/data/tournaments/*.json` (`26` etkinlik + `index.json`), `public/assets/tournaments/{coins,emblems,teams}/*` (`568` WebP), `scripts/sync_tournament_assets.py`, `scripts/enrich_tournaments_v0131.mjs`, `scripts/validate_tournaments.mjs` | `25` resmî Valve Major (`2013–2026`) + `2020 RMR` (`26` etkinlik, `1.478` doğrulanmış maç); aslan kartından türetilmiş amblemli/jetonlu merkez kartları, ortak 6 sütunlu PGL Swiss ağacı (`34` aşama), bağlantılı Playoff ağacı (`25` Major), tarihî GSL grupları ve 2020 RMR bölgesel düzeni; döneme özgü `551` doğrulanmış takım logosu (`16` DreamHack 2013 takımı dürüst monogramla) ve `20` dilde yerelleştirilmiş aşama sekmeleri (`JS` kapalıyken de okunabilir) |
| **Singapore Major (Kapatılmış Arşiv)** (`/singapore-major`) | `SingaporeMajorWidget.astro`, `TournamentDetailWidget.astro`, `src/pages/singapore-major.astro`, `src/pages/[lang]/singapore-major.astro` | `src/scripts/singaporeArchivePicks.js`, `src/utils/swissEngine.js`, `src/utils/singaporeMajorData.js`, `src/utils/singaporeSnapshot.js` | Tamamlanmış resmî sonuç arşivi (Şampiyon **FURIA 3–1 Natus Vincere**, 3.’lük **G2 Esports 2–1 THE ONE**), canlı polling/yeni Pick’Em/simülasyon kapalı; mevcut `localStorage['cs2studio_singapore2026_v1']` tahminleri salt okunur `"Tahminlerim"` alanında gösterilir |
| **Crosshair Studio, Pro Arşivi & Karşılaştırma** (`/crosshair`, `/crosshair/players`, `/crosshair/compare`) | `CrosshairStudioWidget.astro`, `ProDatabaseSection.astro`, `ProCrosshairGuides.astro`, `ProPlayerDirectory.astro`, `ProCrosshairProfile.astro`, `CrosshairCompareWidget.astro` | `src/scripts/crosshairStudio.js`, `src/scripts/proDatabaseWidget.js`, `src/scripts/crosshairCompareStudio.js`, `src/utils/proCrosshairs.js`, `src/utils/proPlayersServer.js`, `src/utils/proCrosshairI18n.js`, `src/utils/proV012I18n.js`, `src/utils/proDirectory.js`, `src/data/proCrosshairs.json`, `src/data/proPlayersMeta.json` | Ekim 2026 piksel crosshair çizimi, zararsız `?preset=` önizlemesi, `640` benzersiz oyuncu (`507` Liquipedia CC-BY-SA doğrulanmış 20 dilli profil, metinle kaynak durumu rozetleri, tam sayfalı filtrelenebilir `16` sayfalı dizin), `507` veri tabanlı OG kapak ve yan yana retikül karşılaştırma aracı (`noindex, follow`) |
| **3D Spray Arena v2.0** (`/spray-arena`) | `SprayArenaWidget.astro`, `spray-arena.astro` | `src/scripts/sprayArena.js`, `src/utils/arenaAudioEngine.js`, `src/utils/sprayArenaV2I18n.js`, `src/utils/sprayPatterns.js`, `public/audio/*.ogg` (`28` CC0), `public/models/*.glb` | Gerçek `28` CC0 silah/şarjör/bolt/kovan/kafa/adım sesi + kalibre DSP, 3D pirinç kovan fırlatma fiziği, gerçek sağ tık AWP `1×/2×` dürbün, `Ctrl` çömelme, `0.5×` Slow-Mo / Sınırsız Mermi / Sapmasız / Hareketli Hedef modları, canlı 2D Sprey Telemetri & Kontrol Puanı (`20` dil) |
| **Viewmodel** (`/viewmodel`) | `ViewmodelWidget.astro`, `viewmodel.astro` | `src/scripts/viewmodelStudio.js` | Canlı FOV ve `x/y/z` offset 3D önizleme, hazır profiller |
| **Buy Binds** (`/buy-binds`) | `BuyBindsWidget.astro`, `buy-binds.astro` | `src/scripts/buyBindsStudio.js` | Mekanik klavye düzeni, sürükle-bırak atama, Pro Numpad & F-tuş paketleri |
| **CS2 Komutları** (`/commands`) | `CommandsWidget.astro`, `PerformanceCheck.astro`, `commands.astro` | `src/scripts/commandsStudio.js`, `src/utils/cs2CommandsData.js` | `88` CS2 konsol komutu, `6` hazır paket, `#performance-check` hızlı telemetri yönlendirmesi, ekran/sunucu kapsamı, konsol açma rehberi ve `.cfg` kuyruğu |
| **CS2 Performans Teşhisi** (`/performance-check`) | `PerformanceCheck.astro`, `performance-check.astro`, `[lang]/performance-check.astro` | `src/scripts/performanceCheckStudio.js`, `src/utils/performanceDiagnostic.js` | %100 istemci tarafı FPS/ping/paket kaybı (`0%` destekli, `.`/`,`) doğrulama, 5 teşhis akışı, Valve Telemetry HUD `0`/`1`/`2`, Önce/Sonra karşılaştırma ve paylaşılabilir özet |
| **CS2 Config Lab** (`/config-lab`) | `ConfigLabWidget.astro`, `config-lab.astro`, `[lang]/config-lab.astro` | `src/scripts/configLabStudio.js`, `src/utils/configLabParser.js` | %100 yerel düz metin `.cfg` ayrıştırıcı (tırnak içi `;`, yorumlar, BOM/CRLF, `bind`/`unbind`/`alias`/`exec`), Önce/Sonra satır önerileri ve bayt-birebir `.cfg` indirme (`localStorage`’a yazılmaz) |
| **Tavuk Rehberi** (`/chickens`) | `ChickenGuideWidget.astro`, `chickens.astro` | `src/scripts/chickenTierWidget.js`, `src/utils/chickensData.js` | `4` temel yaşam döngüsü öğesi, `34` Valve 3D tavuk ırkı render’ı ve katman listesi |
| **Makaleler & Rehberler** (`/articles`, `/articles/[slug]`) | `ArticlesWidget.astro`, `ArticleDetailWidget.astro`, `articles.astro`, `articles/[slug].astro`, `[lang]/articles.astro`, `[lang]/articles/[slug].astro` | `src/scripts/articlesWidget.js`, `src/utils/articlesData.js`, `src/data/articles/*.json` | `14` bağımsız rehber makalesi (`20` dil × `14` + `14` kök = `294` makale HTML sayfası; Aralık 2026 güncelleme & CS2 Sunucular rehberi dahil) ve stüdyo içi bağlantılar |
| **Autoexec** (`/autoexec`) | `AutoexecWidget.astro`, `autoexec.astro` | `src/scripts/autoexecStudio.js`, `src/utils/autoexecCompiler.js` | Crosshair, viewmodel, buy bind, hassasiyet, FPS ve radar ayarlarını tek `autoexec.cfg` çıktısına derleme |
| **Ortak Çekirdek, Afişler & SEO** | `BaseLayout.astro`, `QuickSearchModal.astro`, `SupportModal.astro`, `LanguageSwitcher.astro`, `ModuleSeoGuide.astro` | `src/scripts/clientBridge.js`, `src/styles/global.css`, `src/utils/i18n.js`, `src/utils/navV016I18n.js`, `src/utils/navV017I18n.js`, `src/utils/posterPaths.js`, `src/utils/storage.js`, `scripts/build_localized_posters.py`, `public/assets/posters/*`, `src/pages/sitemap.xml.ts`, `src/pages/sitemaps/*`, `public/robots.txt`, `public/llms.txt`, `public/_headers`, `public/_redirects` | `5` gruplu cam açılır masaüstü üst menü, kategorili mobil çekmece, `20` dilde Evrensel `Ctrl+K` Arama, `1.820` yerelleştirilmiş `1200×630` WebP afiş (`12` yeni Nano Banana + `10` mevcut metinsiz master, gerçek aynalanmış Arapça RTL & CJK), `og:image`/`twitter:image`/JSON-LD/Image Sitemap kapsamı (`12.516/12.516` URL), `24` alt sitemap ve `/sitemap.xml` indeksi |

## 3. Dil ve Rota Yapısı

- **Desteklenen 20 Dil (`src/utils/i18n.js`):** `en`, `tr`, `ru`, `de`, `pt`, `es`, `pl`, `fr`, `zh`, `uk`, `sv`, `da`, `fi`, `nl`, `it`, `ja`, `ko`, `ar` (`RTL`), `cs`, `ro`.
- **22 Ana Sayfa Kimliği (`PAGE_SLUGS`):** `home`, `tournaments`, `servers`, `singapore-major`, `crosshair`, `spray-arena`, `aim-test`, `weapons`, `sensitivity`, `binds`, `callouts`, `trade-up`, `calculators`, `viewmodel`, `buy-binds`, `commands`, `performance-check`, `config-lab`, `autoexec`, `chickens`, `articles`, `about`.
- **Statik Üretim Toplamı (`npm run build`, `v0.18.0`):**
  - `21` köksüz + `420` yerelleştirilmiş çekirdek rota (`441`, `/sitemaps/core.xml` — her biri kendi dilindeki `1200×630` WebP `<image:loc>` afişiyle)
  - `21` Turnuvalar Merkezi + `525` tarihî etkinlik detay arşivi (`546`, `/sitemaps/tournaments.xml`; her etkinlik kendi dilinde Valve Jeton/Amblem destekli afişiyle; Singapur 2026 kanonik `/singapore-major/` rotasında kalır, `/tournaments/pgl-major-singapore-2026/` için `301` yönlendirme vardır)
  - `336` sunucu tarafı sayfalı Pro Oyuncu Dizini sayfası (`21` yerel × `16` sayfa)
  - `357` editoryal makale sayfası (`21` yerel × `17` makale; her makale kendi dilindeki `1200×630` WebP afişiyle)
  - `10.815` kaynakla doğrulanmış Pro Crosshair oyuncu profili (`21` yerel × `515` oyuncu; en çok aranan `25` pro × `20` dil = `500` yerel retiküllü afiş, kalan `490` pro mevcut veri tabanlı OG kapakla)
  - `21` Yan Yana Crosshair Karşılaştırma sayfası (`/crosshair/compare/` ve `/[lang]/crosshair/compare/`, `noindex, follow`, sitemap dışında)
  - **Toplam:** `12.537` statik HTML sayfası (`dist/` toplam `16.286` dosya < `20.000` Cloudflare Workers sınırı; `12.516/12.516` kanonik URL `<image:loc>` ile `/sitemap.xml` Sitemap Index altındaki `24` modüler alt sitemapta).

## 4. Veri Senkronizasyonu ve Kaynakları

- **Turnuvalar Statik Arşivi (`src/data/tournaments/`):** Tüm `26` etkinlik yerel JSON dosyalarından statik olarak üretilir; sayfa açılışında üçüncü taraf API çağrısı yapılmaz. Bütünlük doğrulaması `node scripts/validate_tournaments.mjs` ile çalıştırılır.
- **Kapatılmış Singapur Major Akışı (`.github/workflows/sync-major.yml` ve `scripts/sync_major_data.mjs`):**
  - Zamanlanmış `cron` tetikleyicisi kaldırılmıştır; yalnızca manuel `workflow_dispatch` (`force_archived` seçeneğiyle) bırakılmıştır.
  - `scripts/sync_major_data.mjs` tamamlanmış/arşivlenmiş etkinlikleri ağ isteği yapmadan atlar; belgelenmiş manuel düzeltme yolu `node scripts/sync_major_data.mjs --force` komutudur.
  - İstemci polling’i kaldırılmıştır; `functions/api/singapore-live.js` dış istek yapmadan `410 Gone` arşiv yanıtı döner.

## 5. Tarayıcı Depolaması

| Anahtar | Tür | Dosya | Saklanan Veri |
| :--- | :--- | :--- | :--- |
| `cs2studio_state_v1` | `localStorage` | `src/utils/storage.js` | `version` (`0.18.0`), `crosshair`, `viewmodel`, `buyBinds`, `autoexecOpts`, `arena`, `gameplayBindsCfg`, `customRadar` |
| `cs2_perf_check_v1` | `localStorage` | `src/scripts/performanceCheckStudio.js` | Kaydedilen Önce (Before) telemetri baz çizgisi ve işaretlenen tek değişkenli test adımları |
| `cs2studio_singapore2026_v1` | `localStorage` | `src/scripts/singaporeArchivePicks.js` (salt okunur) | Kullanıcıların önceki Singapur 2026 Pick’Em kayıtları — silinmez/değiştirilmez, `"Tahminlerim"` altında salt okunur karşılaştırılır |
| `cs2_command_queue_v1` | `localStorage` | `src/scripts/commandsStudio.js` | Tek satır konsol komut kuyruğu |
| `cs2_lang` | `localStorage` | `src/utils/i18n.js`, `BaseLayout.astro`, `LanguageSwitcher.astro` | Seçili dil kodu |

## 6. Doğrulanmış Komutlar ve Dağıtım Akışı

- **Bağımlılık ve Geliştirme:** `npm install` · `npm run dev` (`astro dev`) · `npm run preview` (`astro preview`)
- **Üretim Derlemesi ve Tip Kontrolü:** `npm run build` (`astro build`, çıktı: `./dist/`) · `npm run check` (`astro check`)
- **Turnuva Verisi Senkronizasyonu:** `node scripts/sync_major_data.mjs`
- **Windows Git Ağ Komutları:** `git -c http.sslBackend=openssl fetch origin --prune --tags` · `git -c http.sslBackend=openssl push origin main`
- **Dağıtım Akışı:** `main` dalına giden değişiklikler Cloudflare Pages tarafından (`npm run build` → `dist`) `https://cs2studio.haking.tr/` adresine dağıtılır (`public/_headers` önbellek ve güvenlik başlıklarıyla birlikte).

## 7. Doğrulanabilir Git Kayıtlarına Göre Sürüm Özeti

*(Depoda Git tag bulunmamaktadır; kilometre taşları commit mesajları ve `package.json` üzerinden doğrulanmıştır.)*

- **`v0.0.2` – `v0.0.4` (`e96be98` – `3cda64f`, 2026-11-14):** Çok dilli Astro MPA iskeleti ve temel stüdyo modülleri.
- **`v0.1.0` (`c6666c6`, 2026-11-14):** Buy Binds sürükle-bırak ve arayüz iyileştirmeleri.
- **`v0.2.0` (`b1c7547`, 2026-12-05):** PGL Major Singapore 2026 Pick’Em & Buchholz simülatörü, Ekim 2026 piksel crosshair motoru, `de_cache` destekli harita arka planları ve takım logoları.
- **`v0.3.0` (`2a6e895`, `6f72ff3`, 2026-12-05):** Mainline nötr koyu arayüz, Liquipedia wikitext ayrıştırıcısı, `.github/workflows/sync-major.yml`, Cloudflare Function `/api/singapore-live` ve tarayıcı doğrudan Liquipedia CORS senkronizasyonu.
- **`v0.4.0` (`cfad67f`, `1759b1f`, 2026-12-05):** 6 sütunlu PGL Swiss ağacı, tek satırlı navigasyon, CS2 konsol komutları kütüphanesi (`/commands`), başlangıç konsol rehberi, `CS2 Stüdyo` marka uyumu ve genişletilmiş SEO rehberleri/JSON-LD.
- **`v0.4.2` (`acff120`, `894523b`, `d336d29`, 2026-12-06):** Çift geçişli PBR IBL 3D spray arenası, FPS/WASD modu, prosedürel silah animasyonları ve 2026 CS2 ConVar güncellemeleri.
- **`v0.5.0` (`519185e`, 2026-12-06):** Çok dönemli 689 kayıtlı Pro Crosshair arşivi, CS2 Tavuk Güncellemesi (`/chickens` + 34 varyant), Makaleler merkezi (`/articles`) ve `public/llms.txt`.
- **`v0.6.0` / `v0.6.0-polish` (`791cde8`, `a69a5c6`, 2026-12-06):** `12` bağımsız makale × `21` rota kümesi (`252` makale HTML sayfası), %100 yerelleştirilmiş tavuk rehberi + SSS ve `462` URL'li `sitemap.xml` (`package.json` `0.6.0`).
- **Singapore Playoff & Coin Güncellemeleri (`e83cd5f`, `8cccc76`, `66d795f`, 2026-12-06, `package.json` `0.6.0`):** Stage 3 kesinleşmiş 33 maç verisi, `1win (The One)` düzeltmesi, Playoff Pick’Em seçici/kaydetme akışı, 11 görevli Viewer Pass madalya sistemi ve açılır-kapanır Pick’Em çekmecesi.

### v0.6.1

İngilizce ve Türkçe konsol komutları arama açıklamaları güncellendi. Sürüm değişiklikleri kökteki CHANGELOG.md dosyasında tutulur.

Üretim GitHub main dalına bağlı Cloudflare Workers projesinde çalışır. Canonical, hreflang ve sitemap, üretimdeki eğik çizgili URL biçimini kullanır. Sitemap Google Search Console ve Bing Webmaster Tools üzerinde kayıtlıdır. Bing doğrulama etiketi yalnız kök ana sayfada sunulur.

### v0.6.2

Crosshair, Commands ve Autoexec için hedef sorgulara uygun başlık ve açıklamalar düzenlendi. Search Console başlangıç ölçümü HISTORY.md dosyasında kayıtlı.

### v0.7.0

EN/TR Commands içindeki PerformanceCheck, mevcut komut kataloğundan telemetri komutlarını alır. Commands istemci kodu gözlemleri değerlendirir. Autoexec doğrudan bölüme bağlanır.

### v0.8.0

Bağımsız `20` dilli `/performance-check/` ve `/[lang]/performance-check/` aracı (`483` sayfa), istemci tarafı sayısal telemetri doğrulaması (`0%` destekli, `.`/`,`), 5 teşhis akışı, Önce/Sonra karşılaştırma tablosu, kopyalanabilir yerelleştirilmiş destek özeti ve PGL Major Singapore 2026 gerilemesiz canlı senkronizasyon / sonuç arşivi eklendi.

### v0.9.0

PGL Major Singapore 2026 sayfası sonuç arşivi öncelikli yapıya dönüştürüldü (20 dilde temiz sekmeler, ikincil Pick’Em/Simülasyon alanı, resmi/simülasyon ayrımı); bağımsız `20` dilli **CS2 Config Lab** (`/config-lab/`, `504` sayfa) ve ana sayfa iki hızlı iş akışı (`Oyunum takılıyor` / `Config’imi kontrol et`) eklendi.

### v0.10.0

Oyuncu rehberleri proCrosshairArticles.js üzerinden mevcut pro veri arşivini kullanır. İngilizce ve Türkçe makale rotaları dışında hreflang üretilmez. Crosshair veritabanında ?player=slug kesin oyuncu filtresini etkinleştirir.

### v0.11.0

`507` Liquipedia CC-BY-SA doğrulanmış oyuncu profili `20` dilin tamamına genişletildi (`10.647` profil sayfası), sunucu tarafı sayfalı Pro Oyuncu Dizini (`/crosshair/players/`, `336` sayfa), Google Banana afiş serisi + `507` veri tabanlı OG kapak, zararsız `?preset=` editör önizlemesi ve `23` alt sitemap’li `/sitemap.xml` indeksi (`11.487` kanonik URL) eklendi.

### v0.12.0

Pro Oyuncu Dizinindeki `64` sonuç kesintisi kaldırılarak tüm filtrelenmiş eşleşmelerde tam istemci tarafı sayfalama ve hata/yeniden dene akışı eklendi; oyuncu profillerinde tüm dönem düğmelerine metinle `Kaynaklı` / `Kaynak doğrulaması bekliyor` durumu ve kod yanında tarih/takım/doğrudan kaynak bağlantısı getirildi; `20` dilde Yan Yana Crosshair Karşılaştırma aracı (`/crosshair/compare/`, `noindex, follow`, sitemap dışı, kayıtlı `localStorage` ayarını değiştirmeden) yayımlandı.

### v0.12.1

Donk ve XANTARES için bağımsız kaynaklı Singapur Major 2026 crosshair preset'leri (`src/data/proMatchCrosshairs.json`) ile EN/TR arama içeriği eklendi; makale tarihleri ile arşiv gözlem tarihleri ayrıldı.

### v0.13.0

`20` dilde **CS2 ve CS:GO Turnuvalar Merkezi** (`/tournaments/` ve `25` tarihî detay rotası + `/sitemaps/tournaments.xml`) yayımlandı; `2013–2026` arasındaki tüm `25` resmî Valve Major’ı ve `2020 RMR` (`26` etkinlik, `1.478` maç, maç kanıtlı elenmeler, Valve Steam birincil duyuru bağlantıları) yerel statik arşiv olarak eklendi (`scripts/validate_tournaments.mjs`). **PGL Major Singapore 2026** kapatılarak zamanlanmış cron, istemci polling’i ve yeni Pick’Em/simülasyon kontrolleri kaldırıldı; mevcut `cs2studio_singapore2026_v1` kayıtları salt okunur `"Tahminlerim"` panelinde korundu (`12.054` sayfa, `24` alt sitemap, `12.033` kanonik URL).

### v0.13.1

`v0.13.0` görsel gerilemesi giderildi: orijinal `6` sütunlu PGL Swiss ağacı (`34` aşama, doğrulanmış havuzlar arası ortogonal SVG bağlantılar, `TUR ATLADI` / `ELENDİ` kutuları) ve bağlantılı Playoff ağacı (`25` Major) tüm uygun turnuvalarda ortak bileşenler (`SwissTreeBracket.astro`, `PlayoffsTreeBracket.astro`, `GslGroupsBoard.astro`) olarak geri getirildi; merkez kartları aslanlı Singapur kartından türetildi; Valve Steam Economy / CS2 Panorama’dan doğrulanan `568` yerel WebP varlık (`25` jeton/kupa, `24` edisyon amblemi/kapsülü, `519` döneme özgü takım çıkartması; `2020 RMR` jetonsuz kapsül, `DreamHack Winter 2013` `16` takım monogramlı) ve `20` dilde çevrilmiş aşama sekmeleri (`1. Aşama`..`Playofflar`) yayımlandı; kapatılmış Singapur arşiv davranışı (`0` polling, salt okunur `Tahminlerim`) korundu.

### v0.14.0

`20` dilde **CS2 Topluluk Sunucuları & Boş Harita Gezme Merkezi** (`/servers/` ve `/[lang]/servers/`) yayımlandı: `23` kaynak doğrulamalı sunucu/ağ ve Steam Atölye eğitim haritası (Aim DM, Retake, 1v1, Surf/KZ/Bhop, Epidemic `*.epidemic.gg` skin inceleme, 6 Workshop haritası), `11` haritalı etkileşimli Boş Harita Gezme & `freeroam_<map>.cfg` oluşturucu (`de_cache` ve kış `de_cbble` dahil), 4 adımlı `HowTo`/`FAQPage` bağlanma & VAC rehberi eklendi. Son 1 haftanın en çok aranan CS2 konuları için `2` yeni `20` dilli editoryal makale (`cs2-community-servers-empty-map-connect-guide` ve `cs2-dec-2026-update-2027-service-medal-furia-stickers`) + yenilenen haber bandı yayımlandı (`12.117` sayfa, `12.096` kanonik URL).

### v0.15.0

- **Devasa Çok Ülkeli & Özel Modlu CS2 Sunucu Kataloğu (`23` → `59` Kaynaklı Kayıt, `20` Dil):** `7` kategori (`Özel Modlar & ZE/JB` eklendi), `10` bölge filtresi (TR, Batı/Orta Avrupa, İskandinavya, BDT/Doğu Avrupa, Amerika/BR/LATAM, Asya/Okyanusya, MENA/Orta Doğu, Offline `0` Ping), tüm kartlarda görünür `Eklenme / Doğrulama Tarihi` ve doğrudan `cs2studio@haking.tr` bozuk sunucu bildirim mekanizması eklendi (`9` Steam Atölye haritası dahil).
- **20 Dilli "Destek Ol" Çift Seçenekli Modal & "Hakkında / Çerezler" Sayfası (`/about/` ve `/[lang]/about/`):** Sağ üst menüdeki Kahve Ismarla bağlantısı `♥ Destek Ol` düğmesine dönüştürüldü (`SupportModal.astro` — Buy Me a Coffee `buymeacoffee.com/haking` + Steam Trade Offer `partner=1800489426`). `/about/` sayfasında tek kişilik ücretsiz proje hikâyesi, `localStorage`/çerez şeffaflık tablosu, canlı tarayıcı depolaması inceleme/temizleme aracı ve çift destek bölümü eklendi.
- **Pro Crosshair & Ekipman Arşivi (`507` → `515` Doğrulanmış Profil, `536` Tam Donanım/Ekipman Kaydı):** Liquipedia başlık düzeltmeleriyle `rain`, `bLitz`, `MATYS`, `snow`, `aliStair`, `KaiR0N-` doğrulandı, `Techno4K` (EWC 2025 MVP) ve `xKacpersky` eklendi; `534` oyuncu için hesaplanan `cm / 360°`, Raw Input, Windows Sens ve `536` oyuncu için tarihli **Ekipman & Donanım** (Mouse, Mousepad, Monitör, Klavye, Kulaklık, IEM) 20 dilde yayımlandı.
- **3 Yeni 20 Dilli CS2 Sorun Çözümü Makalesi (`14` → `17` Makale/Dil):** Paket kaybı/jitter/mikro-takılma (`cs2-packet-loss-jitter-micro-stutter-fps-fix`), VAC oturum hatası/mikrofon/autoexec (`cs2-vac-unable-to-verify-mic-autoexec-fix`) ve 4:3 Stretched siyah bar NVIDIA/AMD (`cs2-4-3-stretched-black-bars-nvidia-amd-fix`) rehberleri araç bağlantılarıyla yayımlandı (`12.390` sayfa, `12.369` kanonik URL).

### v0.16.0

- **Estetik 5 Gruplu Cam Üst Menü, Kategorili Mobil Çekmece & `Ctrl+K` Hızlı Arama (`BaseLayout.astro`, `QuickSearchModal.astro`, `navV016I18n.js`):** Kalabalık `13` bağlantılı tek satır menü; ferah `5` gruplu (`Ana Sayfa`, `Aim & Config`, `Harita & Sunucu`, `Hesaplayıcılar`, `Espor & Rehber`) cam açılır menülere, `<lg` kategorili mobil çekmeceye ve `18` araç + `12` esporcu kısayolunu anında süzen `Ctrl+K` / `⌘K` Hızlı Arama paletine dönüştürüldü (`global.css` Kiril font önceliği düzeltmesiyle `20/20` dilde `1024px` ve `1280px` sıfır taşma).
- **5 Yeni 20 Dilli CS2 Aracı (`+105` Kanonik URL, `12.495` Statik Sayfa, `12.474` Kanonik URL):**
  - `/sensitivity/` — `8` FPS oyunu arası kesin yaw çevirici (`CS2 ↔ Valorant/Apex/OW2/COD/R6/Fortnite/PUBG`), `cm/360°`, `534` doğrulanmış esporcu canlı eDPI eşleştirici ve `7` adımlı PSA bulucu.
  - `/binds/` — `9` VAC-güvenli Source 2 bind sihirbazı (tuş yakalama, çakışma uyarısı, `binds.cfg` indirme, Autoexec entegrasyonu) + `3` kademeli rekabetçi video FPS matrisi.
  - `/callouts/` — `8` rekabetçi haritada `120` tıklanabilir callout, Quiz seri modu ve canlı SVG önizlemeli `cl_radar_*` özelleştirici (`radar.cfg`).
  - `/trade-up/` — Valve’ın kesin formülüyle `10`’lu skin & `5`’li Covert→Bıçak/Eldiven kontrat float/olasılık hesaplayıcı, FN/MW ters çözücü, `1–5` Armory Pass XP hesaplayıcı ve resmî kasa kümülatif şansları.
  - `/calculators/` — `1` Ocak `2027` Hizmet Madalyası (`1–6`. seviye) haftalık `4×/2×/1×/0.175×` XP hesaplayıcı, `0–30.000+` Premier renk katmanları ve API anahtarsız 64-bit `BigInt` `SteamID64/3/2/AccountID/Trade URL` dönüştürücü.

### v0.17.0

- **3D Spray Arena v2.0:** `28` doğrulanmış CC0 `.ogg` silah/şarjör/AWP bolt/kovan/kafa/adım sesi + kalibre DSP (`arenaAudioEngine.js`), 3D pirinç kovan fırlatma fiziği (`InstancedMesh`), gerçek sağ tık **AWP `1×/2×` dürbün**, `Ctrl` çömelme, Recoil Master modları (`0.5×` Ağır Çekim, Sınırsız Mermi, Sapmasız, Hareketli Hedef), anlık CS2 sens & ses kontrolü ve `20` dilde **Canlı 2D Sprey Telemetri & Kontrol Puanı Analizi** (`sprayArenaV2I18n.js`).
- **2 Yeni 20 Dilli CS2 Stüdyo Aracı (`+42` Kanonik URL, `12.537` Statik Sayfa, `12.516` Kanonik URL):**
  - `/weapons/` — Tüm `30` CS2 silahında yan yana Source 2 hitbox hasarı, mesafe düşüşü, zırh/kask delme, TTK (`ms`), tek kafa mesafesi ve MR12 Kaybetme Bonusu (`$1.400–$3.400`) + 5 kişilik takım buy planlayıcı.
  - `/aim-test/` — Dust2 Orta Kapı AWP Refleks Testi (`ms`), gerçek Source 2 `A↔D` Counter-Strafe hız/frenleme eğitmeni (`<73 u/s` eşiği) ve kayıtlı nişangâhla `30` sn Micro-Flick ısınması.
- **20 Dilde Evrensel `Ctrl+K` Hızlı Arama (`QuickSearchModal.astro`, `navV017I18n.js`):** Türkçe `İ/ı`, Lehçe `ł`, Avrupa aksanları (NFD) ve Arapça elif/hemze normalizasyonu; `20` aracın tamamında yerel anahtar kelimeler, `17` yerelleştirilmiş makale araması, `/data/pro-directory-index.json` üzerinden `515` doğrulanmış esporcuda canlı arama ve klavye ok tuşlarıyla gezinme.

### v0.18.0

- **20 Dilde `1.820` Yerelleştirilmiş `1200×630` WebP Afiş Sistemi (`scripts/build_localized_posters.py`, `src/utils/posterPaths.js`, `public/assets/posters/*`):** Nano Banana ile metinsiz `12` yeni konuya özel master görsel (`home`, `spray-arena`, `weapons`, `sensitivity`, `binds`, `trade-up`, `calculators`, `servers`, `commands`, `performance`, `chickens`, `about`) üretilip mevcut `10` temiz arka planla birleştirildi (`22` master). Playwright Chromium + Pillow hattıyla `20` dilde (`DM Sans`, `Segoe UI`, `Yu Gothic UI`, `Microsoft YaHei UI`, `Malgun Gothic` + yatay aynalanmış gerçek Arapça RTL) `480` çekirdek/dizin/karşılaştırma, `340` editoryal rehber, `500` tarihî Valve Major (gerçek jeton/amblem rozetli) ve `500` Top 25 doğrulanmış pro profil (gerçek SVG retiküllü) afişi üretildi (`dist/` toplam `16.286` dosya < `20.000` Cloudflare sınırı).
- **Tam Görsel SEO, Open Graph & Google Image Sitemaps (`BaseLayout.astro`, `ArticlesWidget.astro`, `ArticleDetailWidget.astro`, `sitemaps/*.xml.ts`):** Her sayfa kendi dilindeki `1200×630` WebP afişine (`og:image`, `og:image:type`, `og:image:alt`, `twitter:image`, JSON-LD `image`) bağlandı; `/articles/` kartları ve rehber kapakları kırpmasız `aspect-[1200/630]` yerel afişlere güncellendi; `24` alt sitemaptaki `12.516/12.516` kanonik URL doğrulanmış `<image:loc>` etiketiyle yayınlandı.

Doğrudan araştırılmış maç presetleri proMatchCrosshairs.json içinde tutulur ve canlı pro kataloğuna birleştirilir. Bu dosya Liquipedia senkronizasyonundan ayrıdır.
