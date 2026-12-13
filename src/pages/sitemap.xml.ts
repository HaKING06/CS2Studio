import { SUPPORTED_LANGUAGES } from '../utils/i18n.js';

const SITE = 'https://cs2studio.haking.tr';

/**
 * Modular Sitemap Index for CS2Studio:
 *  - core tools + paginated player directory
 *  - official Valve Tournaments hub + 25 historical event detail archives
 *  - editorial articles
 *  - 21 per-locale verified pro player sitemaps
 */
export function GET() {
  const sitemaps = [
    `${SITE}/sitemaps/core.xml`,
    `${SITE}/sitemaps/tournaments.xml`,
    `${SITE}/sitemaps/articles.xml`,
    `${SITE}/sitemaps/players-root.xml`,
    ...SUPPORTED_LANGUAGES.map((l) => `${SITE}/sitemaps/players-${l.code}.xml`),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemaps.map((loc) => `  <sitemap>\n    <loc>${loc}</loc>\n  </sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
