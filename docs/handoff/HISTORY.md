# CS2Studio Teslim ve Değişiklik Geçmişi (HISTORY.md)

En yeni kayıt en üstte tutulur. Otomatik `github-actions[bot]` veri senkronizasyonu commit'leri bir ajana atfedilmez; geçmiş işlerden ajanı Git veya erişilebilir kayıtlardan kesinleştirilemeyenler `"ajan doğrulanamadı"` olarak işaretlenir.

---

## 2026-12-20 — 59 Doğrulanmış Çok Ülkeli Sunucu, 20 Dilli Destek Ol Modalı, Hakkında/Çerezler Sayfası, Pro Ekipman Arşivi ve Top CS2 Sorun Rehberleri (`v0.15.0`)

- **Ajan ve sürüm:** Antigravity, `0.15.0`. Dayanak `main @ bbf3a1d` (`v0.14.0` üstünde).
- **Değişiklik Özeti:**
  - **59 Kaynak Doğrulamalı Çok Ülkeli & Özel Modlu CS2 Sunucusu (`src/data/cs2Servers.js`, `src/utils/serversI18nExtended.js`, `ServersHubWidget.astro`):**
    - `23` olan kayıt sayısı `59`’a çıkarıldı (`7` kategori — **Özel Modlar & ZE/JB** eklendi; `10` bölge filtresi: Global, EU, TR, Batı/Orta Avrupa, İskandinavya, BDT/Doğu Avrupa, Amerika/BR/LATAM, Asya/Okyanusya, MENA/Orta Doğu, Offline `0` Ping). Refrag.gg, Gamers Club (BR/LATAM), Esplay, BrutalCS Nordic, FASTCUP, 5EPlay, B5CSGO, FACEIT Hubs, PopFlash, DatHost, RunAway TR Retake/AWP/ZE/JB, CS2TR.org, KSF Surf, XPLAY Surf/Skins, GhostCap (SEA/OCE), GFLClan ZE, UNLOZE ZE, NiDE.GG, Mapeadores ZE, ZeddY^ SEA, CS2Browser, UPKK, GS4u, CSBoost, GameTracker.ro, MENA yönlendirmesi, CYBERSHOKE Skins ve `3` yeni Steam Atölye haritası (`crashz Viewmodel 3070284069`, `Movement Hub 3355497176`, `surf_utopia NJV 3070544749`) eklendi.
    - Her sunucu kartına görünür `Eklenme Tarihi` (`addedAt`) ve tek tık `Çalışmıyorsa bildir` (`mailto:cs2studio@haking.tr`) bağlantısı + dizin altı topluluk bildirim bandı eklendi.
  - **Sağ Üst "♥ Destek Ol" Çift Seçenekli Modal & 20 Dilli "Hakkında / Çerezler" Sayfası (`SupportModal.astro`, `AboutCookiesWidget.astro`, `supportAboutI18n.js`, `/about/` ve `/[lang]/about/`):**
    - Sağ üstteki Kahve Ismarla düğmesi 20 dilli `♥ Destek Ol` modalına dönüştürüldü (**Kahve Ismarla** `buymeacoffee.com/haking` + **Steam Trade Offer** `partner=1800489426&token=jIoKxNd7`).
    - `/about/` ve `/[lang]/about/` sayfaları (`+21` kanonik URL `core.xml`’de) yayımlandı: tek kişilik ücretsiz/reklamsız proje hikâyesi, `localStorage`/çerez şeffaflık tablosu (`cs2_lang`, `cs2studio_state_v1`, `cs2studio_singapore2026_v1`), sıfır veri satışı / sıfır dış yükleme garantileri, canlı yerel depolama inceleyici & güvenli sıfırlama, çift destek bölümü ve `cs2studio@haking.tr` iletişimi.
  - **Pro Crosshair & Ekipman Arşivi Zenginleştirmesi (`scripts/sync_pro_crosshairs.mjs`, `proGearI18n.js`, `ProCrosshairProfile.astro`):**
    - Liquipedia CC-BY-SA başlık eşleştirmeleri düzeltilerek **`rain`, `bLitz`, `MATYS`, `snow`, `aliStair`, `KaiR0N-`** doğrulandı ve **`Techno4K`** (EWC 2025 MVP) ile **`xKacpersky`** eklendi (`507` → `515` doğrulanmış profil, `1.204` kayıt, `642` benzersiz oyuncu).
    - `534` oyuncu için hesaplanan **`cm / 360°` (`0.022 yaw`)**, **Raw Input**, **Windows Sens** ve `536` oyuncu için tarihli **Ekipman & Donanım Kaydı** (Fare, Mousepad, Monitör, Klavye, Kulaklık, IEM) 20 dilde profillere eklendi.
  - **En Çok Aranan CS2 Sorunlarına 3 Yeni 20 Dilli Rehber (`14` → `17` Makale/Dil, `357` URL):**
    - `cs2-packet-loss-jitter-micro-stutter-fps-fix`, `cs2-vac-unable-to-verify-mic-autoexec-fix`, `cs2-4-3-stretched-black-bars-nvidia-amd-fix` (`Performance Check`, `Config Lab`, `Autoexec`, `Pro Directory` ve `Compare` bağlantılarıyla).
- **Etkilenen Dosyalar:** `src/data/cs2Servers.js`, `src/utils/serversI18nExtended.js`, `src/utils/serversI18n.js`, `src/components/ServersHubWidget.astro`, `src/scripts/serversStudio.js`, `src/utils/supportAboutI18n.js`, `src/components/SupportModal.astro`, `src/components/AboutCookiesWidget.astro`, `src/pages/about.astro`, `src/pages/[lang]/about.astro`, `src/layouts/BaseLayout.astro`, `src/components/LanguageSwitcher.astro`, `src/utils/i18n.js`, `src/pages/sitemaps/core.xml.ts`, `scripts/sync_pro_crosshairs.mjs`, `src/data/proCrosshairs.json`, `src/data/proPlayersMeta.json`, `src/data/proArchiveAudit.json`, `src/utils/proGearI18n.js`, `src/utils/proCrosshairI18n.js`, `src/components/ProCrosshairProfile.astro`, `src/utils/articlesData.js`, `src/data/articles/*.json` (`20` dosya), `src/locales/ru.json`, `src/locales/uk.json`, `public/llms.txt`, `package.json`, `package-lock.json`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `node scripts/validate_tournaments.mjs` (`26/26` PASS, `0` uyarı/hata), `npm run build` (`12.390` sayfa, `dist/` `14.271` dosya < `20.000` Cloudflare sınırı), `verify_v0150_audit.mjs` (`AUDIT_PASS`: `20` dil sıfır İngilizce fallback, `24` alt sitemap / `12.369` kanonik URL, `21` `/servers/`, `21` `/about/`, `357` editoryal makale, `59` sunucu, `515` doğrulanmış pro profili), yerel Playwright (`PASS`: `20/20` dilde `1280px` sıfır üst menü taşması ve görünür Destek Ol düğmesi, Support modalı iki link & Escape, `/tr/about/` & `/ar/about/` RTL, `59` sunucu filtreleri + `specialty`/`asia-oce`/`americas`, `donk` `41.6 cm` + `SteelSeries QcK+` + `HyperX Cloud II`, `Techno4K`, `3` yeni makale, `390px`/`768px` TR & AR RTL sıfır taşma, `0` konsol hatası, `6` ekran görüntüsü görsel kontrolü). Push sonrası canlı `https://cs2studio.haking.tr/` doğrulaması bu teslimde yürütülecektir.
- **Kalan İşler:** Google Search Console ve Bing Webmaster Tools üzerinde yeni `/about/` ve 3 yeni sorun çözümü makalesinin dizinlenmesini takip etmek (ChatGPT/Codex alanı).

---

## 2026-12-20 — 20 Dilli CS2 Topluluk Sunucuları, Boş Harita Gezme Oluşturucu ve Aralık 2026 Trend Makaleleri (`v0.14.0`)

