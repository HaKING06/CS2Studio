import {
  SUPPORTED_LANGUAGES,
  PAGE_SLUGS,
  getLocalizedPath,
} from '../../utils/i18n.js';
import {
  DIRECTORY_TOTAL_PAGES,
  getDirectorySubSlug,
} from '../../utils/proDirectory.js';
import { getCorePosterPath } from '../../utils/posterPaths.js';

const SITE = 'https://cs2studio.haking.tr';
// Tournaments hub & event archives live in /sitemaps/tournaments.xml to prevent duplicates.
const PAGE_KEYS = Object.keys(PAGE_SLUGS).filter((k) => k !== 'tournaments');
const SINGAPORE_ARCHIVE_LASTMOD = '2026-12-13';
const V015_ROUTES_LASTMOD = '2026-12-20';
const V016_ROUTES = new Set(['sensitivity', 'binds', 'callouts', 'trade-up', 'calculators']);
const V016_ROUTES_LASTMOD = '2026-12-20';
const V017_ROUTES = new Set(['weapons', 'aim-test', 'spray-arena']);
const V017_ROUTES_LASTMOD = '2026-12-21';

function getLastmodLine(pageKey: string): string | null {
  if (pageKey === 'singapore-major') return `    <lastmod>${SINGAPORE_ARCHIVE_LASTMOD}</lastmod>`;
  if (pageKey === 'servers' || pageKey === 'about') return `    <lastmod>${V015_ROUTES_LASTMOD}</lastmod>`;
  if (V016_ROUTES.has(pageKey)) return `    <lastmod>${V016_ROUTES_LASTMOD}</lastmod>`;
  if (V017_ROUTES.has(pageKey)) return `    <lastmod>${V017_ROUTES_LASTMOD}</lastmod>`;
  return null;
}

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

  // 1. Root unprefixed flagship routes (21 URLs, each paired with its EN localized 1200x630 poster)
  for (const pageKey of PAGE_KEYS) {
    const loc = `${SITE}${getLocalizedPath('en', pageKey, false)}`;
    const lastmodLine = getLastmodLine(pageKey);
    const imgLoc = escapeXml(`${SITE}${getCorePosterPath('en', pageKey)}`);
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        ...(lastmodLine ? [lastmodLine] : []),
        buildAlternateLinks(pageKey),
        '    <image:image>',
        `      <image:loc>${imgLoc}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
  }

  // 2. Localized /[lang]/... core routes (20 x 21 = 420 URLs, each paired with its native-language poster)
  for (const l of SUPPORTED_LANGUAGES) {
    for (const pageKey of PAGE_KEYS) {
      const loc = `${SITE}${getLocalizedPath(l.code, pageKey, true)}`;
      const lastmodLine = getLastmodLine(pageKey);
      const imgLoc = escapeXml(`${SITE}${getCorePosterPath(l.code, pageKey)}`);
      urls.push(
        [
          '  <url>',
          `    <loc>${loc}</loc>`,
          ...(lastmodLine ? [lastmodLine] : []),
          buildAlternateLinks(pageKey),
          '    <image:image>',
          `      <image:loc>${imgLoc}</image:loc>`,
          '    </image:image>',
          '  </url>',
        ].join('\n'),
      );
    }
  }

  // 3. Server-rendered paginated Pro Player Directory pages (root + 20 languages)
  for (let p = 1; p <= DIRECTORY_TOTAL_PAGES; p++) {
    const subSlug = getDirectorySubSlug(p);
    const rootLoc = `${SITE}${getLocalizedPath('en', 'crosshair', false, subSlug)}`;
    const enDirCover = escapeXml(`${SITE}${getCorePosterPath('en', 'crosshair', subSlug)}`);
    urls.push(
      [
        '  <url>',
        `    <loc>${rootLoc}</loc>`,
        buildAlternateLinks('crosshair', subSlug),
        '    <image:image>',
        `      <image:loc>${enDirCover}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
    for (const l of SUPPORTED_LANGUAGES) {
      const loc = `${SITE}${getLocalizedPath(l.code, 'crosshair', true, subSlug)}`;
      const dirCover = escapeXml(`${SITE}${getCorePosterPath(l.code, 'crosshair', subSlug)}`);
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
