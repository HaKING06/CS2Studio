export const ARTICLE_CATEGORIES = [
  { id: 'all', key: 'articles.catAll' },
  { id: 'updates', key: 'articles.catUpdates' },
  { id: 'crosshair', key: 'articles.catCrosshair' },
  { id: 'esports', key: 'articles.catEsports' },
  { id: 'commands', key: 'articles.catCommands' },
];

export const CS2_NEWS_FEED = [
  {
    date: 'Dec 2026',
    badge: 'MAJOR',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    titleEn: 'PGL Major Singapore 2026 Stage 3 & Playoff Bracket Live Simulator',
    titleTr: 'PGL Major Singapur 2026 Stage 3 & Playoff Ağacı Canlı Yayında',
    targetPage: 'singapore-major',
  },
  {
    date: 'Oct 2026',
    badge: 'CROSSHAIR',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    titleEn: 'CS2 Oct 2026 Shader Crosshair (CS... 46-char Codes & Half-Outline RGBA)',
    titleTr: 'CS2 Ekim 2026 Shader Nişangah Güncellemesi (CS... 46 Karakter Kodları)',
    targetPage: 'crosshair',
  },
  {
    date: 'Sep 22, 2026',
    badge: 'RUSH HOUR',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    titleEn: 'CS2 Rush Hour Update: Pet Chickens, Eggs, Weekly 2-Slot Feed & Zeus x27',
    titleTr: 'CS2 Rush Hour Tavuk Güncellemesi: Yumurta, Civciv, Yem & Tier List',
    targetPage: 'chickens',
  },
  {
    date: '2026',
    badge: 'ENGINE',
    badgeClass: 'bg-zinc-800 text-zinc-200 border-white/15',
    titleEn: 'Competitive ConVars: cl_sniper_delay_unscope 0, cl_usenewbob 0 & switchhands',
    titleTr: '2026 Rekabetçi Ayarlar: cl_sniper_delay_unscope 0, cl_usenewbob 0 & switchhands',
    targetPage: 'autoexec',
  },
];