- **Ajan ve sürüm:** Antigravity, `0.14.0`. Dal ve commit: `main @ 262574c` (`cf3fbca` / `v0.13.1` üstünde). Canlı yayın doğrulandı: `Workers Builds: cs2studio` `success` (`2026-12-20T11:28:34Z`, `https://cs2studio.haking.tr/` `app-version="0.14.0"`).
- **Değişiklik Özeti:**
  - **20 Dilli CS2 Topluluk Sunucuları & Boş Harita Gezme Merkezi (`/servers/` ve `/[lang]/servers/`):**
    - `23` kaynak doğrulamalı CS2 sunucusu, topluluk ağı ve Steam Atölye eğitim haritası (`src/data/cs2Servers.js`) `6` kategori (`Aim & DM`, `Retake & Scrim`, `1v1 & AWP`, `Surf, KZ & Bhop`, `Skin İnceleme`, `Atölye 0 Ping`), bölge (`Global/EU/TR/Offline`) ve anlık arama filtresiyle (`?cat=&region=&q=` paylaşılabilir URL, sitemap dışında) sunuldu: CYBERSHOKE, WarmupServer, XPLAY.GG, BrutalCS, PRACC, SurfHeaven (`connect 51.89.8.28:27019`), CS2KZ (tek tık checkpoint bind paketi), Epidemic.gg / CS2Inspects (`8` resmî harita alt alan adı `connect mirage.epidemic.gg`–`vertigo.epidemic.gg`), RunAway TR, XION TR, AXI-S TR, ASGARD TR ve `6` doğrulanmış CS2 Atölye haritası (`Aim Botz 3070244462`, `CSStats 3070389038`, `Recoil Master 3100869952`, `Fast Aim/Reflex 3070758981`, `Yprac Hub 3070715607`, `crashz’ Crosshair v4 3070193546`). Dinamik IP havuzlarında ölü IP yerine resmî canlı sunucu seçiciye yönlendirme yapıldı.
    - `11` resmî CS2 haritası için (`Mirage`, `Dust II`, `Inferno`, `Cache`, `Ancient`, `Anubis`, `Nuke`, `Overpass`, `Train`, `Vertigo`, kış `Cobblestone de_cbble`) etkileşimli **Boş Haritada Gezme & Bağlanma Kodu Oluşturucu** eklendi: `3` hazır profil (`Sadece Boş Gezme`, `Smoke & Bomba`, `Temiz HUD`), özel seçenekler, tek tık kopyalama, `freeroam_<map>.cfg` indirme ve desteklenen `8` haritada çevrimiçi Epidemic skin inceleme kısayolu.
    - Yeni başlayanlar için 4 adımlı **"Nasıl Çalışır? Amacı Ne & Nasıl Bağlanılır?"** rehberi + VAC güvenliği + SSS bölümü (`HowTo`, `FAQPage`, `BreadcrumbList` JSON-LD şemalarıyla) eklendi; masaüstü/mobil ana menü (`1280px`’te `20` dilde sıfır taşma), Ana Sayfa hızlı iş akışları ve Komutlar sayfası çapraz bağlantısı kuruldu.
  - **Son 1 Haftanın CS2 Trendlerine Göre 2 Yeni 20 Dilli Editoryal Makale (`src/utils/articlesData.js`, `src/data/articles/*.json`):**
    - `/articles/cs2-community-servers-empty-map-connect-guide/` (`2026-12-20`) — Topluluk sunucuları, Atölye ID’leri, boş harita gezme ve skin inceleme bağlanma rehberi (`+21` sayfa).
    - `/articles/cs2-dec-2026-update-2027-service-medal-furia-stickers/` (`2026-12-16`) — Valve’ın 16 Aralık 2026 CS2 güncellemesi (FURIA Singapur Şampiyonu imza stickerları ve `%75` Major Mağazası indirimi, `1` Ocak `2027`’de açılacak `2027` Hizmet Madalyası `6` renk katmanı, Cache/Mirage/Inferno düzeltmeleri ve `11` Ocak `2027` Premier 5. Sezon bitişi; `+21` sayfa) ve tüm `20` dilde yenilenen haber bandı (`newsFeed`).
  - **Teknik SEO & Sitemap (`12.117` Statik Sayfa, `12.096` Kanonik URL):** `core.xml` içine `/servers/` (`21` rota, `<lastmod>2026-12-20</lastmod>`) ve `articles.xml` içine `2` yeni makale (`294` editoryal makale URL’si) eklendi; `public/llms.txt` güncellendi.
- **Etkilenen Dosyalar:** `src/data/cs2Servers.js`, `src/utils/serversI18n.js`, `src/utils/serversI18nCore.js`, `src/utils/serversI18nDescriptions.js`, `src/components/ServersHubWidget.astro`, `src/scripts/serversStudio.js`, `src/pages/servers.astro`, `src/pages/[lang]/servers.astro`, `src/utils/i18n.js`, `src/layouts/BaseLayout.astro`, `src/components/LanguageSwitcher.astro`, `src/components/HomeDashboardWidget.astro`, `src/components/CommandsWidget.astro`, `src/pages/sitemaps/core.xml.ts`, `src/utils/articlesData.js`, `src/data/articles/*.json` (`20` dosya), `src/locales/ru.json`, `src/locales/uk.json`, `public/llms.txt`, `package.json`, `package-lock.json`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `node scripts/validate_tournaments.mjs` (`26/26` PASS, `0` uyarı/hata), `npm run build` (`12.117` sayfa, `dist/` `13.998` dosya < `20.000` Cloudflare sınırı, `ServersHubWidget` `2.68 kB` gzip), `20` dil (`129` anahtar/dil + `14` makale/dil, `0` fallback) + `24` sitemap (`12.096` kanonik URL, `294` `articles.xml`, `21` `/servers/`) + `HowTo`/`FAQPage`/`hreflang` + `94` `<img>` denetimi (`0` hata), yerel Playwright (`20/20` dilde `1280px` sıfır üst menü taşması, Boş Harita Oluşturucu `de_cbble`/`de_mirage`/Utility/Clean HUD + gerçek pano kopyalama + `freeroam_de_mirage.cfg` indirme, kategori/bölge/arama + URL reload kalıcılığı, `390px`/`768px` TR & AR RTL sıfır taşma, `0` konsol hatası, `6` ekran görüntüsü görsel kontrolü). **Canlı Üretim Doğrulaması (`https://cs2studio.haking.tr/`):** `Workers Builds: cs2studio` `success` (`2026-12-20T11:28:34Z`), canlı Playwright `LIVE_PASS` (`live_app_version="0.14.0"`, `24` alt sitemap, `21` `/servers/`, `294` makale, `21` `hreflang`, `HowTo` + `FAQPage` JSON-LD, `/tr/servers/` `23` kart + `de_cbble`/`de_mirage` Boş Harita Oluşturucu + `connect mirage.epidemic.gg` + `?cat=aim` filtre, `/ru/servers/` `1280px` sıfır üst menü taşması, `/tr/articles/...` her `2` yeni makale, `390px`/`768px` TR & AR RTL sıfır taşma, `/llms.txt` + `/robots.txt` HTTP `200`, `0` konsol/HTTP hatası).
- **Kalan İşler:** Google Search Console ve Bing Webmaster Tools üzerinde yeni `/servers/` rotalarının ve `2` yeni makalenin dizinlenmesini takip etmek (ChatGPT/Codex alanı).

---

## 2026-12-13 — Turnuvalar Arşivi Görsel Geri Kazanımı, Ortak Swiss/Playoff Ağaçları ve Doğrulanmış Valve Dönem Varlıkları (`v0.13.1`)

- **Ajan ve sürüm:** Antigravity, `0.13.1`. Dayanak `main @ f05de0e` (`v0.13.0` + `997ba71` eski `SingaporeMajorWidget.astro` görsel referansı korunarak).
- **Değişiklik Özeti:**
  - **Orijinal 6 Sütunlu PGL Swiss Ağacı ve Bağlantılı Playoff Ağacı Tüm Uygun Turnuvalara Geri Getirildi (`SwissTreeBracket.astro`, `PlayoffsTreeBracket.astro`, `GslGroupsBoard.astro`, `tournamentTreeConnectors.js`):**
    - `997ba71`’deki 6 sütunlu yatay PGL Swiss ağacı (`TUR 1`–`FİNAL`, `0–0`..`2–2` skor havuzları, yalnızca doğrulanmış havuz akışları arasında çizilen `18` ortogonal SVG bağlantı, kızıl `TUR ATLADI 3–0 / 3–1 / 3–2` ve koyu arduvaz `ELENDİ 0–3 / 1–3 / 2–3` sonuç kutuları, dönem takım logoları ve kısaltmaları) **PGL Major Singapore 2026** dahil `18` Swiss Major’ın tamamında (`34` Swiss aşaması) ortak bileşen olarak geri getirildi; mobilde (`390px`/`768px`) kontrollü yatay kaydırma, tur hızlı atlama düğmeleri ve ikincil Maç Listesi görünümü eklendi.
    - `25` Valve Major’ın tamamında gerçek eşleşme yolunu izleyen bağlantılı Playoff ağacı (`QF0+QF1→SF0`, `QF2+QF3→SF1`, `SF0+SF1→GF`, `6` SVG bağlantı, dönem logoları, seri/harita skorları ve kazanan vurgusu; üçüncülük maçı yalnızca oynanan etkinliklerde ayrı kartla) kuruldu.
    - `2013–2016` klasik Major’larında gerçek tarihî **GSL Grup Aşaması** (`Group A..D`), **`2020 RMR`**’de ise gerçek `3` katmanlı bölgesel sıralama (`Legends / Challengers / Contenders`) korundu.
    - Tüm aşama sekmeleri, ağaç başlıkları ve Singapur salt okunur `"Tahminlerim"` aşama etiketleri `20` dile yerelleştirildi (`src/utils/tournamentsTreeI18n.js`; Türkçe görünümdeki çevrilmemiş `"Stage 1"` / `"Playoffs"` dizgileri tamamen kaldırıldı).
    - `TournamentDetailWidget.astro` içindeki koşullu Astro `<script>` kaldırma hatası düzeltildi (`singaporeArchivePicks.js` yalnızca `SingaporeMajorWidget.astro` içinde yüklenir; `25` tarihî turnuva sayfası yalnızca `1.46 kB` gzip ağaç scripti taşır).
  - **Aslanlı Referans Karttan Türetilen Merkez Kartları ve `568` Doğrulanmış Resmî Valve WebP Varlığı (`scripts/sync_tournament_assets.py`, `scripts/enrich_tournaments_v0131.mjs`):**
    - `TournamentsHubWidget.astro` kartları ana sayfadaki aslanlı Singapur kartından türetildi: solda etkinlik kimliği amblemi (Singapur’da `/assets/major/singapore2026_lion.svg` korundu), başlık/şehir/tarih, ayrı doğrulanmış oyun içi Jeton/Kupa rozeti (amblemle birleştirilmeden), arka planda ölçülü dönem dokusu ve altta 3 sütunlu şampiyon/finalist/ödül + oyun içi içerik özeti.
    - Valve Steam Economy / CS2 Panorama birincil kataloğundan doğrulanan **`568` yerel WebP varlığı** (`public/assets/tournaments/{coins,emblems,teams}/`, atıf: `public/models/THIRD_PARTY_NOTICES.md`) indirildi ve optimize edildi: `25` edisyona özgü Jeton/Kupa (`12` Elmas Jeton `2019–2026`, `11` Altın Pick’Em Kupası `2014–2018`, `2` Şampiyonluk Kupası `2013–2014`; `2020-rmr` için sahte jeton üretilmedi, `coin: null`), `24` edisyona özgü Etkinlik Amblemi + gerçek `2020 RMR Legends Sticker Capsule` ve **`519` edisyona özgü takım çıkartması** (`Katowice 2014`–`Cologne 2026` + `2020 RMR`), artı Singapur 2026’nın `32` yerel vektör takım logosu.
  - **Döneme Göre Takım Kimliği ve Doğrulama:** Her takım katılımında `id`, `publishedName`, `shortName`, `logo`, `logoStatus` ve `logoSource` ayrıldı (`mousesports` vs `MOUZ`, klasik altın `NIP` vs modern `NIP`, `Outsiders`, `THE ONE` / `1win`); Valve’ın takım çıkartmalarını henüz çıkarmadığı **`DreamHack Winter 2013`** etkinliğindeki `16` takım dürüstçe `logo: null, logoStatus: 'unverified_era_asset'` olarak dönem kısaltmasıyla gösteriliyor. `v0.13.0` kapalı arşiv davranışı (`26` rota, `24` alt sitemap / `12.033` kanonik URL, `0` Singapur polling, salt okunur `Tahminlerim`) eksiksiz korundu.
