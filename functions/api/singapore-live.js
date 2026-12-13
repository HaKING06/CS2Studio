/**
 * PGL Major Singapore 2026 concluded on December 13, 2026 and is permanently archived.
 * Live upstream Liquipedia polling has been disabled.
 */
export async function onRequestGet() {
  return new Response(
    JSON.stringify({
      ok: false,
      archived: true,
      tournament: 'PGL Major Singapore 2026',
      status: 'completed',
      champion: 'FURIA',
      runnerUp: 'Natus Vincere',
      finalScore: '3-1',
      message: 'PGL Major Singapore 2026 is completed and permanently archived. Live polling is disabled.',
      archiveUrl: '/singapore-major/',
      hubUrl: '/tournaments/',
    }),
    {
      status: 410,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      },
    },
  );
}
