import proPlayersMeta from '../data/proPlayersMeta.json' with { type: 'json' };
import proArchiveAudit from '../data/proArchiveAudit.json' with { type: 'json' };
import {
  FEATURED_PRO_SLUGS,
  PRO_PLAYERS,
  getPlayerCrosshairEras,
} from './proCrosshairs.js';

export const PRO_PLAYERS_META = proPlayersMeta;
export const PRO_ARCHIVE_AUDIT = proArchiveAudit;

export const VERIFIED_PRO_PLAYERS = PRO_PLAYERS.filter((p) => Boolean(proPlayersMeta[p.slug]?.hasProfilePage)).map((p) => {
  const meta = proPlayersMeta[p.slug];
  const eras = getPlayerCrosshairEras(p.slug);
  const primary = eras[0] || null;
  return {
    ...p,
    player: meta?.player || p.player,
    realName: meta?.realName || p.realName,
    team: meta?.currentTeam || p.team || null,
    status: meta?.status || 'archive',
    hasProfilePage: true,
    hasVerifiedCrosshair: true,
    lastVerifiedDate: primary?.observedDate || meta?.lastVerifiedDate || null,
    gameVersions: meta?.gameVersions || p.gameVersions,
    eraCount: eras.length,
    featured: FEATURED_PRO_SLUGS.includes(p.slug),
    meta,
    primary,
    eras,
    coverTheme: meta?.coverTheme || 'pro-guides-stage',
    ogImage: meta?.ogImage || '/assets/editorial/pro-guides-stage.webp',
    coverImage: meta?.coverImage || '/assets/editorial/pro-guides-stage.webp',
    coverThumb: meta?.coverThumb || '/assets/editorial/pro-guides-stage-sm.webp',
    equipmentSnapshots: meta?.equipmentSnapshots || [],
    hasVerifiedMouse: Boolean((meta?.equipmentSnapshots || []).some((e) => e.type === 'mouse' && (e.dpi || e.sens))),
    hasVerifiedDisplay: Boolean((meta?.equipmentSnapshots || []).some((e) => e.type === 'display' && e.resolution)),
  };
});

export const VERIFIED_PRO_BY_SLUG = new Map(VERIFIED_PRO_PLAYERS.map((p) => [p.slug, p]));