- **Etkilenen Dosyalar:** `scripts/sync_tournament_assets.py`, `scripts/enrich_tournaments_v0131.mjs`, `scripts/validate_tournaments.mjs`, `public/assets/tournaments/{coins,emblems,teams}/*` (`568` WebP), `public/models/THIRD_PARTY_NOTICES.md`, `src/data/tournaments/*.json` (`27` dosya), `src/utils/tournamentsTreeI18n.js`, `src/components/SwissTreeBracket.astro`, `src/components/PlayoffsTreeBracket.astro`, `src/components/GslGroupsBoard.astro`, `src/scripts/tournamentTreeConnectors.js`, `src/components/TournamentsHubWidget.astro`, `src/components/TournamentDetailWidget.astro`, `src/components/SingaporeMajorWidget.astro`, `src/scripts/singaporeArchivePicks.js`, `package.json`, `package-lock.json`, `src/layouts/BaseLayout.astro`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `node scripts/validate_tournaments.mjs` (`26/26` PASS, `0` uyarı, `0` hata — tüm amblem/jeton/takım logosu dosyaları, çapraz-edisyon sızıntısı yokluğu, Swiss havuz & Playoff yolu matematik kanıtı), `node scripts/sync_major_data.mjs` (`0` ağ isteği atlama), `npm run build` (`12.054` sayfa, `dist/` `13.934` dosya < `20.000` Cloudflare sınırı), `20` dil + `24` sitemap (`12.033` kanonik URL, `546` `tournaments.xml`) + `2.588` `<img>` statik denetimi (`0` kırık), yerel Playwright `1280px`/`768px`/`390px` (TR/AR RTL sıfır taşma, Singapur Playoff `6` & Aşama 3 `18` SVG bağlantı, Cologne 2026 `18` SVG bağlantı, DreamHack 2013 GSL/monogram, Katowice 2014 dönem çıkartmaları, 2020 RMR kapsül/jetonsuz bölgesel tablo, Singapur `4.5s` `0` polling, salt okunur yerelleştirilmiş `Tahminlerim`, `0` konsol hatası, öncesi/sonrası `10` ekran görüntüsü görsel kontrolü). Push sonrası canlı `https://cs2studio.haking.tr/` doğrulaması bu teslimde yürütülecektir.
- **Kalan İşler:** `DreamHack Winter 2013`’teki `16` takım için Valve oyun içi çıkartması bulunmadığından resmî dönem logosu yalnızca lisans/izin doğrulanırsa eklenebilir; Google Search Console ve Bing Webmaster Tools dizin takibi ChatGPT/Codex alanındadır.

---

## 2026-12-13 — 20 Dilli Turnuvalar Merkezi ve Kapatılmış Singapur Major 2026 Sonuç Arşivi (`v0.13.0`)

- **Ajan ve sürüm:** Antigravity, `0.13.0`. Dayanak `main @ 997ba71` (`v0.12.1` + son otomatik `github-actions[bot]` Singapur final senkronizasyonu korunarak).
- **Değişiklik Özeti:**
  - **PGL Major Singapore 2026 Kapatıldı (`/singapore-major/` ve `/[lang]/singapore-major/`):** Resmî final sonuçları sabitlendi (Şampiyon **FURIA 3–1 Natus Vincere** — `Dust II 13–5, Ancient 13–7, Inferno 8–13, Cache 13–4`, MVP **Danil "molodoy" Golubenko**; 3.’lük **G2 Esports 2–1 THE ONE**, `1win` resmî yayın/Valve adlandırması normalleştirildi). Üstte şampiyon, final skoru ve Playoff tablosu; altta Stage 1–3 Swiss maçları, maç kanıtlı elenmeler ve ayrı Oyun İçi İçerikler bölümü (`JS` kapalıyken de okunabilir statik HTML) yer alıyor. Yeni Pick’Em girişi, madalya hedefi, What-If/Monte Carlo simülasyonu, canlı rozet/yeşil nokta ve istemci polling’i tamamen kaldırıldı. Mevcut `localStorage['cs2studio_singapore2026_v1']` kayıtları silinmeden `src/scripts/singaporeArchivePicks.js` ile salt okunur `"Tahminlerim"` panelinde resmî sonuçlarla karşılaştırılıyor. `.github/workflows/sync-major.yml` zamanlanmış `cron` tetikleyicisi kaldırıldı (yalnız manuel `workflow_dispatch`); `scripts/sync_major_data.mjs` arşivlenmiş etkinliği ağ isteği yapmadan atlar (manuel düzeltme: `--force`); `functions/api/singapore-live.js` `410 Gone` döner.
  - **20 Dilli Turnuvalar Merkezi (`/tournaments/`, `/[lang]/tournaments/`, `/tournaments/[slug]/`, `/[lang]/tournaments/[slug]/`):** Masaüstü ve mobil ana menüdeki yeşil noktalı `"Singapur 2026"` bağlantısı `20` dilde `"Turnuvalar"` (`Tournaments` / `البطولات` vb.) ile değiştirildi. En yeni etkinlikler üstte olmak üzere özgün bilet biçimli kartlar (koyu antrasit/kehribar tipografi, kesik dikiş/çentik, Nano Banana `public/assets/editorial/tournaments/` kapakları, kartın tamamında erişilebilir bağlantı) ve doğrulanmış veriden üretilen boş-seçeneksiz filtreler (`Tümü 26`, `Sadece Major 25`, `Sticker kapsülü 23`, `Pick’Em 23`, `İzleyici Bileti 12`, yıl seçimi, arama; paylaşılabilir `?filter=&year=&q=` URL kalıcılığı) eklendi.
  - **26 Doğrulanmış Etkinlikten Oluşan Statik Arşiv (`src/data/tournaments/`):** Valve Steam News birincil duyuruları (`ISteamNews/GetNewsForApp/v2/?appid=730`), Liquipedia ve Wikipedia (EN/DE) çapraz kontrolüyle `2013–2026` arasındaki tüm **`25` resmî Valve Major’ı** (en yeni `6` CS2 Major’ı dahil) + resmî Valve sticker kapsülü yayımlanan **`2020 RMR`** etkinliği (`isMajor: false`, tek şampiyon olmadan) toplam `1.478` maç ve `591` takım koşusuyla statik JSON’lara aktarıldı. Her etkinlikte gerçek tarihî aşama adları, maç kanıtlı elenmeler (Swiss tur + G–M kaydı dahil), ayrı nötr `"Oyun içi içerikler"` bölümü (Cologne 2026 & Singapore 2026 için kapsülsüz Major Mağazası doğrudan sticker politikası dahil) ve kaynak/doğrulama tarihleri kayıtlıdır.
  - **Teknik SEO & Sitemap (`24` alt sitemap, `12.033` kanonik URL):** `/sitemaps/tournaments.xml` (`546` kanonik URL, gerçek `<lastmod>`, `21` `hreflang`/`x-default`, `<image:image>`) `/sitemap.xml` indeksine eklendi; `core.xml`’den `tournaments` hariç tutularak sıfır yinelenme sağlandı; `/tournaments/pgl-major-singapore-2026/` için `public/_redirects` üzerinde `301` → `/singapore-major/` tanımlandı; `SportsEvent` `EventCompleted` ve `BreadcrumbList` şemaları güncellendi.
