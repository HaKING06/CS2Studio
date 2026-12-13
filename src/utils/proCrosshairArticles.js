import { getPlayerCrosshairEras } from './proCrosshairs.js';

export const CROSSHAIR_ARCHIVE_SLUG = 'cs2-pro-players-crosshair-archive-2012-2026';

const players = [
  ['donk', 'arena', {
    en: 'Try the archived Team Spirit setups against both dark and bright walls to see how a compact crosshair reads while clearing angles.',
    tr: 'Team Spirit dönemindeki kompakt nişangâhları açık ve koyu duvarlarda deneyip açı kontrolünde ne kadar görünür kaldıklarını karşılaştır.',
  }],
  ['m0nesy', 'courtyard', {
    en: 'Compare the crosshair across the archived eras and test it with a rifle or an unscoped AWP. A scoped view uses separate settings.',
    tr: 'Arşivdeki dönemleri karşılaştırıp nişangâhı tüfekle veya dürbünsüz AWP ile dene. Dürbün görünümü ayrı ayarlara bağlıdır.',
  }],
  ['zywoo', 'arena', {
    en: 'Switch between the Vitality-era presets on the same map background to isolate how gap and outline change visibility.',
    tr: 'Gap ve dış çizginin görünürlüğe etkisini görmek için Vitality dönemindeki kayıtları aynı harita arka planında karşılaştır.',
  }],
  ['s1mple', 'courtyard', {
    en: 'Browse entries from several eras. Try older configurations in the CS2 preview before using them in a match.',
    tr: 'Birden fazla dönemden ayarlara bak. Eski kayıtları maçta kullanmadan önce CS2 önizlemesinde dene.',
  }],
  ['niko', 'arena', {
    en: 'Compare the Major-era entry with the 2026 archive entry on a bright surface, then try each again in shadow.',
    tr: 'Major dönemi kaydıyla 2026 arşiv kaydını açık renkli bir yüzeyde karşılaştır, ardından ikisini de gölgede dene.',
  }],
  ['xantares', 'courtyard', {
    en: 'Compare the archived entries by testing the reticle against a moving practice target without changing your own sensitivity.',
    tr: 'Kendi hassasiyetini değiştirmeden hareketli bir antrenman hedefinin üzerinde arşivdeki nişangâhları karşılaştır.',
  }],
  ['ropz', 'arena', {
    en: 'Compare the archived ropz presets at long range, where the gap can change how much of a small target remains visible.',
    tr: 'Uzak mesafede ropz kayıtlarını karşılaştır. Gap, küçük bir hedefin ne kadarını görebildiğini değiştirebilir.',
  }],
];

export const PRO_ARTICLE_LANGUAGES = ['en', 'tr'];

export const PRO_CROSSHAIR_ARTICLES = players.map(([playerSlug, cover, notes]) => {
  const presets = getPlayerCrosshairEras(playerSlug).filter((entry) => entry.shareCode || entry.cs2Code);
  if (!presets.length) throw new Error(`Missing crosshair archive data for ${playerSlug}`);
  return {
    id: `${playerSlug}-cs2-crosshair`,
    slug: `${playerSlug}-cs2-crosshair`,
    category: 'crosshair',
    date: '2026-12-13',
    readTime: '2 min',
    image: `/assets/editorial/pro-crosshair-${cover}.webp`,
    languages: PRO_ARTICLE_LANGUAGES,
    playerSlug,
    presets,
    notes,
    ctas: [
      { targetPage: 'crosshair', query: `?player=${encodeURIComponent(playerSlug)}#pro-crosshair-db` },
      { targetPage: 'articles', query: '', slug: CROSSHAIR_ARCHIVE_SLUG },
    ],
  };
});

export function localizeProCrosshairArticle(article, lang) {
  const name = article.presets[0].player;
  const tr = lang === 'tr';
  const title = tr ? `${name} CS2 Crosshair Kodu ve Nişangâh Ayarları` : `${name} CS2 Crosshair Code & Settings`;
  const summary = tr
    ? `${name} için arşivdeki CS2 crosshair kodlarını kopyala, dönemlere göre nişangâhı karşılaştır ve Crosshair Studio’da dene.`
    : `Copy ${name}’s archived CS2 crosshair codes, compare presets across eras and try them in the CS2 Studio crosshair editor.`;
  return {
    ...article,
    title,
    metaTitle: `${title} | CS2 Studio`,
    metaDesc: summary,
    summary,
    keywords: [`${name} crosshair`, `${name} CS2`],
    tags: [name, 'crosshair'],
    sections: [
      { heading: tr ? 'Dönemleri nasıl karşılaştırırsın?' : 'How to compare the archived presets', body: article.notes[lang] },
      {
        heading: tr ? 'Crosshair kodunu CS2’ye nasıl aktarırsın?' : 'How to import a crosshair code into CS2',
        body: tr
          ? 'CS2’de Ayarlar → Oyun → Nişangâh bölümüne git. Paylaş veya İçe Aktar seçeneğini aç, yukarıdaki kodlardan birini yapıştır ve uygula. Kayıt yılı, oyuncunun bugün aynı ayarları kullandığını göstermez.'
          : 'In CS2, open Settings → Game → Crosshair. Choose Share or Import, paste a code above and apply it. The archive year does not establish that the player still uses the preset.',
      },
    ],
    faqs: [],
    ctaLabels: tr ? [`${name} ayarlarını editörde aç`, 'Tüm oyuncu arşivi'] : [`Open ${name} presets in the editor`, 'Browse the full player archive'],
  };
}
