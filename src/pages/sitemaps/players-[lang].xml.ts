import { SUPPORTED_LANGUAGES, getLocalizedPath, getStaticLangPaths } from '../../utils/i18n.js';
import { PRO_CROSSHAIR_ARTICLES } from '../../utils/proCrosshairArticles.js';
import { getProPosterPath } from '../../utils/posterPaths.js';

const SITE = 'https://cs2studio.haking.tr';

export const getStaticPaths = getStaticLangPaths;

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

export function GET({ params }: { params: { lang: string } }) {
  const lang = params.lang;
  const urls = PRO_CROSSHAIR_ARTICLES.map((art) => {
    const loc = `${SITE}${getLocalizedPath(lang, 'articles', true, art.slug)}`;
    const imgLoc = escapeXml(`${SITE}${getProPosterPath(lang, art.playerSlug, art.image)}`);
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      ...(art.modifiedAt ? [`    <lastmod>${art.modifiedAt}</lastmod>`] : []),
      buildAlternateLinks(art.slug),
      '    <image:image>',
      `      <image:loc>${imgLoc}</image:loc>`,
      '    </image:image>',
      '  </url>',
    ].join('\n');
  });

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
