import { VERIFIED_PRO_PLAYERS } from '../../utils/proPlayersServer.js';

export function GET() {
  const payload = VERIFIED_PRO_PLAYERS.map((p) => {
    const primary = p.primary;
    const s = primary?.settings || {};
    const years = Array.from(
      new Set(
        (p.eras || [])
          .map((e) => (e.observedDate ? e.observedDate.slice(0, 4) : String(e.year || '').slice(0, 4)))
          .filter((y) => /^\d{4}$/.test(y)),
      ),
    );
    return {
      slug: p.slug,
      player: p.player,
      realName: p.realName || '',
      team: p.team || primary?.team || '',
      status: p.status || 'archive',
      game: primary?.gameVersion || 'CS2',
      games: p.gameVersions || [primary?.gameVersion || 'CS2'],
      years,
      date: primary?.observedDate || primary?.year || '',
      code: primary?.shareCode || primary?.cs2Code || '',
      pid: primary?.id || '',
      eraCount: p.eraCount || 1,
      s: [
        Number(s.style ?? 4),
        Number(s.length ?? 2),
        Number(s.thickness ?? 1),
        Number(s.gap ?? 0),
        Number(s.red ?? 0),
        Number(s.green ?? 255),
        Number(s.blue ?? 0),
        Number(s.outlineMode ?? 0),
        s.centerDotEnabled ? 1 : 0,
        s.tStyleEnabled ? 1 : 0,
      ],
    };
  });

  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
