import {
  SUPPORTED_LANGUAGES,
  PAGE_SLUGS,
  getLocalizedPath,
} from '../../utils/i18n.js';
import {
  DIRECTORY_TOTAL_PAGES,
  getDirectorySubSlug,
} from '../../utils/proDirectory.js';

const SITE = 'https://cs2studio.haking.tr';
// Tournaments hub & event archives live in /sitemaps/tournaments.xml to prevent duplicates.
const PAGE_KEYS = Object.keys(PAGE_SLUGS).filter((k) => k !== 'tournaments');
const SINGAPORE_ARCHIVE_LASTMOD = '2026-12-13';
const SERVERS_HUB_LASTMOD = '2026-12-20';
const ABOUT_PAGE_LASTMOD = '2026-12-20';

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
  const urls: string[] = [];

  // 1. Root unprefixed flagship routes (13 URLs)
  for (const pageKey of PAGE_KEYS) {
    const loc = `${SITE}${getLocalizedPath('en', pageKey, false)}`;
    const lastmodLine =
      pageKey === 'singapore-major'
        ? `    <lastmod>${SINGAPORE_ARCHIVE_LASTMOD}</lastmod>`
        : pageKey === 'servers'
          ? `    <lastmod>${SERVERS_HUB_LASTMOD}</lastmod>`
          : pageKey === 'about'
            ? `    <lastmod>${ABOUT_PAGE_LASTMOD}</lastmod>`
            : null;
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        ...(lastmodLine ? [lastmodLine] : []),
        buildAlternateLinks(pageKey),
        '  </url>',
      ].join('\n'),
    );
  }

  // 2. Localized /[lang]/... core routes (20 x 13 = 260 URLs)
  for (const l of SUPPORTED_LANGUAGES) {
    for (const pageKey of PAGE_KEYS) {
      const loc = `${SITE}${getLocalizedPath(l.code, pageKey, true)}`;
      const lastmodLine =
        pageKey === 'singapore-major'
          ? `    <lastmod>${SINGAPORE_ARCHIVE_LASTMOD}</lastmod>`
          : pageKey === 'servers'
            ? `    <lastmod>${SERVERS_HUB_LASTMOD}</lastmod>`
            : pageKey === 'about'
              ? `    <lastmod>${ABOUT_PAGE_LASTMOD}</lastmod>`
              : null;
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          ...(lastmodLine ? [lastmodLine] : []),
          buildAlternateLinks(pageKey),
          '  </url>',
        ].join('\n'),
      );
    }
  }

  // 3. Server-rendered paginated Pro Player Directory pages (root + 20 languages)
  const dirCover = escapeXml(`${SITE}/assets/editorial/pro-directory-arena.webp`);
  for (let p = 1; p <= DIRECTORY_TOTAL_PAGES; p++) {
    const subSlug = getDirectorySubSlug(p);
    const rootLoc = `${SITE}${getLocalizedPath('en', 'crosshair', false, subSlug)}`;
    urls.push(
      [
        '  <url>',
        `    <loc>${rootLoc}</loc>`,
        buildAlternateLinks('crosshair', subSlug),
        '    <image:image>',
        `      <image:loc>${dirCover}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
    for (const l of SUPPORTED_LANGUAGES) {
      const loc = `${SITE}${getLocalizedPath(l.code, 'crosshair', true, subSlug)}`;
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          buildAlternateLinks('crosshair', subSlug),
          '    <image:image>',
          `      <image:loc>${dirCover}</image:loc>`,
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