- **Etkilenen Dosyalar:** `.github/workflows/sync-major.yml`, `scripts/sync_major_data.mjs`, `scripts/build_tournaments_archive.mjs`, `scripts/validate_tournaments.mjs`, `functions/api/singapore-live.js`, `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`, `src/utils/singaporeMajorData.js`, `src/data/tournaments/*.json` (`27` dosya), `public/assets/editorial/tournaments/*.webp` (`8` dosya), `src/utils/tournaments.js`, `src/utils/tournamentsI18n.js`, `src/scripts/singaporeArchivePicks.js`, `src/components/TournamentsHubWidget.astro`, `src/components/TournamentDetailWidget.astro`, `src/components/SingaporeMajorWidget.astro`, `src/components/HomeDashboardWidget.astro`, `src/components/CrosshairStudioWidget.astro`, `src/components/LanguageSwitcher.astro`, `src/layouts/BaseLayout.astro`, `src/utils/i18n.js`, `src/locales/*.json` (`20` dosya), `src/pages/tournaments/*`, `src/pages/[lang]/tournaments/*`, `src/pages/singapore-major.astro`, `src/pages/[lang]/singapore-major.astro`, `src/pages/sitemap.xml.ts`, `src/pages/sitemaps/core.xml.ts`, `src/pages/sitemaps/tournaments.xml.ts`, `public/_redirects`, `public/llms.txt`, `package.json`, `package-lock.json`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `node scripts/validate_tournaments.mjs` (`26/26` PASS, `0` uyarı, `0` hata), `node scripts/sync_major_data.mjs` (arşiv atlama + `0` ağ isteği), `npm run build` (`12.054` statik sayfa, `0` hata), `20` dil + `24` sitemap (`12.033` benzersiz kanonik URL, `546` `tournaments.xml`, `0` yinelenen/`?`/redirect sızıntısı) + canonical/`hreflang`/no-JS statik denetimi, yerel Python Playwright `390px` & `768px` (TR/AR RTL sıfır taşma, filtre + paylaşılabilir URL reload kalıcılığı, bilet kartından detaya geçiş, mobil menüde yeşil noktasız `Turnuvalar`/`البطولات`, Singapur salt okunur `Tahminlerim` gerçek takım adlarıyla, `4.5s` beklemede `0` sonuç-servisi isteği, dokunulmamış `localStorage`, boş `localStorage` dürüst uyarısı, `JS` kapalı tam okunabilirlik, `6` ekran görüntüsü görsel kontrolü). Push sonrası canlı `https://cs2studio.haking.tr/` doğrulaması bu teslimde yürütülecektir.
- **Kalan İşler:** Google Search Console ve Bing Webmaster Tools üzerinde yeni `/sitemaps/tournaments.xml` dizin takibi ChatGPT/Codex alanındadır (mevcut `v0.12.1` Donk & XANTARES arama takibi korunur).

---

## 2026-12-13 — Donk ve XANTARES arama içeriği

- **Ajan ve sürüm** ChatGPT/Codex, 0.12.1. Dayanak 623b2f9.
- **Teslim** Arşiv senkronizasyonundan ayrı kaynaklı iki Singapur Major preset'i. Donk, TinyBoost Dust II demo kodu, 11 Aralık. XANTARES, ProSettings Mirage değerlerinden üretilen kod, 6 Aralık. HLTV maç bağlamı, ayar kaynakları ve eski preset'ler korunur.
- **SEO** EN/TR başlık, açıklama ve dönem karşılaştırması güncellendi. Makale yayım/güncelleme tarihi ile gözlem tarihi ayrıldı. Eski preset tarihleri player sitemap lastmod olarak gönderilmiyor.
- **Ölçüm** Donk ve XANTARES oyuncu sorgularındaki gösterim, konum ve tıklamayı Search Console'da takip et. Rakiplerde daha yakın maç ve ayar kaynakları görüldü. Sıralama nedeni ve artışı doğrulanmadı.

---

## 2026-12-13 — Tam Sayfalı Oyuncu Dizini, Kaynaklı Dönem Belirginleştirme ve 20 Dilli Yan Yana Crosshair Karşılaştırması (`v0.12.0`)

- **Ajan ve sürüm:** Antigravity, `0.12.0`. Dayanak `main @ 8447306` (`v0.11.0`).
- **Değişiklik Özeti:**
  - **Pro Oyuncu Dizini — `64` Sonuç Sınırı Kaldırıldı (`ProPlayerDirectory.astro`):** Eski `hits.slice(0, 64)` kesintisi kaldırılarak tüm filtrelenmiş eşleşmeleri kapsayan istemci tarafı sayfalama (`32` kart/sayfa) eklendi. Aralık ve toplam (`487 sonuçtan 65–96 arası gösteriliyor`), ilk/son sayfa dahil kompakt sayfa düğmeleri, filtre/arama değişiminde sayfa 1’e dönüş, `0` sonuç sıfırlama paneli ve `/data/pro-directory-index.json` yükleme hatasında anlaşılır uyarı + `Yeniden dene` düğmesi kuruldu. Mevcut taranabilir statik dizin sayfaları (`/crosshair/players/` ve `page/2..16/`) korundu; geçici filtre durumları sitemap’e girmez.
  - **Oyuncu Profilleri — Kaynaklı Dönemler Belirginleştirildi (`ProCrosshairProfile.astro`):** Her dönem seçici düğmesinde metinle `Kaynaklı` veya `Kaynak doğrulaması bekliyor` durumu gösteriliyor (renk tek başına durum belirtmez). Üst özet şeridi (`#pro-hero-source-pill`) ve varsayılan dönem bloğu aynı kaydı anlatıyor (ör. XANTARES’te tıklama yapmadan `2024-03-01` `Eternal Fire` `✓ Kaynaklı` kaydı ile `2026` `Aurora` `Kaynak doğrulaması bekliyor` kaydının farkı doğrudan okunabiliyor). Paylaşım kodunun yanında gözlem tarihi, dönem takımı ve doğrudan kaynak bağlantısı yer alıyor; dönem değişince önizleme, kod, tarih, takım, kaynak durumu, `?preset=` editör bağlantısı ve karşılaştırma bağlantısı birlikte güncelleniyor. Arapça RTL’de ISO tarihleri `<bdi dir="ltr">` ile korunuyor.
  - **Yan Yana Crosshair Karşılaştırması (`/crosshair/compare/` ve `/[lang]/crosshair/compare/`):** Oyuncu profillerinden, Pro Oyuncu Dizininden ve Crosshair Editörü / Pro Veritabanından ulaşılabilen bağımsız karşılaştırma aracı (`CrosshairCompareWidget.astro`, `crosshairCompareStudio.js`) eklendi (`noindex, follow`, sitemap dışında). İki farklı oyuncu veya aynı oyuncunun iki dönemi aynı harita fonunda (`11` CS2 haritası + koyu/açık test duvarı) ve aynı ölçekte (`1×` / `1.5×` / `2×`), mevcut `drawCrosshairOnCanvas` çizicisiyle (`crosshairCanvas.js` ölçek düzeltmesiyle) yan yana çiziliyor. Kompakt fark tablosu farklı ayarları metinle (`Farklı`/`Aynı`) vurguluyor; iki preset aynıysa açık bilgi şeridi gösteriliyor. Her tarafta oyuncu, dönem/tarih, oyun sürümü, metinle kaynak durumu, bağımsız `Kodu kopyala` ve kayıt kimliğiyle zararsız `Bu ayarı editörde aç` bağlantısı bulunuyor; `Tarafları değiştir`, `Temizle`, paylaşılabilir `?a=&b=` bağlantısı ve geçersiz kimlik kurtarma destekleniyor. Karşılaştırma ve editöre geçiş kullanıcının `localStorage`’daki kayıtlı crosshair ayarını değiştirmez.
  - **20 Dil Kapsamı (`src/utils/proV012I18n.js`):** `SUPPORTED_LANGUAGES` içindeki tüm `20` dil için `43` yeni anahtar eksiksiz ve İngilizce fallback’siz tamamlandı (`ar` RTL + `LTR` kod/tarih dahil).
- **Etkilenen Dosyalar:** `src/utils/proV012I18n.js`, `src/utils/proCrosshairI18n.js`, `src/utils/crosshairCanvas.js`, `src/components/ProPlayerDirectory.astro`, `src/components/ProCrosshairProfile.astro`, `src/components/CrosshairCompareWidget.astro`, `src/components/CrosshairStudioWidget.astro`, `src/components/ProDatabaseSection.astro`, `src/scripts/crosshairCompareStudio.js`, `src/scripts/proDatabaseWidget.js`, `src/pages/crosshair/compare.astro`, `src/pages/[lang]/crosshair/compare.astro`, `src/layouts/BaseLayout.astro`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md`, `public/llms.txt`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `npm run build` (`11.508` statik sayfa; `11.487` kanonik URL `23` alt sitemap’te, `0` compare/query sızıntısı, `21` `noindex, follow` karşılaştırma sayfası), `20` dil × `43` yeni anahtar fallback denetimi (`0` ihlal), yerel Python Playwright `390px` & `768px` (Aktif filtrede `487` oyuncunun tamamında `16` sayfa sıfır tekrar tarama, `65–96` sayfa 3 & son sayfa, `0` sonuç, tek sonuç, sıfırlama, ağ hatası + yeniden dene; XANTARES kaynaklı/doğrulama bekleyen dönem rozetleri & geçiş; iki `donk` dönemi, `donk–XANTARES` yan yana tuval/fark tablosu, aynı preset uyarısı, geçersiz ID kurtarma, tarafları değiştir, temizle, gerçek pano kopyalama, `?preset=` ile `localStorage` korumalı editör geçişi, dil geçişinde `?a=&b=` korunması, TR/EN/AR/FI sıfır taşma ve TR/EN/AR ekran görüntüsü görsel kontrolü). Push sonrası canlı `https://cs2studio.haking.tr/` doğrulaması bu teslim adımında tamamlanacaktır.
- **Kalan İşler:** Kalan `133` arşiv oyuncusu için birincil/tarihli kaynak doğrulaması; Google Search Console ve Bing Webmaster Tools takibi ChatGPT/Codex alanındadır.

---

