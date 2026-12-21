import { SUPPORTED_LANGUAGES, getLocalizedPath } from '../../utils/i18n.js';
import {
  getAllTournaments,
  SINGAPORE_MAJOR_SLUG,
} from '../../utils/tournaments.js';
import { getCorePosterPath, getTournamentPosterPath } from '../../utils/posterPaths.js';

const SITE = 'https://cs2studio.haking.tr';
const HUB_LASTMOD = '2026-12-13';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAlternateLinks(subSlug = ''): string {
  const xDefault = `${SITE}${getLocalizedPath('en', 'tournaments', false, subSlug)}`;
  const links = [
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}" />`,
  ];
  for (const l of SUPPORTED_LANGUAGES) {
    const href = `${SITE}${getLocalizedPath(l.code, 'tournaments', true, subSlug)}`;
    links.push(`    <xhtml:link rel="alternate" hreflang="${l.code}" href="${href}" />`);
  }
  return links.join('\n');
}

export function GET() {
  const urls: string[] = [];

  // 1. Tournaments Hub (root + 20 localized routes = 21 canonical URLs)
  const hubEntries = [
    { loc: `${SITE}${getLocalizedPath('en', 'tournaments', false)}`, lang: 'en' },
    ...SUPPORTED_LANGUAGES.map((l) => ({
      loc: `${SITE}${getLocalizedPath(l.code, 'tournaments', true)}`,
      lang: l.code,
    })),
  ];

  for (const entry of hubEntries) {
    const hubCover = escapeXml(`${SITE}${getCorePosterPath(entry.lang, 'tournaments')}`);
    urls.push(
      [
        '  <url>',
        `    <loc>${entry.loc}</loc>`,
        `    <lastmod>${HUB_LASTMOD}</lastmod>`,
        buildAlternateLinks(''),
        '    <image:image>',
        `      <image:loc>${hubCover}</image:loc>`,
        '    </image:image>',
        '  </url>',
      ].join('\n'),
    );
  }

  // 2. Historical Tournament Event Archives (25 non-Singapore slugs x 21 locales = 525 canonical URLs)
  // Note: PGL Major Singapore 2026 keeps its canonical URL at /singapore-major/ in /sitemaps/core.xml.
  const detailEvents = getAllTournaments().filter((ev) => ev.slug !== SINGAPORE_MAJOR_SLUG);

  for (const ev of detailEvents) {
    const lastmod = ev.lastVerifiedAt || HUB_LASTMOD;
    const altLinks = buildAlternateLinks(ev.slug);

    const locales = [
      { loc: `${SITE}${getLocalizedPath('en', 'tournaments', false, ev.slug)}`, lang: 'en' },
      ...SUPPORTED_LANGUAGES.map((l) => ({
        loc: `${SITE}${getLocalizedPath(l.code, 'tournaments', true, ev.slug)}`,
        lang: l.code,
      })),
    ];

    for (const item of locales) {
      const coverLoc = escapeXml(`${SITE}${getTournamentPosterPath(item.lang, ev.slug)}`);
      urls.push(
        [
          '  <url>',
          `    <loc>${item.loc}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          altLinks,
          '    <image:image>',
          `      <image:loc>${coverLoc}</image:loc>`,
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
