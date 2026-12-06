import {
  SUPPORTED_LANGUAGES,
  PAGE_SLUGS,
  getLocalizedPath,
} from '../utils/i18n.js';
import { ARTICLE_REGISTRY, getLocalizedArticles } from '../utils/articlesData.js';

const SITE = 'https://cs2studio.haking.tr';
const PAGE_KEYS = Object.keys(PAGE_SLUGS);
const TOP_KEYS = new Set(['home', 'singapore-major', 'commands', 'crosshair', 'chickens', 'articles']);

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAlternateLinks(pageKey: string, subSlug = ''): string {
  const xDefault = `${SITE}${getLocalizedPath('en', pageKey, false, subSlug)}`;
  const links = [
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}" />`,
  ];
  for (const l of SUPPORTED_LANGUAGES) {
    const href = `${SITE}${getLocalizedPath(l.code, pageKey, true, subSlug)}`;
    links.push(`    <xhtml:link rel="alternate" hreflang="${l.code}" href="${href}" />`);
  }
  return links.join('\n');
}

export function GET() {
  const lastmod = new Date().toISOString().split('T')[0];
  const urls: string[] = [];

  // 1. Root unprefixed flagship routes (10 URLs)
  for (const pageKey of PAGE_KEYS) {
    const loc = `${SITE}${getLocalizedPath('en', pageKey, false)}`;
    const priority = TOP_KEYS.has(pageKey) ? '1.0' : '0.9';
    const changefreq = pageKey === 'singapore-major' || pageKey === 'articles' ? 'daily' : 'weekly';
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${changefreq}</changefreq>`,
        `    <priority>${priority}</priority>`,
        buildAlternateLinks(pageKey),
        '  </url>',
      ].join('\n'),
    );
  }

  // 2. Localized /[lang]/... core routes (20 languages x 10 pages = 200 URLs)
  for (const l of SUPPORTED_LANGUAGES) {
    for (const pageKey of PAGE_KEYS) {
      const loc = `${SITE}${getLocalizedPath(l.code, pageKey, true)}`;
      const isFlagship = TOP_KEYS.has(pageKey);
      const priority = isFlagship ? '0.95' : '0.85';
      const changefreq = pageKey === 'singapore-major' || pageKey === 'articles' ? 'daily' : 'weekly';
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          `    <changefreq>${changefreq}</changefreq>`,
          `    <priority>${priority}</priority>`,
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
        `    <lastmod>${art.date || lastmod}</lastmod>`,
        `    <changefreq>weekly</changefreq>`,
        `    <priority>0.9</priority>`,
        buildAlternateLinks('articles', art.slug),
        '    <image:image>',
        `      <image:loc>${SITE}${art.image}</image:loc>`,
        `      <image:title>${escapeXml(art.title)}</image:title>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
  }

  // 4. Localized /[lang]/articles/[slug] dedicated Article routes (20 x 12 = 240 URLs; total = 462 URLs)
  for (const l of SUPPORTED_LANGUAGES) {
    const localizedArts = getLocalizedArticles(l.code);
    const bySlug = Object.fromEntries(localizedArts.map((a) => [a.slug, a]));
    for (const reg of ARTICLE_REGISTRY) {
      const art = bySlug[reg.slug] || reg;
      const loc = `${SITE}${getLocalizedPath(l.code, 'articles', true, reg.slug)}`;
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          `    <lastmod>${reg.date || lastmod}</lastmod>`,
          `    <changefreq>weekly</changefreq>`,
          `    <priority>0.85</priority>`,
          buildAlternateLinks('articles', reg.slug),
          '    <image:image>',
          `      <image:loc>${SITE}${reg.image}</image:loc>`,
          `      <image:title>${escapeXml(art.title)}</image:title>`,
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
