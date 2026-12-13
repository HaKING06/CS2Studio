import {
  PRO_ARCHIVE_AUDIT,
  VERIFIED_PRO_PLAYERS,
} from './proPlayersServer.js';

export const DIRECTORY_PAGE_SIZE = 32;
export const DIRECTORY_TOTAL_PAGES = Math.max(
  1,
  Math.ceil(VERIFIED_PRO_PLAYERS.length / DIRECTORY_PAGE_SIZE),
);

export const DIRECTORY_TEAMS = Array.from(
  new Set(
    VERIFIED_PRO_PLAYERS.map((p) => p.team || p.primary?.team)
      .filter((t) => Boolean(t && t !== 'Pro Circuit')),
  ),
).sort((a, b) => a.localeCompare(b));

export const DIRECTORY_YEARS = Array.from(
  new Set(
    VERIFIED_PRO_PLAYERS.flatMap((p) =>
      (p.eras || []).map((e) => (e.observedDate ? e.observedDate.slice(0, 4) : String(e.year || '').slice(0, 4))),
    ).filter((y) => /^\d{4}$/.test(y)),
  ),
).sort((a, b) => Number(b) - Number(a));

export function getDirectorySubSlug(pageNum = 1) {
  return pageNum <= 1 ? 'players' : `players/page/${pageNum}`;
}

export function getDirectoryPageData(pageNum = 1) {
  const safePage = Math.max(1, Math.min(DIRECTORY_TOTAL_PAGES, Number(pageNum) || 1));
  const start = (safePage - 1) * DIRECTORY_PAGE_SIZE;
  const items = VERIFIED_PRO_PLAYERS.slice(start, start + DIRECTORY_PAGE_SIZE);
  return {
    items,
    page: safePage,
    totalPages: DIRECTORY_TOTAL_PAGES,
    totalVerified: PRO_ARCHIVE_AUDIT.verifiedProfilePages,
    totalArchive: PRO_ARCHIVE_AUDIT.totalUniquePlayers,
    awaitingVerification: PRO_ARCHIVE_AUDIT.awaitingVerificationPlayers,
    teams: DIRECTORY_TEAMS,
    years: DIRECTORY_YEARS,
  };
}