export const CS2_ARTICLES = [
  {
    id: 'rush-hour-chickens',
    category: 'updates',
    date: '2026-09-22',
    readTime: '6 min',
    image: '/assets/chickens/pet-3_11.png',
    secondaryImage: '/assets/chickens/pet-1.png',
    feedImage: '/assets/chickens/chicken_feed.png',
    titleEn: 'CS2 Chicken Update Complete Guide: Eggs, Chicks, Weekly 2-Slot Feed, Tier List & Console Codes',
    titleTr: 'CS2 Tavuk Güncellemesi Tam Rehberi: Yumurta, Civciv, Yem (2 Drop Slotu), Tier List & Konsol Kodları',
    summaryEn:
      'Valve quietly introduced Tamagotchi-style Pet Chickens in the Rush Hour update. Learn how Eggs hatch in ~7 days, why Chicken Feed consumes 2 Weekly Care Package slots, all 34 Catalana / Polish / Silkie variants, and how to inspect Food Expiration via console.',
    summaryTr:
      'Valve’ın Rush Hour güncellemesiyle oyuna eklediği Pet Tavuk sistemini eksiksiz öğren: Yumurta ve Tavuk Yemi nasıl düşürülür, neden haftalık droptan 2 alan kaplar, ~7 günde civciv çıkışı, Catalana/Polish/Silkie tier listesi ve terminalden yem süresi (Food Expiration) öğrenme kodu.',
    paragraphsEn: [
      'In CS2, chickens serve two roles: ambient tactical entities on classic maps like Inferno and Italy (scared by footsteps/grenades, can be commanded to follow with E, and now take direct Zeus x27 damage since Sept 22, 2026), plus the secret Rush Hour Main Menu Companion Pet system tied to your Prime account.',
      'To get your first companion, a Chicken Egg (DefIndex 4948) can appear inside your Prime Weekly Care Package upon leveling up. Crucial catch: claiming either a Chicken Egg or a bag of Chicken Feed (DefIndex 4949) consumes TWO reward slots—meaning you give up standard skins and cases for that week. Both items and pets are strictly untradable and unmarketable (High Grade).',
      'After roughly 7 days of fed incubation, the egg hatches into a Pet Chick in your lobby next to your agent with a free custom Name Tag and freeze-time ping tricks. Neglecting food triggers Valve’s message ("Never loved. Never hatched."). Regularly fed pets evolve through Egg → Chick → Pullet → Adult Hen (~140-day lifecycle) across 34 official coats in 3 breeds: Catalana (13, Community S-Tier), Polish (12, A-Tier), and Silkie (9, B-Tier).',
      'Want to check exact remaining feed hours? Open console (~) and join a pet data inspection server via connect 79.72.25.221:27015 (or connect eggserver.beepisla.com), then reopen (~) and scroll logs to "Food Expiration". You can even resize your lobby chicken locally using cl_ent_scale 2 chicken.',
    ],
    paragraphsTr: [
      'CS2’de tavuklar iki ayrı işleve sahiptir: (1) Inferno ve Italy gibi haritalarda adım seslerine/bombalara tepki veren, E tuşuyla takip ettirilebilen ve 22 Eylül 2026 Rush Hour yamasıyla Zeus x27 hasarı alan harita tavukları; (2) Prime hesabına bağlı ana menü/lobi evcil hayvan (Pet Chicken) sistemi.',
      'İlk petine sahip olmak için Prime Weekly Care Package (Haftalık Drop) havuzundan Chicken Egg (Tavuk Yumurtası · Def 4948) düşürmen gerekir. Çok kritik detay: Hem Yumurta hem de Tavuk Yemi (Chicken Feed · Def 4949) seçildiğinde haftalık dropta TEK BAŞINA 2 ALAN KAPLAR; yani o hafta normal kasa veya skin seçiminden feragat edersin. Yumurtalar, yemler ve yetişen tavuklar Steam Topluluk Pazarı’nda satılamaz ve takaslanamaz (High Grade).',
      'Düzenli yem verdiğin yumurta ~7 gün içinde çatlar ve ana menüde ajanının yanında duran sevimli Pet Chick (Civciv) çıkar; ücretsiz isim etiketi (Name Tag) hakkı verir. Yem biterse yumurta çatlamaz ("Never loved. Never hatched.") veya yetişkin petin terk eder. Gelişen civciv Pullet → Yetişkin Tavuk aşamasında 3 gerçek ırktan birine bürünür: Catalana (13 renk · Topluluk S-Tier), Polish (12 tepeli renk · A-Tier) ve Silkie (9 tüylü renk · B-Tier). Toplam ~140 gün yaşadıktan sonra emekliye ayrılır.',
      'Tavuğunun veya yumurtanın yeminin bitmesine tam kaç saat/gün kaldığını öğrenmek için (~) geliştirici konsolunu açıp connect 79.72.25.221:27015 (veya eggserver.beepisla.com) komutuyla doğrulama sunucusuna bağlanabilir, hemen ardından (~) konsolunu yeniden açıp loglardaki "Food Expiration" satırını okuyabilirsin. Ayrıca cl_ent_scale 2 chicken yazarak ana menüdeki tavuğunu devleştirebilirsin.',
    ],
    codeSnippet: 'connect 79.72.25.221:27015   // Konsolda Food Expiration (yem bitişi)\ncl_ent_scale 2 chicken         // Menüdeki tavuğu 2x büyüt',
    ctas: [
      { targetPage: 'chickens', query: '', labelEn: 'Open Chicken Guide & 34-Variant Tier List', labelTr: '34 Tavuk Görseli & Tier Listesine Git', primary: true },
      { targetPage: 'commands', query: '?q=chicken', labelEn: 'Copy Chicken Console Commands', labelTr: 'Tavuk Konsol Kodlarını Kopyala', primary: false },
    ],
  },
  {
    id: 'oct-2026-crosshair-guide',
    category: 'crosshair',
    date: '2026-10-12',
    readTime: '5 min',
    image: '/assets/maps/de_dust2_long.webp',
    titleEn: 'CS2 Oct 2026 Crosshair Shader Overhaul & Pro Eras (donk, ZywOo, m0NESY, s1mple)',
    titleTr: 'CS2 Ekim 2026 Nişangah Güncellemesi & Tüm Esporcuların Eski-Yeni Crosshair Ayarları',
    summaryEn:
      'Valve’s 2026 resolution-independent crosshair engine introduced 46-character CS... codes, screen_height normalization, styles 7–9, and half-outlines. Compare how top pros adapted from 2014–2021 CS:GO to 2026 CS2.',
    summaryTr:
      'CS2 Ekim 2026 güncellemesiyle nişangahlar çözünürlükten bağımsız piksel tabanlı 46 haneli CS... kodlarına, Style 7–9 seçeneklerine ve yarı dış çizgilere geçti. donk, m0NESY, ZywOo, NiKo ve s1mple’ın 2019’dan 2026’ya tüm ayarlarını tek tıkla içe aktar.',
    paragraphsEn: [
      'Older CS:GO share codes (`CSGO-...`) often scale inconsistently across 1280x960 stretched vs native 1920x1080/1440p displays. Valve’s latest CS2 crosshair format (`CS...`, 46 characters) stores explicit pixel length, gap, screen_height reference, RGBA outline, and dynamic styles 7–9 directly in shader geometry.',
      'Inside CS2 Studio, every pro entry supports BOTH legacy `CSGO-...` and modern `CS...` codes, plus multi-era history filters so you can inspect s1mple’s 2019 yellow setup, 2021 Stockholm Major dynamic cross, or 2026 minimalist reticle side-by-side before jumping straight into the 3D Dust2 Spray Arena.',
    ],
    paragraphsTr: [
      'Eski CS:GO paylaşım kodları (`CSGO-...`) 4:3 (1280x960) ile 16:9 (1920x1080) çözünürlükler arasında kalınlık ve boşluk farkı yaratıyordu. Yeni 46 karakterli CS2 `CS...` shader formatı `cl_crosshair_screen_height`, yarı dış çizgi (`outline 2`) ve RGBA dış çizgi kontrolü ile her monitörde birebir görüntü verir.',
      'CS2 Studio Pro Veritabanı’ndan oyuncu, takım, stil, renk veya yıl (2012–2026) seçerek favori esporcunun hem güncel 2026 hem eski Major ayarlarını karşılaştırabilir, tek tıkla kopyalayıp 3D Sprey Arenası’nda test edebilirsin.',
    ],
    codeSnippet: 'CSGO-HurWU-QvLHO-uJUkC-9DUU8-euzQN  // NiKo Falcons 2026\nCS263KXGKDQJUCHNLnQmFR5eLWGS4uBQs8VRdLh7ZGpaGn  // donk Spirit CS2',
    ctas: [
      { targetPage: 'crosshair', query: '', labelEn: 'Customize Crosshair & Filter 640+ Pros', labelTr: 'Buradan Crosshair & Pro Ayarla', primary: true },
      { targetPage: 'spray-arena', query: '', labelEn: 'Test Spray in 3D Dust2 Arena', labelTr: '3D Sprey Arenasında Test Et', primary: false },
    ],
  },
  {
    id: 'singapore-major-2026-pickem',
    category: 'esports',
    date: '2026-12-02',
    readTime: '5 min',
    image: '/assets/major/singapore2026_emblem.svg',
    titleEn: 'PGL Major Singapore 2026 Pick’Em & Live Swiss Buchholz Bracket Simulator',
    titleTr: 'PGL Major Singapur 2026 Pick’Em, 3-0 / 0-3 ve Canlı Buchholz Tahmin Rehberi',
    summaryEn:
      'Analyze Stage 1–3 Swiss tiebreakers, Round 5 deciders, and Playoff bracket seeding with real-time Liquipedia sync plus PGL 6-column bracket persistence.',
    summaryTr:
      'Singapur Major Stage 1, Stage 2, Stage 3 ve Playoff ağacını canlı Liquipedia verileri ve gerçek Buchholz algoritmasıyla simüle et; "şu kazanırsa kiminle eşleşir" senaryolarını tarayıcıda kaydet.',
    paragraphsEn: [
      'Swiss Stage Round 4 and Round 5 pairings in CS2 Majors depend heavily on real-time Buchholz difficulty scores and initial seeding. Predicting 3-0 upsets vs safe 3-1/3-2 advancing picks requires simulating who plays whom before matches lock.',
      'Our Singapore Major 2026 simulator fetches official results cleanly via Edge caching, implements official Valve Major tie-breaking logic, and saves every Stage 1, Stage 2, Stage 3, and Playoff prediction locally in your browser.',
    ],
    paragraphsTr: [
      'PGL Major Singapur 2026 İsviçre (Swiss) aşamalarında 3-0 ve 3-1/3-2 tahminlerinin tutması doğrudan takımların Buchholz puanlarına bağlıdır. Yanlışlıkla birbirine çarpışabilecek dev takımları aynı eleme potasına yazmamak için olasılık simülasyonu kritik önem taşır.',
      'Canlı maç sonuçlarıyla entegre simülatörümüz üzerinden 6 sütunlu PGL Swiss ağacını ve çeyrek/yarı final eşleşmelerini anlık test edip yerel hafızana kaydedebilirsin.',
    ],
    codeSnippet: '// Stage 1 -> Stage 2 -> Stage 3 (16 Teams) -> Playoffs (8 Teams BO3/BO5)',
    ctas: [
      { targetPage: 'singapore-major', query: '', labelEn: 'Open Singapore 2026 Pick’Em Simulator', labelTr: 'Singapur Major Pick’Em Simülatörünü Aç', primary: true },
    ],
  },
  {
    id: '1v1-wallhack-practice-commands',
    category: 'commands',
    date: '2026-11-18',
    readTime: '4 min',
    image: '/assets/maps/de_inferno_mid.webp',
    titleEn: 'CS2 1v1 Wallhack, Noclip & Smoke Practice Commands Explained (Screen-Only vs Server)',
    titleTr: 'Arkadaşlarla 1v1 Wallhack, Noclip & Smoke Pratik Komutları (VAC Güvenli Rehber)',
    summaryEn:
      'How to open the developer console, spawn friends in 1v1 duels, toggle screen-only skeleton wallhack (ent_skeleton PLAYER), and clear smokes cleanly without ever risking a VAC ban.',
    summaryTr:
      'Özel arkadaş lobisinde konsolu (~) açarak yalnızca kendi ekranında duvar arkası görme (ent_skeleton PLAYER), r_drawothermodels 2 yerine CS2 karşılıkları, uçma (noclip) ve sınırsız bomba kodlarını tek tıkla kopyala.',
    paragraphsEn: [
      'A common question for new CS2 players is whether console commands like `ent_skeleton PLAYER` or `cl_ent_bbox PLAYER` trigger VAC bans or let the whole lobby see through walls. Official Valve MM/Premier servers hard-block `sv_cheats 1`, meaning cheats are mathematically ignored on ranked servers.',
      'When you host a private friend match and set `sv_cheats 1`, visual overlays like `ent_skeleton PLAYER` render strictly on the local player’s screen who entered the command. Pair that with `mp_teammates_are_enemies 1` and `sv_grenade_trajectory_prac_pipreview 1` for instant 1v1 duels and smoke lineup training.',
    ],
    paragraphsTr: [
      'Yeni başlayanların en sık sorduğu soru: "Arkadaşımla 1v1 atarken konsola `ent_skeleton PLAYER` yazsam ban yer miyim ya da arkadaşım da görür mü?" Cevap nettir: `sv_cheats 1` komutları resmî Premier/MM sunucularında tamamen kilitlidir ve asla VAC ban sebebi değildir. Görsel iskelet komutunu yalnızca kim kendi konsoluna yazarsa sadece onun ekranında çalışır.',
      'CS2 Studio Komutlar Kütüphanesi’nde 85+ komut "Yalnızca Senin Ekranın" ve "Tüm Lobi" rozetleriyle etiketlidir; istersen tek tıkla kuyruğa ekleyip hazır `autoexec` zinciri kopyalayabilirsin.',
    ],
    codeSnippet: 'sv_cheats 1; ent_skeleton PLAYER; mp_teammates_are_enemies 1; mp_freezetime 0',
    ctas: [
      { targetPage: 'commands', query: '?q=wallhack', labelEn: 'Browse 1v1 & Wallhack Commands', labelTr: '1v1 & Hile Komutlarını Aç', primary: true },
      { targetPage: 'autoexec', query: '', labelEn: 'Add Practice Binds to Autoexec', labelTr: 'Autoexec İçine Ekle', primary: false },
    ],
  },
  {
    id: '2026-competitive-viewmodel-autoexec',
    category: 'crosshair',
    date: '2026-11-10',
    readTime: '5 min',
    image: '/assets/maps/de_mirage_a.webp',
    titleEn: '2026 Competitive CS2 Settings: switchhands, cl_usenewbob 0, Instant Unscope & Low Latency',
    titleTr: '2026 Rekabetçi CS2 Viewmodel & Performans Ayarları: switchhands, cl_usenewbob 0, Autoexec',
    summaryEn:
      'Eliminate sniper unscope delay (cl_sniper_delay_unscope 0), stabilize rifle bob (cl_usenewbob 0), bind live left/right hand swapping (switchhands), and build a clean 2026 autoexec.cfg.',
    summaryTr:
      'Nişancı dürbün çıkma gecikmesini sıfırla (cl_sniper_delay_unscope 0), klasik sabit silah salınımını aç (cl_usenewbob 0), V tuşuna anlık sol/sağ el geçişi (switchhands) ata ve modern autoexec.cfg oluştur.',
    paragraphsEn: [
      'Modern 2026 CS2 competitive configs prioritize clean sightlines and minimum input delay. Setting `cl_prefer_lefthanded 0` alongside `bind "v" "switchhands"` allows instant hand switching mid-round when clearing tight corners like Mirage Connector or Dust2 Long.',
      'Adding `cl_usenewbob "0"` tightens walking viewmodel sway, `cl_sniper_delay_unscope "0"` removes forced post-shot zoom linger for AWPers, and `engine_low_latency "1"` reduces frame-queue latency. Use our live 3D Viewmodel Studio to adjust FOV and offsets visually before downloading your `.cfg`.',
    ],
    paragraphsTr: [
      '2026 rekabetçi CS2 ayarlarında net görüş ve en düşük giriş gecikmesi (input lag) ön plandadır. `bind "v" "switchhands"` ataması Mirage Mid veya Dust2 Uzun köşelerini dönerken silahı anında karşı ele alarak görüş açmanı açar.',
      'Ayrıca `cl_usenewbob "0"` yürürken silah sallanmasını azaltır, `cl_sniper_delay_unscope "0"` AWP atışı sonrası dürbünün bekleme süresini siler ve `engine_low_latency "1"` tepki süresini kısaltır. Canlı Viewmodel Stüdyosu üzerinden silah pozisyonunu görerek doğrudan `autoexec.cfg` çıktısı alabilirsin.',
    ],
    codeSnippet: 'cl_usenewbob "0"\ncl_sniper_delay_unscope "0"\nengine_low_latency "1"\nbind "v" "switchhands"',
    ctas: [
      { targetPage: 'viewmodel', query: '', labelEn: 'Customize Viewmodel Live in 3D', labelTr: 'Viewmodel’i 3D Olarak Ayarla', primary: true },
      { targetPage: 'autoexec', query: '', labelEn: 'Generate & Download 2026 autoexec.cfg', labelTr: '2026 Autoexec Oluştur & İndir', primary: false },
    ],
  },
  {
    id: 'cs2-buy-binds-economy',
    category: 'commands',
    date: '2026-10-25',
    readTime: '3 min',
    image: '/assets/maps/de_ancient_mid.webp',
    titleEn: 'CS2 Quick Buy Binds & Freeze-Time Economy Setup (Numpad & F1–F8 Presets)',
    titleTr: 'CS2 Hızlı Satın Alma Tuşları (Buy Binds): Numpad ve F1–F8 Ekonomi Rehberi',
    summaryEn:
      'Skip scrolling through the buy wheel during 15-second freeze times. Configure multi-item utility drops and smart rifle/CT-M4 buy binds interactively.',
    summaryTr:
      'El başı 15 saniyelik sürede satın alma menüsünde vakit kaybetme; tek tuşla AK-47/M4A1-S, Kevlar+Kask ve tam bomba paketi alan klavye atamalarını görsel klavyeden kur.',
    paragraphsEn: [
      'Note that in CS2, Valve updated numeric pad key identifiers to Source 2 names (`kp_1` through `kp_9`, `kp_0`, `kp_del`) and streamlined shared rifle slots (`buy m4a1_silencer` alongside `buy ak47`).',
      'Click any mechanical key inside our Visual Buy Binds builder to assign rifles, pistols, defuse kits, or combined grenade sets and export directly into your autoexec.',
    ],
    paragraphsTr: [
      'CS2 Source 2 motorunda Numpad tuş isimleri `kp_1..kp_9` biçiminde güncellendi ve çift taraflı satın alma satırları (`buy ak47; buy m4a1_silencer;`) ile tek tuş hem T hem CT silahını alır hale geldi.',
      'Görsel Buy Binds klavyesi üzerinden dilediğin tuşa tıkla, silah/bomba paketini seç ve `autoexec.cfg` çıktına anında ekle.',
    ],
    codeSnippet: 'bind "kp_7" "buy ak47; buy m4a1; buy m4a1_silencer;"\nbind "kp_8" "buy vesthelm; buy vest;"',
    ctas: [
      { targetPage: 'buy-binds', query: '', labelEn: 'Open Visual Keyboard Buy Binds', labelTr: 'Görsel Klavyeden Buy Bind Ata', primary: true },
    ],
  },
];