## 2026-12-13 — 20 Dilli Kaynaklı Pro Crosshair Arşivi, Oyuncu Dizini, Banana Afişler ve Modüler Sitemap Index (`v0.11.0`)

- **Ajan ve sürüm:** Antigravity, `0.11.0`. Dayanak `main @ 1201429` (`v0.10.0`).
- **Değişiklik Özeti:**
  - **20 Dilli Oyuncu Profilleri (`507` Doğrulanmış Profil · `10.647` Sayfa):** `v0.10.0`’daki 7 oyuncu rehberi (`donk`, `m0NESY`, `ZywOo`, `s1mple`, `NiKo`, `XANTARES`, `ropz`) mevcut URL’leri korunarak `20` dilin tamamına genişletildi ve Liquipedia CC-BY-SA üzerinden kimlik-korumalı biçimde doğrulanan toplam **`507`** aktif (`485`) ve emekli (`22`) oyuncu için aynı yapıda profil sayfası üretildi. Kalıcı kanonik slug’lar kullanıldı; `nbk-`→`nbk`, `hunter-`→`hunter`, `dev1ce`→`device`, `get_right`→`get-right`, `kair0n-`→`kair0n`, `gxx-`→`gxx`, `slaxz-`→`slaxz`, `leo_drk`→`leo-drk` için `public/_redirects` üzerinde kalıcı `301` yönlendirmeleri tanımlandı.
  - **Kaynaklı Veri Arşivi & Denetim (`scripts/sync_pro_crosshairs.mjs`):** `640` benzersiz oyuncu (`1.196` kayıt) denetlendi; bozuk `dpi: "[object Object]"` / `"null"` temizlendi, `eDPI` yalnızca sayısal `DPI × Hassasiyet` mevcutsa hesaplanıp `"Hesaplanan değer"` olarak etiketlendi, farklı tarihli fare/ekran kayıtları (`526` fare, `528` ekran) ayrı tarihli kartlar olarak korundu, `CS2` (2023-09-27 sonrası) ve `CS:GO` ayrıldı, doğrulama bekleyen **`133`** oyuncu için sahte profil açılmadı.
  - **Sunucu Tarafı Oyuncu Dizini & Zararsız Editör Önizlemesi:** `/articles/` yalnızca `12` editoryal rehbere ayrıldı; Crosshair içinde `16` sayfalı taranabilir dizin (`/crosshair/players/` ve `/[lang]/crosshair/players/page/2..16/`, toplam `336` sayfa) ve URL üretmeyen bellek içi filtre (`/data/pro-directory-index.json`) kuruldu. Editörde `?preset={recordId}` parametresi kayıtlı `localStorage` ayarını sessizce değiştirmeden önizleme şeridi (`Stüdyoma kaydet` / `Kayıtlı ayarıma dön`) ile çalışır; dönemler arası parametre farkları (`computeEraDiff`) gösterilir.
  - **Google Banana Afiş Sistemi (`scripts/build_editorial_covers.py`):** Metinsiz/logosuz `4` temalı Google Banana `1200×630` + `640×336` WebP kapakları (`pro-directory-arena`, `pro-guides-stage`, `pro-maps-tactical`, `pro-archive-heritage`), her doğrulanmış oyuncu için kendi retikülünü veri üzerinden çizen **`507`** `1200×630` WebP OG paylaşım kapağı (`/assets/editorial/players/{slug}-og.webp`) ve `20` dilde (`ar` RTL, `ja`, `zh`, `ko` Noto Sans font destekli) yerelleştirilmiş sayfa içi afişler eklendi.
  - **Modüler Sitemap Index (`/sitemap.xml`):** `23` alt sitemap (`core.xml`, `articles.xml`, `players-root.xml`, `players-[lang].xml` × 20) ile **`11.487`** benzersiz canonical URL, karşılıklı `21` `hreflang`/`x-default`, gerçek `<lastmod>` ve `520` doğrulanmış `<image:image>` üretildi.
- **Etkilenen Dosyalar:** `scripts/sync_pro_crosshairs.mjs`, `scripts/build_editorial_covers.py`, `src/data/proCrosshairs.json`, `src/data/proPlayersMeta.json`, `src/data/proArchiveAudit.json`, `src/utils/proCrosshairs.js`, `src/utils/proPlayersServer.js`, `src/utils/proCrosshairI18n.js`, `src/utils/proCrosshairArticles.js`, `src/utils/proDirectory.js`, `src/utils/articlesData.js`, `src/utils/crosshairCanvas.js`, `src/components/ProCrosshairProfile.astro`, `src/components/ProPlayerDirectory.astro`, `src/components/ProCrosshairGuides.astro`, `src/components/ArticleDetailWidget.astro`, `src/components/CrosshairStudioWidget.astro`, `src/components/ProDatabaseSection.astro`, `src/scripts/crosshairStudio.js`, `src/scripts/proDatabaseWidget.js`, `src/layouts/BaseLayout.astro`, `src/styles/global.css`, `src/pages/crosshair/players/*`, `src/pages/[lang]/crosshair/players/*`, `src/pages/data/pro-directory-index.json.ts`, `src/pages/sitemap.xml.ts`, `src/pages/sitemaps/*`, `public/_redirects`, `public/assets/editorial/*`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md`, `public/llms.txt`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `npm run build` (`11.487` sayfa, `dist/` `12.785` dosya), tam veri/slug/redirect/20-dil/23-sitemap/HTML denetimi, Playwright `390px` & `768px` (`TR`, `EN`, `FI`, `AR` RTL + `JA`/`ZH`/`KO` görsel inceleme, dönem değiştirme, gerçek pano kopyalama, zararsız `?preset=` önizleme/geri yükleme/kaydetme, dizin filtresi, dil seçici) ve canlı yayın doğrulaması.
- **Kalan İşler:** Kalan `133` arşiv oyuncusu için birincil/tarihli kaynak doğrulaması; Search Console, Bing Webmaster Tools ve dış tanıtım takibi ChatGPT/Codex alanındadır.

---

## 2026-12-13 — Profesyonel CS2 crosshair rehberleri

- **Ajan ve sürüm** ChatGPT/Codex, 0.10.0, main @ 1f0b7bd tabanlı.
- **Teslim** donk, m0NESY, ZywOo, s1mple, NiKo, XANTARES ve ropz için EN/TR yazıları. Arşiv kodları ve retiküller statik HTML’de yer alıyor. Editör bağlantıları oyuncu filtresini açıyor.
- **SEO** Makaleler ve Crosshair’den HTML bağlantıları. Uygun dil alternatifleri, iki özgün paylaşım kapağı ve 525 sitemap URL’si.
- **Doğrulama** 525 sayfa derlendi. 390/768 px Playwright, gerçek pano, mobil taşma, filtre, sıfırlama ve klavye odağı kontrol edildi.
- **Ölçüm** Google/Bing dizin ve oyuncu sorguları dağıtım sonrası ayrı takip edilir. Arşiv sürümleri güncel maç ayarı olarak etiketlenmez.

---

## 2026-12-13 — `v0.9.0` Canlı QA Düzeltmeleri ve Major `rev 3480746` Senkronizasyonu (`0.9.0`)

- **Ajan ve sürüm:** Antigravity, `0.9.0`. Dayanak `main @ 1a343bf` (`https://cs2studio.haking.tr/` canlı yayında doğrulandı).
- **Değişiklik Özeti:**
  - Canlı `https://cs2studio.haking.tr/` tarayıcı denetiminde saptanan `1280px` (`xl`) masaüstü üst menü yatay kırpılması (`en` `28px`, `tr` `50px`) `BaseLayout.astro` ve `LanguageSwitcher.astro` ile giderildi (tüm `20` dilde `1280px` ve `1440px`’te sıfır taşma).
  - Canlı `19` rota mobil (`390px`) taramasında yakalanan `/crosshair/` ve `/spray-arena/` `65px` yatay taşması (`ProDatabaseSection.astro` share-code satırı ve `SprayArenaWidget.astro` mod düğmeleri) `flex-wrap` + `min-w-[160px]` ile giderildi.
  - Türkçe Singapur Major metinlerindeki `"3. Lük"` yazımları `"Üçüncülük"` olarak düzeltildi (`src/locales/tr.json`).
  - PGL Major Singapore 2026 snapshot’ı `2026-12-13T12:34:05.536Z` (`Liquipedia rev 3480746`: Büyük Final Bo5 `FURIA Esports 2–0 Natus Vincere`, `Dust II 13–5, Ancient 13–7` canlı) olarak güncellendi.
- **Etkilenen Dosyalar:** `src/layouts/BaseLayout.astro`, `src/components/LanguageSwitcher.astro`, `src/components/ProDatabaseSection.astro`, `src/components/SprayArenaWidget.astro`, `src/locales/tr.json`, `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`, `docs/handoff/LATEST.md`, `docs/handoff/HISTORY.md`.
- **Yapılan Doğrulamalar:** `npm run build` (`504` sayfa), `20` dil parite/temiz sekme denetimi, birim + `504` HTML/sitemap doğrulaması, yerel Playwright `1280px`/`1440px` (`20` dilin tamamında `nav.overflow === false`), `390px` `/tr/crosshair/`, `/tr/spray-arena/`, `/en/crosshair/`, `/ar/crosshair/` sıfır taşma ve `390px`/`768px` tam akış testi. Canlı yayın (`1a343bf` ve bu düzeltme commit’i) `https://cs2studio.haking.tr/` üzerinde Playwright ile doğrulandı.
- **Kalan İşler:** Büyük Final Bo5 bitişi sonrası şampiyon güncellemesi (`.github/workflows/sync-major.yml` veya `sync_major_data.mjs`); Google Search Console, Bing Webmaster Tools ve Reddit işlemleri ChatGPT/Codex’e aittir.

