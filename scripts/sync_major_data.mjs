#!/usr/bin/env node
/**
 * Tournament Snapshot Sync Utility — PGL Major Singapore 2026 (ARCHIVED)
 *
 * Completed/archived events are skipped automatically without issuing any network requests.
 * Manual archive correction path:
 *   node scripts/sync_major_data.mjs --force
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  mergeMajorPayloadsNonRegressive,
  parseLiquipediaPlayoffs,
  parseLiquipediaSwissStage,
} from '../src/utils/liquipediaParser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'public', 'data', 'singapore2026.json');
const OUT_MODULE = path.join(ROOT, 'src', 'utils', 'singaporeSnapshot.js');

const ARCHIVED_TOURNAMENTS = new Set(['PGL Major Singapore 2026']);
const FORCE_REFRESH = process.argv.includes('--force');

const HEADERS = {
  'User-Agent': 'CS2Studio-ArchiveCorrection/0.13.0 (https://cs2studio.haking.tr; cs2studio@haking.tr)',
  Accept: 'application/json',
  'Accept-Encoding': 'gzip, deflate',
};

async function fetchPageWikitext(pageTitle) {
  const url = `https://liquipedia.net/counterstrike/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=wikitext|revid&format=json`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Liquipedia HTTP ${res.status} for ${pageTitle}`);
  const json = await res.json();
  if (!json?.parse?.wikitext?.['*']) {
    throw new Error(`Missing wikitext for ${pageTitle}`);
  }
  return {
    revid: json.parse.revid || null,
    wikitext: json.parse.wikitext['*'],
  };
}

function isEventCompletedOrArchived(existingPayload) {
  if (!existingPayload) return false;
  if (existingPayload.archived === true) return true;
  if (ARCHIVED_TOURNAMENTS.has(existingPayload.tournament)) return true;
  if (existingPayload.playoffs?.gf?.status === 'finished' && existingPayload.playoffs?.gf?.winnerId) {
    return true;
  }
  return false;
}

async function main() {
  let existingPayload = null;
  if (fs.existsSync(OUT_FILE)) {
    try {
      existingPayload = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    } catch {
      existingPayload = null;
    }
  }

  if (!FORCE_REFRESH && isEventCompletedOrArchived(existingPayload)) {
    console.log(
      `[sync-major] SKIP: "${existingPayload?.tournament || 'PGL Major Singapore 2026'}" is completed and archived. Zero network requests issued. Pass --force for a manual archive correction.`,
    );
    return;
  }

  const [s1Raw, s2Raw, s3Raw, poRaw] = await Promise.all([
    fetchPageWikitext('PGL/2026/Singapore/Stage_1'),
    fetchPageWikitext('PGL/2026/Singapore/Stage_2'),
    fetchPageWikitext('PGL/2026/Singapore/Stage_3'),
    fetchPageWikitext('PGL/2026/Singapore/Playoffs'),
  ]);

  const freshPayload = {
    ok: true,
    archived: true,
    tournament: 'PGL Major Singapore 2026',
    source: 'liquipedia-snapshot',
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

  const payload = {
    ...mergeMajorPayloadsNonRegressive(existingPayload, freshPayload),
    archived: true,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const serialized = JSON.stringify(payload, null, 2);
  fs.writeFileSync(OUT_FILE, serialized + '\n', 'utf8');
  fs.writeFileSync(
    OUT_MODULE,
    `// Frozen final archive snapshot for PGL Major Singapore 2026 (manual override: scripts/sync_major_data.mjs --force)\nexport default ${serialized};\n`,
    'utf8',
  );
  console.log(
    `[sync-major] Manual correction synced -> s1:${payload.stage1Matches.length} s2:${payload.stage2Matches.length} s3:${payload.stage3Matches.length} gfStatus:${payload.playoffs?.gf?.status}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
