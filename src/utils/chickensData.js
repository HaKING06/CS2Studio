export const CHICKEN_CORE_ITEMS = [
  {
    id: 'egg',
    defIndex: 4948,
    name: 'Chicken Egg',
    image: '/assets/chickens/pet-1.png',
    rarity: 'High Grade',
    rarityColor: '#4b69ff',
    slotsCost: 2,
    tradable: false,
  },
  {
    id: 'feed',
    defIndex: 4949,
    name: 'Chicken Feed',
    image: '/assets/chickens/chicken_feed.png',
    rarity: 'High Grade',
    rarityColor: '#4b69ff',
    slotsCost: 2,
    tradable: false,
  },
  {
    id: 'chick',
    defIndex: null,
    name: 'Pet Chick',
    image: '/assets/chickens/pet-2.png',
    rarity: 'High Grade',
    rarityColor: '#4b69ff',
    slotsCost: 0,
    tradable: false,
  },
  {
    id: 'catalana-showcase',
    defIndex: null,
    name: 'Pet Chicken | Catalana (Tan)',
    image: '/assets/chickens/pet-3_1.png',
    rarity: 'High Grade',
    rarityColor: '#4b69ff',
    slotsCost: 0,
    tradable: false,
  },
];

export const CHICKEN_LIFECYCLE = [
  {
    step: 1,
    id: 'egg',
    image: '/assets/chickens/pet-1.png',
    titleEn: 'Stage 1 · Chicken Egg (~7 Days)',
    titleTr: '1. Aşama · Tavuk Yumurtası (~7 Gün)',
    descEn:
      'Drops occasionally in Prime Weekly Care Packages and occupies 2 drop slots. Must be kept fed; if food expires before hatching, it fails with "Never loved. Never hatched. Those two are related."',
    descTr:
      'Prime Haftalık Drop (Weekly Care Package) havuzundan nadir çıkar ve tek başına 2 drop slotu kaplar. Kuluçka (~1 hafta) boyunca aç kalırsa yumurta çatlamaz ("Never loved. Never hatched.").',
  },
  {
    step: 2,
    id: 'chick',
    image: '/assets/chickens/pet-2.png',
    titleEn: 'Stage 2 · Pet Chick (Name Tag Unlocked)',
    titleTr: '2. Aşama · Civciv (Ücretsiz İsim Etiketi)',
    descEn:
      'Hatches into a small yellow chick sitting beside your agent in the main menu and lobby. Unlocks a free custom Name Tag and responds to pings during freeze time.',
    descTr:
      'Yaklaşık 7 gün sonunda civciv yumurtadan çıkarak ana menüde ajanının yanında yerini alır. Ücretsiz isim etiketi hakkı açılır ve freeze time sırasında pinglere tepki verir.',
  },
  {
    step: 3,
    id: 'pullet',
    image: '/assets/chickens/pet-5_11.png',
    titleEn: 'Stage 3 · Pullet (Breed Revealed)',
    titleTr: '3. Aşama · Genç Piliç (Irk & Desen Belli Olur)',
    descEn:
      'As you continue feeding it via Weekly Care Packages, the chick grows into a Pullet and reveals whether it rolled Catalana, Polish, or Silkie plus its color coat.',
    descTr:
      'Haftalık düşürmeden alınan Tavuk Yemi ile beslemeye devam ettikçe civciv büyür ve 3 ırktan (Catalana, Polish, Silkie) hangisine ve hangi tüy desenine sahip olduğu ortaya çıkar.',
  },
  {
    step: 4,
    id: 'hen',
    image: '/assets/chickens/pet-3_11.png',
    titleEn: 'Stage 4 · Adult Hen (~140-Day Lifespan)',
    titleTr: '4. Aşama · Yetişkin Tavuk (~140 Gün Ömür)',
    descEn:
      'Reaches full adult size in your HatchBook showcase with breed-specific lobby idle & spin animations. Eventually retires of old age around ~140 days, or leaves early if starved.',
    descTr:
      'Tam yetişkin görünüme ulaşıp HatchBook koleksiyonunda sergilenir. Yemi tamamen biterse terk eder ("Your pet has accepted a position elsewhere."), düzenli beslenirse ~140 gün sonunda emekliye ayrılır.',
  },
];