---

## 2026-12-13 — Singapur Major Sonuç Arşivi ve Bağımsız 20 Dilli CS2 Config Lab (`v0.9.0`)

- **Ajan ve sürüm:** Antigravity, `0.9.0`. Dayanak `feat/v0.8.0 @ 5065057` (`origin/main @ 9f33890` üstünde), geliştirme dalı `feat/v0.9.0`.
- **Değişiklik Özeti:**
  - **Singapur Major Sonuç Arşivi:** 20 dilde sekme adları yalnızca `1. Aşama`, `2. Aşama`, `3. Aşama`, `Playofflar` (`Stage 1..3`, `Playoffs`) olarak temizlendi; `"3. Aşama (Bitti)"`, `"Playofflar (10 Ara)"`, `"10 Ara Başlar"` çeviri anahtarları ve JS fallback’leri kaldırıldı. Üst başlık, durum rozeti, sayfa meta/şeması ve menü canlı noktası veriye bağlandı (yalnız gerçek canlı maçta `LIVE`, turnuva bitince arşiv görünümü). Şampiyon/Büyük Final özeti ve Playoff tablosu en üste alındı; kayıtlı Pick’Em, madalya ve What-If simülatörü ikincil alana (`#major-secondary-pickem-zone`) taşındı ve simülasyon modu açık uyarı şeridiyle resmi sonuçlardan ayrıştırıldı. Son senkronizasyon `2026-12-13T12:24:38.055Z` (Playoffs revid `3480745`: 3.’lük `G2 2–1 1win (The One)` bitti; Büyük Final Bo5 `FURIA vs Natus Vincere` `1–0` canlı, `Dust II 13–5, Ancient 9–3`).
  - **CS2 Config Lab (`/config-lab/` ve `/[lang]/config-lab/`):** `21` rota ile masaüstü/mobil ana menüye, ana sayfaya ve altbilgiye eklendi; Autoexec sayfasından `"Mevcut config’i incele"`, Config Lab’den `"Yeni config oluştur"` çift yönlü bağlantısı kuruldu. [configLabParser.js](src/utils/configLabParser.js) + [configLabStudio.js](src/scripts/configLabStudio.js) ile sürükle-bırak / dosya seç / yapıştır / örnek config, tırnak içi `;`, `//` yorum, CRLF/LF, UTF-8 BOM, `bind`/`unbind`/`unbindall`/`alias`/`exec` (okunmaz/çalıştırılmaz), tamamlanmamış tırnak, bilinmeyen komut (`İncelenmedi`), doğrulanmış eski CS:GO uyarıları, Önce/Sonra tek tek Kabul Et/Geri Al ve 0 onayda bayt-birebir `.cfg` indirme sağlandı (`localStorage`’a yazılmaz, HTML yorumlanmaz).
  - **Ana Sayfa ve 20 Dil:** Ana sayfada iki net akış (`Oyunum takılıyor` → `/performance-check/`, `Config’imi kontrol et` → `/config-lab/`) eklendi, eski 3. Aşama R5 özet kartı veri odaklı Major arşiv kartına dönüştürüldü; `20` dilin tamamında sıfır eksikle çeviri ve Arapça RTL + LTR kod görünümü doğrulandı.
  - **Sürüm & SEO (`0.9.0`):** `504` statik HTML sayfası ve `504` trailing-slash URL’li `sitemap.xml` (`21` `hreflang`/`x-default`, çekirdek sayfalarda build `<lastmod>` yok); `package.json`, `package-lock.json`, `BaseLayout.astro`, `storage.js`, `autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `public/llms.txt` `0.9.0` olarak hizalandı.
- **Etkilenen Dosyalar:** `src/utils/configLabParser.js`, `src/scripts/configLabStudio.js`, `src/components/ConfigLabWidget.astro`, `src/pages/config-lab.astro`, `src/pages/[lang]/config-lab.astro`, `src/components/SingaporeMajorWidget.astro`, `src/scripts/singaporeMajorStudio.js`, `src/pages/singapore-major.astro`, `src/pages/[lang]/singapore-major.astro`, `src/components/HomeDashboardWidget.astro`, `src/components/AutoexecWidget.astro`, `src/layouts/BaseLayout.astro`, `src/components/LanguageSwitcher.astro`, `src/components/ModuleSeoGuide.astro`, `src/utils/i18n.js`, `src/pages/sitemap.xml.ts`, `src/locales/*.json` (20 dosya), `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`, `scripts/sync_major_data.mjs`, `functions/api/singapore-live.js`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md`, `public/llms.txt`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `npm run build` (`504` sayfa, `ConfigLabWidget` `24.85 kB` / gzip `8.43 kB`), `20` dil parite + yasaklı eski sekme denetimi, `configLabParser.js` + `performanceDiagnostic.js` + `liquipediaParser.js` birim testleri, `504` HTML/sitemap/canonical/`hreflang` kontrolü ve yerel Python Playwright (`390px` & `768px`: ana sayfa akışları, `.cfg` dosya yükleme, öneri kabul/geri alma, bayt-birebir `.cfg` indirme, `localStorage` temizliği, menü & dil seçici, Arapça RTL, Singapur Major temiz sekmeler & simülasyon ayrımı).
- **Kalan İşler:** Büyük Final Bo5 tamamlandığında bot veya manuel `sync_major_data.mjs` ile final/şampiyon kaydı güncellenecek; Search Console, Bing Webmaster Tools ve Reddit takibi ChatGPT/Codex alanındadır.

---

## 2026-12-13 — Bağımsız 20 Dilli CS2 Performans Teşhis Aracı ve Singapur Major Arşiv Sertleştirmesi

- **Ajan ve sürüm:** Antigravity, `0.8.0`. Dayanak `origin/main @ 9f33890` (`github-actions[bot]` senkronizasyonu; ajana atfedilmez), geliştirme dalı `feat/v0.8.0` (yerel `main` `949c46d` değiştirilmeden korundu).
- **Değişiklik Özeti:**
  - `/performance-check/` ve `/[lang]/performance-check/` (`21` statik HTML sayfası) oluşturuldu; masaüstü/mobil ana menüye, ana sayfa paneline ve altbilgiye eklendi (`PAGE_SLUGS`, `BaseLayout.astro`, `LanguageSwitcher.astro`, `HomeDashboardWidget.astro`, `ModuleSeoGuide.astro`).
  - Commands sayfasındaki `#performance-check` ankrajı 20 dilde korundu (kısa giriş + Telemetry HUD komut kopyalama + tam araca geçiş bağlantısı); Autoexec bağlantısı 20 dilde doğrudan performans teşhisi sayfasına yönlendirildi.
  - `src/utils/performanceDiagnostic.js` ve `src/scripts/performanceCheckStudio.js` ile istemci tarafı teşhis motoru kuruldu: boş değer ile geçerli `%0` paket kaybı ayrımı, `.` ve `,` ondalık desteği, alan bazlı hata doğrulaması, 5 teşhis akışı (`frameTime`, `packetLoss`, `network`, `mixed`, `insufficient`), yüksek ortalama FPS / `%0` kayıpta kısa kare süresi/jitter uyarısı, yaklaşık eşik notu, aynı koşullarda Önce/Sonra kıyaslama tablosu (`cs2_perf_check_v1`), adım onay kutuları ve yerelleştirilmiş paylaşılabilir destek özeti.
  - Tüm 20 dil sözlüğünde (`src/locales/*.json`) yeni/eski performans teşhisi, SEO rehberi ve Singapur arşiv anahtarları sıfır eksikle tamamladı (`ar` RTL + `<code dir="ltr">` dahil).
  - PGL Major Singapore 2026 boru hattı (`liquipediaParser.js`, `swissEngine.js`, `sync_major_data.mjs`, `functions/api/singapore-live.js`, `SingaporeMajorWidget.astro`, `singaporeMajorStudio.js`, `BaseLayout.astro`) harita skorları, ayrı `Final` / `LIVE` / `Scheduled` durum etiketleri, gerilemeyen birleştirme, snapshot fallback uyarısı ve Pick’Em/Madalya korumalı sonuç arşivi ile güncellendi; son senkronizasyon `2026-12-13T12:00:18.809Z` (Playoffs revid `3480740`: ÇF/YF tamamlandı, 3.’lük `G2 2–1 1win (The One)`, Büyük Final Bo5 `FURIA vs Natus Vincere` `1–0` canlı, `Dust II 13–5`).
  - Sürüm etiketleri `0.8.0` ve toplam rota sayısı `483` olarak hizalandı (`package.json`, `package-lock.json`, `BaseLayout.astro`, `storage.js`, `autoexecCompiler.js`, `README.md`, `CHANGELOG.md`, `public/llms.txt`, `sitemap.xml.ts`).
- **Etkilenen Dosyalar:** `src/utils/performanceDiagnostic.js`, `src/scripts/performanceCheckStudio.js`, `src/components/PerformanceCheck.astro`, `src/pages/performance-check.astro`, `src/pages/[lang]/performance-check.astro`, `src/utils/i18n.js`, `src/layouts/BaseLayout.astro`, `src/components/LanguageSwitcher.astro`, `src/components/ModuleSeoGuide.astro`, `src/components/HomeDashboardWidget.astro`, `src/components/CommandsWidget.astro`, `src/pages/commands.astro`, `src/pages/[lang]/commands.astro`, `src/components/AutoexecWidget.astro`, `src/scripts/commandsStudio.js`, `src/locales/*.json` (20 dosya), `src/utils/liquipediaParser.js`, `src/utils/swissEngine.js`, `src/components/SingaporeMajorWidget.astro`, `src/scripts/singaporeMajorStudio.js`, `scripts/sync_major_data.mjs`, `functions/api/singapore-live.js`, `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`, `src/utils/storage.js`, `src/utils/autoexecCompiler.js`, `src/pages/sitemap.xml.ts`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md`, `public/llms.txt`, `docs/handoff/*`.
- **Yapılan Doğrulamalar:** `npm run build` (`483` sayfa, hatasız), 20 sözlük anahtar/çeviri parite kontrolü, birim testleri (`performanceDiagnostic.js` + `liquipediaParser.js`/`swissEngine.js` gerilemesiz birleştirme), `483` HTML/canonical/`hreflang`/sitemap ve `3D` yükleme izolasyon kontrolü, Python Playwright (`390px`/`768px`/`1440px`, klavye `Tab`, hata/ondalık/`0%` kayıp, Önce/Sonra, gerçek pano kopyalama, `ar` RTL, `#performance-check` & Autoexec & Major Playoff kartları). Canlı dağıtım yapılmadı; Webmaster araçları ve Reddit ChatGPT/Codex’e bırakıldı.
- **Kalan İşler:** Büyük Final Bo5 (`FURIA vs Natus Vincere`) tamamlandığında bot veya manuel `sync_major_data.mjs` + `main` birleştirmesi / Cloudflare Pages yayını ve Search Console / Bing / Reddit takibi.

---

## 2026-12-12 — CS2 performans teşhisi

- **Ajan ve sürüm** ChatGPT/Codex, 0.7.0. Dayanak main @ aa47b62.
- **Değişiklik** İngilizce ve Türkçe Commands sayfalarına kare süresi ve ağ belirtisi teşhisi, telemetri komutları ve Valve rehberi eklendi. Autoexec üzerinden bağlantı verildi. Eski dil yönlendirmesinin eğik çizgi farkı düzeltildi.
- **Doğrulama** Astro build 462 sayfa. Playwright 390 ve 768 pikselde panel ve sayfa taşmasını, açılır telemetriyi, klavye odağını, gerçek tarayıcı panosunu, sonuçları, Autoexec geçişini, dil yönlendirmesini ve mevcut aramayı kontrol etti.
- **Kapsam** Araç kullanıcının oyun içi gözlemine göre test önerir. Oyun telemetrisi tarayıcıdan okunmaz. İngilizce ve Türkçe kapsamındaki ilk teslimdir.

---

## 2026-12-12 — Arama başlıkları ve tıklama başlangıç ölçümü

- **Ajan ve sürüm** ChatGPT/Codex, 0.6.2. Dayanak main @ fc2ac2c.
- **Başlangıç ölçümü** Google Search Console, CS2Studio URL filtresi, 3 Ekim–10 Aralık 2026. Yaklaşık 1.750 gösterim, 10 tıklama, %0,6 TO, 39,3 ortalama konum. Eski URL raporunda Crosshair 251, EN Commands 164, kök Commands 138, CS Commands 63, TR Commands 55 ve Autoexec 54 gösterim aldı. Bu sayfalarda sıfır tıklama kaydedildi.
- **Değişiklik** Crosshair, Commands ve Autoexec EN/TR arama başlıkları ve açıklamaları yenilendi. CS ve RU komut meta metinleri güncellendi. Sürüm etiketleri hizalandı.
- **Kontrol** Astro build 462 sayfa. 11 hedef çıktıda başlık, açıklama, paylaşım metni, canonical ve sürüm doğrulandı.
- **Ölçüm** Google yeniden taradıktan sonra hedef sayfaların sorgu bazlı gösterim, tıklama, TO ve konumunu 28 günlük dönemlerle kıyasla. Eski ve yeni canonical URL'leri birlikte değerlendir.

---

## 2026-12-12 — v0.6.1 canlı yayın, sitemap ve organik tanıtım

- **Ajan** ChatGPT/Codex.
- **Commitler** main üzerinde b313bb4 ve f1e4679.
- **Değişiklikler** Canonical, hreflang, gezinme ve sitemap URL'leri eğik çizgili üretim yollarına uyarlandı. Geçici build tarihleri ile priority ve changefreq çıkarıldı. Bing doğrulama etiketi eklendi.
- **Doğrulamalar** Astro build 462 sayfa üretti. Her sayfanın canonical ve 21 dil alternatifi sitemap ile eşleşti. Canlı sürüm ve sitemap HTTP üzerinden, komut arama ve Türkçe bağlantı tarayıcıdan doğrulandı.
- **Webmaster araçları** Google sitemap Başarılı. Bing mülkü doğrulandı ve içe aktarılan sitemap Success durumunda 462 URL gösterdi.
- **Tanıtım** [İngilizce yorum](https://www.reddit.com/r/SideProject/comments/1ppr6gh/comment/19u0uux5x83mr/) oturumda görünüyordu. [Türkçe başlığı](https://www.reddit.com/r/TurkOyunSektoru/comments/1yjael8/) Reddit filtresi kaldırdı. Kampanya trafiği ölçülmedi.

---

## 2026-12-12 — Arama açıklamaları ve ücretsiz Reddit tanıtımı

- **Ajan** ChatGPT/Codex.
- **Sürüm ve dayanak** 0.6.1, main @ eedb10e, yerel değişiklik.
- **Değişiklikler** EN/TR komut sayfası açıklamaları, paket ve arayüz sürümü, README ve changelog.
- **Doğrulama** Astro build 462 sayfa üretti. İki dilin meta etiketleri ve canonical/hreflang doğrulandı.
- **Tanıtım** [r/counterstrike2 paylaşımı](https://www.reddit.com/r/counterstrike2/comments/1yja640/i_built_a_free_cs2_crosshair_editor_with_live_map/) Reddit'in otomatik filtresiyle kaldırıldı.
- **Açık işler** Dağıtım, canonical ve yönlendirme biçimlerinin site genelinde karşılaştırılması, Reddit filtre nedeni.

---

## 2026-12-12 21:18 +0300 — Ana Kopya Fast-Forward ve Masaüstü Tek Yönlü Eşitleme
- **Ajan:** `Antigravity`
- **Paket Sürümü:** `0.6.0` (değiştirilmedi)
- **Dal ve Commit:** `main` @ `eedb10e` (`origin/main` ile eşitlendi; `AGENTS.md` ve `docs/handoff/*` takip edilmeden korunuyor, commit/push yapılmadı)
- **Değişiklik Özeti:**
  - `C:\GitHub\CS2Studio` yerel `main` dalı çakışmasız `git merge --ff-only origin/main` ile `66d795f` → `eedb10e` üzerine fast-forward edildi (`AGENTS.md` ve `docs/handoff/*` korundu).
  - `C:\Users\halit\Desktop\WEB\CS2Studio` klasörü incelendi: kullanıcıya ait ek veya değiştirilmiş dosya bulunmadı (`onlyInDtCount: 0`, `73` farklı dosyanın tamamı `v0.2.0` `b1c7547` ile SHA-256 özdeş; gizli yerel `.env`/`.vscode` dosyası yok).
  - Mevcut masaüstü kopyası `C:\Users\halit\Desktop\WEB\CS2Studio_backup_20261212_2117` klasörüne (`18.973` dosya, `361,99 MB`) tam olarak yedeklendi.
  - Kaynak ve proje dosyaları (`AGENTS.md`, `docs/handoff/`, `.gitignore`, `.gitattributes`, `.github/`, `src/`, `public/`, `scripts/`, `functions/`, kök proje dosyaları) masaüstüne tek yönlü aktarıldı; `.git`, `node_modules`, `dist`, `.astro` ve gizli yerel yapılandırmalar hariç tutuldu.
- **Etkilenen Dosyalar:** `C:\GitHub\CS2Studio\docs/handoff/LATEST.md`, `C:\GitHub\CS2Studio\docs/handoff/PROJECT.md`, `C:\GitHub\CS2Studio\docs/handoff/HISTORY.md` ve eşitleme hedefi `C:\Users\halit\Desktop\WEB\CS2Studio` (yedek: `C:\Users\halit\Desktop\WEB\CS2Studio_backup_20261212_2117`).
- **Yapılan Doğrulamalar:** `git rev-parse HEAD` (`eedb10e`), `git status -s`, masaüstü dosya SHA-256 karşılaştırması, tam yedekleme çıkışı (`robocopy` `0` hata) ve eşitleme sonrası iki kopyada tüm proje dosyaları + `package.json` + 4 devir dosyasının birebir eşleşmesi doğrulandı.
- **Kalan İşler:** `AGENTS.md` ve `docs/handoff/*` için commit/push; istenirse masaüstünde yeni `dist` almak için `npm run build`; `README.md`/`package.json` description/`package-lock.json` sürüm tutarsızlıklarının giderilmesi.

---

## 2026-12-12 21:06 +0300 — Ortak Ajan Devir Sistemi Kurulumu
- **Ajan:** `Antigravity`
- **Paket Sürümü:** `0.6.0` (değiştirilmedi)
- **Dal ve Commit:** Yerel `main` @ `66d795f` | Uzak `origin/main` @ `eedb10e` (bu doküman teslimi henüz commit/push edilmedi)
- **Değişiklik Özeti:** Antigravity ve ChatGPT/Codex arasında ortak Git devir yapısı kuruldu. Yerel `HEAD` (`66d795f`) ile uzak `origin/main` (`eedb10e`) arasındaki 10 commit farkı incelendi (`pull/merge/reset` yapılmadı); `package.json`, `package-lock.json`, `README.md` sürüm/açıklama tutarsızlıkları ve Masaüstündeki `.git`'siz eski kopya tespit edilip belgelendi.
- **Etkilenen Dosyalar:** `AGENTS.md`, `docs/handoff/LATEST.md`, `docs/handoff/PROJECT.md`, `docs/handoff/HISTORY.md`
- **Yapılan Doğrulamalar:**
  - `git -c http.sslBackend=openssl fetch origin --prune --tags`, `git status`, `git diff --stat HEAD..origin/main`, `git log` ve `package.json` / `package-lock.json` / `README.md` / `src/` modül taramaları.
  - `https://cs2studio.haking.tr/` canlı HTTP kontrolleri (`200 OK`, `server: cloudflare`): `/data/singapore2026.json` (`syncedAt: 2026-12-12T11:17:46.744Z`) `origin/main` (`eedb10e`) ile bayt bazında eşleşti; `/sitemap.xml` `462` URL içeriyor; `/tr/singapore-major/` HTML'inde `#major-coin-tasks-card` ve `#major-pickem-drawer` bulunuyor (`SingaporeMajorWidget.*.OqET9ZHY.js`). Cloudflare Pages HTTP başlıkları commit SHA'sı vermediğinden kesin canlı commit SHA doğrulanamadı.
- **Kalan İşler:** Dokümanları commit/push etmek; istenirse yerel `main`'i `origin/main` (`eedb10e`) ile `ff-only` eşitlemek; `README.md` (`v0.2.0` → güncel), `package.json` description (`v0.4.0` → güncel) ve `package-lock.json` (`0.2.0` → güncel) tutarsızlıklarını gidermek.

---

## 2026-12-06 20:46 UTC – 2026-12-12 11:17 UTC — Otomatik Turnuva Veri Senkronizasyonu
- **Ajan:** Otomatik veri senkronizasyonu (`github-actions[bot]` — hiçbir ajana atfedilmez)
- **Paket Sürümü:** `0.6.0`
- **Dal ve Commit:** `origin/main` (`f009b85`, `2095df0`, `d97f547`, `18a681a`, `0d98cfe`, `9ebd0db`, `8978b1e`, `2dadb62`, `992ae9b`, `eedb10e`)
- **Değişiklik Özeti:** `.github/workflows/sync-major.yml` akışı Liquipedia'dan Çeyrek Final sonuçlarını (`FURIA 2-1 Spirit`, `1win 2-0 Vitality`, `G2 2-0 NIP`, `NAVI 2-0 FUT`) ve Yarı Final 2 sonucunu (`NAVI 2-0 G2`) snapshot dosyalarına işledi.
- **Etkilenen Dosyalar:** `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`
- **Yapılan Doğrulamalar:** `2026-12-12` canlı GET `https://cs2studio.haking.tr/data/singapore2026.json` yanıtı `eedb10e` ile bayt bazında eşleşti.
- **Kalan İşler:** YF1 (`FURIA vs 1win`), 3. Lük Maçı ve Büyük Final sonuçlandıkça otomatik senkronizasyon devam eder; yerel `main` henüz `eedb10e`'yi çekmedi.

---

## 2026-12-06 20:13 – 20:33 +0300 — Playoff Pick’Em, 11 Görevli Madalya Sistemi ve Açılır-Kapanır Çekmece
- **Ajan:** `Antigravity`
- **Paket Sürümü:** `0.6.0`
- **Dal ve Commit:** `main` @ `e83cd5f`, `8cccc76`, `66d795f`
- **Değişiklik Özeti:** 3. Aşama 33/33 maç sonu senkronizasyonu ve `1win (The One)` düzeltmesi yapıldı; Playoff (`Çeyrek ×4`, `Yarı ×2`, `Şampiyon ×1`) Pick’Em seçici/kaydetme akışı (`✓ Tahmini Kaydet`, `Seribaşı Doldur`, `Simülasyonu Pick’Em Olarak Kaydet →`) eklendi; KPI kart çakışmaları ve `savedBadge` çevirisi giderildi; Valve resmi 11 görevli Viewer Pass madalya hesaplayıcısı (`evaluateViewerPassCoin`), 5 oyun içi kilit onay kutucuğu ve açılır-kapanır Pick’Em çekmecesi uygulandı.
- **Etkilenen Dosyalar:** `src/utils/liquipediaParser.js`, `src/utils/singaporeMajorData.js`, `src/utils/swissEngine.js`, `src/utils/singaporeSnapshot.js`, `public/data/singapore2026.json`, `src/components/SingaporeMajorWidget.astro`, `src/scripts/singaporeMajorStudio.js`, 20 adet `src/locales/*.json`
- **Yapılan Doğrulamalar:** `66d795f` öncesi `npm run build` (`462` sayfa), mantık/DOM doğrulama scripti ve `2026-12-06` tarihli canlı `/tr/singapore-major/` + `/en/singapore-major/` tarayıcı testi çalıştırıldı; `2026-12-12` HTTP kontrolünde yeni `#major-coin-tasks-card` ve `#major-pickem-drawer` yapılarının canlı HTML'de bulunduğu teyit edildi (`origin/main` üzerinde sonrasında 10 bot snapshot commit'i bulunmaktadır).
- **Kalan İşler:** İngilizce `Next:` metnindeki `+1 tasks` tekil/çoğul ufak yazım cilası; canlı YF/Final maçları sırasında tarayıcı UI kontrolü.

---

## 2026-12-06 19:06 – 19:56 +0300 — `v0.5.0` → `v0.6.0-polish` (Pro Crosshair, Tavuklar, 252 SEO Makale)
- **Ajan:** `ajan doğrulanamadı` *(Git yazarı: `HaKING06`)*
- **Paket Sürümü:** `0.5.0` → `0.6.0`
- **Dal ve Commit:** `main` @ `519185e`, `791cde8`, `a69a5c6`
- **Değişiklik Özeti:** Çok dönemli pro crosshair arşivi (`689` kayıt) ve filtreler; CS2 Tavuk Güncellemesi (`/chickens`) ve 34/37 render; `/articles` merkezi + `12` bağımsız makale × `21` rota kümesi (`252` HTML makale sayfası); `462` URL'li `sitemap.xml`; 18 dilde SSS başlığı düzeltmesi ve `public/llms.txt`.
- **Etkilenen Dosyalar:** `src/data/articles/*.json`, `src/data/proCrosshairs.json`, `src/pages/articles/**`, `src/pages/[lang]/articles/**`, `src/components/ChickenGuideWidget.astro`, `src/components/ArticlesWidget.astro`, `src/components/ArticleDetailWidget.astro`, `src/pages/sitemap.xml.ts`, `public/llms.txt`, `src/locales/*.json`, `package.json` (`0.6.0`)
- **Yapılan Doğrulamalar:** Git geçmişiyle doğrulandı; dönemsel canlı dağıtım kaydı erişilebilir olmadığından canlı dağıtım atfı yapılmadı.
- **Kalan İşler:** `package.json` `"description"` ve `README.md` sürüm metinlerinin `0.6.0`'a güncellenmesi.

---

## 2026-12-05 22:25 UTC – 2026-12-06 12:18 UTC — Otomatik Turnuva Veri Senkronizasyonu
- **Ajan:** Otomatik veri senkronizasyonu (`github-actions[bot]` — hiçbir ajana atfedilmez)
- **Paket Sürümü:** `0.4.2`
- **Dal ve Commit:** `main` @ `8077b80`, `44073a2`
- **Değişiklik Özeti:** 3. Aşama Swiss maç sonuçlarının zamanlanmış Liquipedia senkronizasyonu.
- **Etkilenen Dosyalar:** `public/data/singapore2026.json`, `src/utils/singaporeSnapshot.js`

---

## 2026-11-14 – 2026-12-06 00:44 +0300 — Temel Sürümler (`Initial` → `v0.4.2`)
- **Ajan:** `ajan doğrulanamadı` *(Git yazarı: `HaKING06`)*
- **Paket Sürümü:** `0.0.2` → `0.4.2`
- **Dal ve Commit:** `main` @ `50fcba0`, `e96be98`, `964deef`, `3cda64f`, `c6666c6` (`v0.1.0`), `b1c7547` (`v0.2.0`), `2a6e895` & `6f72ff3` & `93dfa9e` (`v0.3.0`), `cfad67f` & `1759b1f` (`v0.4.0`), `acff120` & `894523b` & `d336d29` (`v0.4.2`)
- **Değişiklik Özeti:** 20 dilli Astro MPA mimarisi, Pick’Em & 6 sütunlu PGL Buchholz simülatörü, Ekim 2026 piksel crosshair motoru, 84→88 CS2 komutu, canlı Liquipedia CORS + `.github/workflows/sync-major.yml` kurulumu, PBR IBL 3D spray arenası (`aim-where-you-look`, prosedürel animasyonlar) ve 2026 CS2 ConVar güncellemeleri geliştirildi.
- **Etkilenen Dosyalar:** `src/**`, `public/models/**`, `public/assets/**`, `functions/api/singapore-live.js`, `scripts/sync_major_data.mjs`, `.github/workflows/sync-major.yml`, `README.md`, `package.json`
- **Yapılan Doğrulamalar:** Git geçmişi (`50fcba0..d336d29`) üzerinden doğrulandı; dönemsel canlı dağıtım kayıtları erişilebilir olmadığından canlı dağıtım bilgisi eklenmedi.
- **Kalan İşler:** Yok (tarihsel temel).
