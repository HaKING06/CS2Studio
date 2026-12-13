import {
  SUPPORTED_LANGUAGES,
  PAGE_SLUGS,
  getLocalizedPath,
} from '../utils/i18n.js';
import { ARTICLE_REGISTRY, getLocalizedArticles } from '../utils/articlesData.js';

const SITE = 'https://cs2studio.haking.tr';
const PAGE_KEYS = Object.keys(PAGE_SLUGS);

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAlternateLinks(pageKey: string, subSlug = '', availableLanguages?: string[]): string {
  const xDefault = `${SITE}${getLocalizedPath('en', pageKey, false, subSlug)}`;
  const links = [
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}" />`,
  ];
  for (const l of SUPPORTED_LANGUAGES) {
    if (availableLanguages && !availableLanguages.includes(l.code)) continue;
    const href = `${SITE}${getLocalizedPath(l.code, pageKey, true, subSlug)}`;
    links.push(`    <xhtml:link rel="alternate" hreflang="${l.code}" href="${href}" />`);
  }
  return links.join('\n');
}

export function GET() {
  const urls: string[] = [];

  // 1. Root unprefixed flagship routes (12 URLs)
  for (const pageKey of PAGE_KEYS) {
    const loc = `${SITE}${getLocalizedPath('en', pageKey, false)}`;
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        buildAlternateLinks(pageKey),
        '  </url>',
      ].join('\n'),
    );
  }

  // 2. Localized /[lang]/... core routes (20 languages x 12 pages = 240 URLs)
  for (const l of SUPPORTED_LANGUAGES) {
    for (const pageKey of PAGE_KEYS) {
      const loc = `${SITE}${getLocalizedPath(l.code, pageKey, true)}`;
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          buildAlternateLinks(pageKey),
          '  </url>',
        ].join('\n'),
      );
    }
  }

  // 3. Root unprefixed dedicated Article routes (12 URLs)
  const enArticles = getLocalizedArticles('en');
  for (const art of enArticles) {
    const loc = `${SITE}${getLocalizedPath('en', 'articles', false, art.slug)}`;
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${art.date}</lastmod>`,
        buildAlternateLinks('articles', art.slug, art.languages),
        '    <image:image>',
        `      <image:loc>${escapeXml(SITE + art.image)}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
  }

  // 4. Localized /[lang]/articles/[slug] dedicated Article routes (20 x 12 = 240 URLs; total = 504 URLs)
  for (const l of SUPPORTED_LANGUAGES) {
    for (const reg of ARTICLE_REGISTRY) {
      if (reg.languages && !reg.languages.includes(l.code)) continue;
      const loc = `${SITE}${getLocalizedPath(l.code, 'articles', true, reg.slug)}`;
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          `    <lastmod>${reg.date}</lastmod>`,
          buildAlternateLinks('articles', reg.slug, reg.languages),
          '    <image:image>',
          `      <image:loc>${escapeXml(SITE + reg.image)}</image:loc>`,
          '    </image:image>',
          '  </url>',
        ].join('\n'),
      );
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
