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

const HEADERS = {
  'User-Agent': 'CS2Studio-Sync/0.9.0 (https://cs2studio.haking.tr; cs2studio@haking.tr)',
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

async function main() {
  let existingPayload = null;
  if (fs.existsSync(OUT_FILE)) {
    try {
      existingPayload = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    } catch {
      existingPayload = null;
    }
  }

  const [s1Raw, s2Raw, s3Raw, poRaw] = await Promise.all([
    fetchPageWikitext('PGL/2026/Singapore/Stage_1'),
    fetchPageWikitext('PGL/2026/Singapore/Stage_2'),
    fetchPageWikitext('PGL/2026/Singapore/Stage_3'),
    fetchPageWikitext('PGL/2026/Singapore/Playoffs'),
  ]);

  const freshPayload = {
    ok: true,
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

  const payload = mergeMajorPayloadsNonRegressive(existingPayload, freshPayload);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const serialized = JSON.stringify(payload, null, 2);
  fs.writeFileSync(OUT_FILE, serialized + '\n', 'utf8');
  fs.writeFileSync(
    OUT_MODULE,
    `// Auto-generated from Liquipedia snapshot by scripts/sync_major_data.mjs\nexport default ${serialized};\n`,
    'utf8',
  );
  console.log(
    `Synced Singapore Major 2026 -> s1:${payload.stage1Matches.length} s2:${payload.stage2Matches.length} s3:${payload.stage3Matches.length} gfStatus:${payload.playoffs?.gf?.status}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
