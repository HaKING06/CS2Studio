import {
  parseLiquipediaPlayoffs,
  parseLiquipediaSwissStage,
} from '../../src/utils/liquipediaParser.js';

const HEADERS = {
  'User-Agent': 'CS2Studio-Edge/0.9.0 (https://cs2studio.haking.tr; cs2studio@haking.tr)',
  Accept: 'application/json',
  'Accept-Encoding': 'gzip, deflate',
};

async function fetchLiquipediaPage(pageTitle) {
  const url = `https://liquipedia.net/counterstrike/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=wikitext|revid&format=json`;
  const res = await fetch(url, {
    headers: HEADERS,
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return {
    revid: data?.parse?.revid || null,
    wikitext: data?.parse?.wikitext?.['*'] || '',
  };
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const bypassCache = reqUrl.searchParams.get('fresh') === '1';
  const cache = typeof caches !== 'undefined' && caches?.default ? caches.default : null;
  const cacheKey = new Request(`${reqUrl.origin}/api/singapore-live`);

  if (cache && !bypassCache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    // Stage 3 & Playoffs change live; Stage 1 & 2 already concluded (fetched too for completeness)
    const [s1Raw, s2Raw, s3Raw, poRaw] = await Promise.all([
      fetchLiquipediaPage('PGL/2026/Singapore/Stage_1'),
      fetchLiquipediaPage('PGL/2026/Singapore/Stage_2'),
      fetchLiquipediaPage('PGL/2026/Singapore/Stage_3'),
      fetchLiquipediaPage('PGL/2026/Singapore/Playoffs'),
    ]);

    const body = {
      ok: true,
      tournament: 'PGL Major Singapore 2026',
      source: 'liquipedia-live',
      syncedAt: new Date().toISOString(),
      revisions: {
        stage1: s1Raw.revid,
        stage2: s2Raw.revid,
        stage3: s3Raw.revid,
        playoffs: poRaw.revid,
      },
      stage1Matches: parseLiquipediaSwissStage(s1Raw.wikitext, 'stage1'),
      stage2Matches: parseLiquipediaSwissStage(s2Raw.wikitext, 'stage2'),
      stage3Matches: parseLiquipediaSwissStage(s3Raw.wikitext, 'stage3'),
      playoffs: parseLiquipediaPlayoffs(poRaw.wikitext),
    };

    const response = new Response(JSON.stringify(body), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        // Serve cached for 90s at Cloudflare edge, allow stale-while-revalidate
        'Cache-Control': 'public, max-age=45, s-maxage=90, stale-while-revalidate=300',
      },
    });

    if (cache) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: String(err?.message || 'Upstream unavailable'),
        syncedAt: new Date().toISOString(),
      }),
      {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}