export const CHICKEN_VARIANTS = [
  // Catalana — Community S-Tier (13 official variants)
  { id: 'pet-3_1', breed: 'Catalana', tier: 'S', variant: 'Tan', image: '/assets/chickens/pet-3_1.png', tag: 'Classic CS2 Icon' },
  { id: 'pet-3_11', breed: 'Catalana', tier: 'S', variant: 'Yellow Red Gradient', image: '/assets/chickens/pet-3_11.png', tag: 'Community Favorite' },
  { id: 'pet-3_5', breed: 'Catalana', tier: 'S', variant: 'Light Blue and Red', image: '/assets/chickens/pet-3_5.png', tag: 'Exotic Contrast' },
  { id: 'pet-3_10', breed: 'Catalana', tier: 'S', variant: 'Orange Blue Neck', image: '/assets/chickens/pet-3_10.png', tag: 'Vibrant Collar' },
  { id: 'pet-3_4', breed: 'Catalana', tier: 'S', variant: 'Yellow and Red', image: '/assets/chickens/pet-3_4.png', tag: 'Warm Blaze' },
  { id: 'pet-3_6', breed: 'Catalana', tier: 'S', variant: 'Black with Red Head', image: '/assets/chickens/pet-3_6.png', tag: 'Stealth Crest' },
  { id: 'pet-3_2', breed: 'Catalana', tier: 'S', variant: 'Black White Head', image: '/assets/chickens/pet-3_2.png', tag: 'Monochrome Cap' },
  { id: 'pet-3_9', breed: 'Catalana', tier: 'S', variant: 'Blue and Light Orange', image: '/assets/chickens/pet-3_9.png', tag: 'Two-Tone Coat' },
  { id: 'pet-3_7', breed: 'Catalana', tier: 'S', variant: 'Blue', image: '/assets/chickens/pet-3_7.png', tag: 'Solid Cobalt' },
  { id: 'pet-3_8', breed: 'Catalana', tier: 'S', variant: 'Dark Orange', image: '/assets/chickens/pet-3_8.png', tag: 'Rust Coat' },
  { id: 'pet-3_13', breed: 'Catalana', tier: 'S', variant: 'Black', image: '/assets/chickens/pet-3_13.png', tag: 'Obsidian Feather' },
  { id: 'pet-3_12', breed: 'Catalana', tier: 'S', variant: 'Grey', image: '/assets/chickens/pet-3_12.png', tag: 'Ash Neutral' },
  { id: 'pet-3_3', breed: 'Catalana', tier: 'S', variant: 'White', image: '/assets/chickens/pet-3_3.png', tag: 'Clean White' },

  // Polish — Community A-Tier (12 official variants)
  { id: 'pet-5_11', breed: 'Polish', tier: 'A', variant: 'Orange White Blue', image: '/assets/chickens/pet-5_11.png', tag: 'Tricolor Crest' },
  { id: 'pet-5_7', breed: 'Polish', tier: 'A', variant: 'Green with Red Head', image: '/assets/chickens/pet-5_7.png', tag: 'Neon Punk Crest' },
  { id: 'pet-5_12', breed: 'Polish', tier: 'A', variant: 'Orange with Black Stripes', image: '/assets/chickens/pet-5_12.png', tag: 'Tiger Crest' },
  { id: 'pet-5_10', breed: 'Polish', tier: 'A', variant: 'Blue Yellow', image: '/assets/chickens/pet-5_10.png', tag: 'Bicolor Crest' },
  { id: 'pet-5_1', breed: 'Polish', tier: 'A', variant: 'Black with White Head', image: '/assets/chickens/pet-5_1.png', tag: 'Pom-Pom Contrast' },
  { id: 'pet-5_9', breed: 'Polish', tier: 'A', variant: 'Pink', image: '/assets/chickens/pet-5_9.png', tag: 'Pastel Punk' },
  { id: 'pet-5_6', breed: 'Polish', tier: 'A', variant: 'Blue', image: '/assets/chickens/pet-5_6.png', tag: 'Cobalt Crest' },
  { id: 'pet-5_8', breed: 'Polish', tier: 'A', variant: 'Green', image: '/assets/chickens/pet-5_8.png', tag: 'Emerald Crest' },
  { id: 'pet-5_5', breed: 'Polish', tier: 'A', variant: 'White Black Head', image: '/assets/chickens/pet-5_5.png', tag: 'Inverted Hood' },
  { id: 'pet-5_3', breed: 'Polish', tier: 'A', variant: 'White with Black Wing Tips', image: '/assets/chickens/pet-5_3.png', tag: 'Tipped Feather' },
  { id: 'pet-5_4', breed: 'Polish', tier: 'A', variant: 'Brown with Black Wing Tips', image: '/assets/chickens/pet-5_4.png', tag: 'Woodland Crest' },
  { id: 'pet-5_2', breed: 'Polish', tier: 'A', variant: 'Brown', image: '/assets/chickens/pet-5_2.png', tag: 'Natural Crest' },

  // Silkie — Community B-Tier (9 official variants)
  { id: 'pet-4_9', breed: 'Silkie', tier: 'B', variant: 'Aqua with Yellow', image: '/assets/chickens/pet-4_9.png', tag: 'Cotton Dual-Tone' },
  { id: 'pet-4_8', breed: 'Silkie', tier: 'B', variant: 'Purple', image: '/assets/chickens/pet-4_8.png', tag: 'Fluffy Violet' },
  { id: 'pet-4_4', breed: 'Silkie', tier: 'B', variant: 'Leopard', image: '/assets/chickens/pet-4_4.png', tag: 'Spotted Coat' },
  { id: 'pet-4_3', breed: 'Silkie', tier: 'B', variant: 'Blue with Red Beard', image: '/assets/chickens/pet-4_3.png', tag: 'Bold Fluff' },
  { id: 'pet-4_6', breed: 'Silkie', tier: 'B', variant: 'Red Beetle', image: '/assets/chickens/pet-4_6.png', tag: 'Crimson Plume' },
  { id: 'pet-4_5', breed: 'Silkie', tier: 'B', variant: 'Red', image: '/assets/chickens/pet-4_5.png', tag: 'Warm Coral' },
  { id: 'pet-4_7', breed: 'Silkie', tier: 'B', variant: 'Orange', image: '/assets/chickens/pet-4_7.png', tag: 'Tangerine Fluff' },
  { id: 'pet-4_2', breed: 'Silkie', tier: 'B', variant: 'Splash', image: '/assets/chickens/pet-4_2.png', tag: 'Speckled Puff' },
  { id: 'pet-4_1', breed: 'Silkie', tier: 'B', variant: 'White', image: '/assets/chickens/pet-4_1.png', tag: 'Classic Snowball' },
];

