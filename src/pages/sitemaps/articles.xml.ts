import { SUPPORTED_LANGUAGES, getLocalizedPath } from '../../utils/i18n.js';
import { EDITORIAL_ARTICLE_REGISTRY } from '../../utils/articlesData.js';
import { getArticlePosterPath } from '../../utils/posterPaths.js';

const SITE = 'https://cs2studio.haking.tr';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAlternateLinks(slug: string): string {
  const xDefault = `${SITE}${getLocalizedPath('en', 'articles', false, slug)}`;
  const links = [
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}" />`,
  ];
  for (const l of SUPPORTED_LANGUAGES) {
    const href = `${SITE}${getLocalizedPath(l.code, 'articles', true, slug)}`;
    links.push(`    <xhtml:link rel="alternate" hreflang="${l.code}" href="${href}" />`);
  }
  return links.join('\n');
}

export function GET() {
  const urls: string[] = [];

  for (const art of EDITORIAL_ARTICLE_REGISTRY) {
    const enImgLoc = escapeXml(`${SITE}${getArticlePosterPath('en', art.slug)}`);
    const altLinks = buildAlternateLinks(art.slug);

    // Root unprefixed editorial guide
    const rootLoc = `${SITE}${getLocalizedPath('en', 'articles', false, art.slug)}`;
    urls.push(
      [
        '  <url>',
        `    <loc>${rootLoc}</loc>`,
        `    <lastmod>${art.date}</lastmod>`,
        altLinks,
        '    <image:image>',
        `      <image:loc>${enImgLoc}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );

    // 20 localized editorial guides (each referencing its own native-language 1200x630 WebP poster)
    for (const l of SUPPORTED_LANGUAGES) {
      const loc = `${SITE}${getLocalizedPath(l.code, 'articles', true, art.slug)}`;
      const langImgLoc = escapeXml(`${SITE}${getArticlePosterPath(l.code, art.slug)}`);
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          `    <lastmod>${art.date}</lastmod>`,
          altLinks,
          '    <image:image>',
          `      <image:loc>${langImgLoc}</image:loc>`,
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
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