export const CHICKEN_CONSOLE_CODES = [
  {
    id: 'food-check-primary',
    cmd: 'connect 79.72.25.221:27015',
    altCmd: 'connect eggserver.beepisla.com',
    badgeEn: 'Food Expiration Lookup',
    badgeTr: 'Yem Bitiş Süresi Kontrolü',
    descEn:
      'Paste in developer console (~), join briefly, then re-open (~) and scroll logs to "Food Expiration" to see your pet chicken/egg starvation timestamp.',
    descTr:
      'Geliştirici konsoluna (~) yapıştırıp doğrulama sunucusuna bağlandıktan sonra (~) ile konsolu yeniden açıp loglarda "Food Expiration" satırına bakarak yemin tam bitiş tarihini görürsün.',
  },
  {
    id: 'scale-menu',
    cmd: 'cl_ent_scale 2 chicken',
    altCmd: 'cl_ent_scale 1 chicken',
    badgeEn: 'Menu Pet Scale Trick',
    badgeTr: 'Menü Tavuğunu Büyüt',
    descEn:
      'Resizes your main menu pet chicken (try 2, 3, or 5) purely on your client; enter cl_ent_scale 1 chicken to reset.',
    descTr:
      'Ana menüdeki pet civciv veya tavuğunun boyutunu kendi ekranında büyütür (örn. 2 veya 4); sıfırlamak için 1 yaz.',
  },
  {
    id: 'draw-chickens',
    cmd: 'r_drawchickens 0',
    altCmd: 'r_drawchickens 1',
    badgeEn: 'Map Chickens Toggle (sv_cheats 1)',
    badgeTr: 'Harita Tavuklarını Gizle / Göster',
    descEn:
      'Hides or shows ambient map chickens on Inferno, Italy, and private servers while sv_cheats 1 is active.',
    descTr:
      'Özel pratik odasında sv_cheats 1 açıkken Inferno/Italy gibi haritalardaki tavukları görünmez yapar veya geri açar.',
  },
  {
    id: 'spawn-chicken',
    cmd: 'ent_create chicken',
    altCmd: 'sv_holiday_mode 1',
    badgeEn: 'Spawn & Holiday Sweaters (sv_cheats 1)',
    badgeTr: 'Tavuk Oluştur & Etkinlik Kazağı',
    descEn:
      'Spawns ambient chickens right where your crosshair points on local lobbies, or enables seasonal sweaters/hats.',
    descTr:
      'Özel sunucuda nişangahın baktığı noktaya harita tavuğu bırakır; sv_holiday_mode 1/2 ile tatil kazağı veya balkabağı kafası takar.',
  },
];

export const CHICKEN_PATCH_NOTES = [
  {
    date: 'Jan 30, 2026',
    titleEn: 'Exploding Chicken Performance Optimization',
    titleTr: 'Patlayan Tavuk Performans Optimizasyonu',
    bodyEn: 'Valve optimized client/server frame timing when exploding chickens trigger simultaneously.',
    bodyTr: 'Aynı anda patlayan harita tavuklarında oluşan FPS düşüşü giderildi.',
  },
  {
    date: 'Mar 4, 2026',
    titleEn: 'Chicken Running Animation Tilt Fix',
    titleTr: 'Koşma Animasyonu Eğim Düzeltmesi',
    bodyEn: 'Fixed a subtle side tilt in ambient CS2 chicken sprint loops across Inferno and Italy.',
    bodyTr: 'Inferno ve Italy haritalarındaki tavuk koşu animasyonundaki hafif yana eğilme düzeltildi.',
  },
  {
    date: 'Sep 22, 2026',
    titleEn: 'Rush Hour Update — Stealth Pet Chickens & Zeus x27',
    titleTr: 'Rush Hour Güncellemesi — Gizli Pet Tavuk Sistemi & Zeus x27',
    bodyEn:
      'Officially added Zeus x27 damage handling for map chickens while quietly launching Tamagotchi-style Pet Chickens (Egg 4948, Feed 4949, HatchBook, 34 variants across Catalana, Polish, and Silkie).',
    bodyTr:
      'Resmî notlarda harita tavuklarına Zeus x27 etkileşimi duyurulurken arka planda Prime Haftalık Drop üzerinden Yumurta (4948), Yem (4949), Civciv, HatchBook ve 34 tavuk varyantlı tam Pet Tavuk sistemi oyuna eklendi.',
  },
];
