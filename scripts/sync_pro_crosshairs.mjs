import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decodeAnyShareCode,
  encodeCrosshairCode,
  encodeOct2026ShareCode,
  generateCrosshairConVars,
} from '../src/utils/shareCode.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PRO_JSON_PATH = path.join(ROOT, 'src', 'data', 'proCrosshairs.json');
const PLAYERS_META_PATH = path.join(ROOT, 'src', 'data', 'proPlayersMeta.json');
const REPORT_PATH = path.join(ROOT, 'src', 'data', 'proArchiveAudit.json');

const USER_AGENT = 'CS2Studio-ProArchive/0.15.0 (https://cs2studio.haking.tr/; CC-BY-SA attribution)';
const CS2_LAUNCH_DATE = '2023-09-27';

// Canonical slug remapping for legacy duplicate or punctuation-trailing slugs.
const SLUG_CANONICAL_MAP = {
  'nbk-': 'nbk',
  'hunter-': 'hunter',
  'kair0n-': 'kair0n',
  'gxx-': 'gxx',
  'slaxz-': 'slaxz',
  leo_drk: 'leo-drk',
};

// Explicit Liquipedia Counter-Strike page title overrides for disambiguation / exact casing.
const LIQUIPEDIA_TITLE_OVERRIDES = {
  donk: 'Donk',
  m0nesy: 'M0NESY',
  zywoo: 'ZywOo',
  s1mple: 'S1mple',
  niko: 'NiKo',
  'niko-danish': 'Niko (Danish player)',
  xantares: 'XANTARES',
  ropz: 'Ropz',
  device: 'Dev1ce',
  b1t: 'B1t',
  jl: 'JL',
  sh1ro: 'Sh1ro',
  kennys: 'KennyS',
  olofmeister: 'Olofmeister',
  scream: 'ScreaM (Belgian player)',
  coldzera: 'Coldzera',
  fallen: 'FalleN',
  f0rest: 'F0rest',
  'get-right': 'GeT_RiGhT',
  nbk: 'NBK-',
  hunter: 'HuNter-',
  happy: 'Happy',
  krimz: 'KRIMZ',
  jw: 'JW',
  flusha: 'Flusha',
  snax: 'Snax',
  karrigan: 'Karrigan',
  taz: 'TaZ',
  neo: 'NEO',
  guardian: 'GuardiaN',
  pashabiceps: 'PashaBiceps',
  shox: 'Shox',
  smithzz: 'SmithZz',
  rpk: 'RpK',
  dosia: 'Dosia',
  markeloff: 'Markeloff',
  hiko: 'Hiko',
  friberg: 'Friberg',
  xizt: 'Xizt',
  fifflaren: 'Fifflaren',
  friis: 'Friis',
  rain: 'Rain',
  twistzz: 'Twistzz',
  broky: 'Broky',
  elige: 'EliGE',
  naf: 'NAF',
  kscerato: 'KSCERATO',
  yuurih: 'Yuurih',
  frozen: 'Frozen',
  spinx: 'Spinx',
  flamez: 'FlameZ',
  mezii: 'Mezii',
  apex: 'ApEX',
  torzsi: 'Torzsi',
  jimpphat: 'Jimpphat',
  xertion: 'XertioN',
  brollan: 'Brollan',
  w0nderful: 'W0nderful',
  im: 'IM',
  aleksib: 'Aleksib',
  chopper: 'Chopper',
  zont1x: 'Zont1x',
  magixx: 'Magixx',
  malbsmd: 'MalbsMd',
  heavygod: 'HeavyGod',
  sunpayus: 'SunPayus',
  nertz: 'NertZ',
  yekindar: 'YEKINDAR',
  wicadia: 'Wicadia',
  woxic: 'Woxic',
  maj3r: 'MAJ3R',
  jottaaa: 'JottAAA',
  senzu: 'Senzu',
  '910': '910',
  mzinho: 'Mzinho',
  blitz: 'BLitz',
  molodoy: 'Molodoy',
  kyousuke: 'Kyousuke',
  kyxsan: 'Kyxsan',
  teses: 'TeSeS',
  magisk: 'Magisk',
  stavn: 'Stavn',
  jabbi: 'Jabbi',
  cadian: 'CadiaN',
  staehr: 'Staehr',
  fl1t: 'FL1T',
  fame: 'Fame',
  jame: 'Jame',
  electronic: 'ElectroNic',
  grim: 'Grim',
  hallzerk: 'Hallzerk',
  jt: 'JT (South African player)',
  rez: 'REZ',
  ultimate: 'Ultimate',
  icy: 'ICY',
  dupreeh: 'Dupreeh',
  gla1ve: 'Gla1ve',
  xyp9x: 'Xyp9x',
  jks: 'Jks',
  siuhy: 'Siuhy',
  blamef: 'BlameF',
  tabsen: 'TabseN',
  syrson: 'SyrsoN',
  k0nfig: 'K0nfig',
  es3tag: 'Es3tag',
  valde: 'Valde',
  fer: 'Fer',
  fnx: 'Fnx',
  taco: 'TACO',
  boltz: 'Boltz',
  chelo: 'Chelo',
  art: 'ArT',
  skullz: 'Skullz',
  insani: 'Insani',
  biguzera: 'Biguzera',
  dumau: 'Dumau',
  latto: 'Latto',
  felps: 'Felps',
  hen1: 'HEN1',
  lucas1: 'LUCAS1',
  vsm: 'Vsm',
  stewie2k: 'Stewie2K',
  tarik: 'Tarik',
  autimatic: 'Autimatic',
  brehze: 'Brehze',
  nitr0: 'Nitr0',
  skadoodle: 'Skadoodle',
  shroud: 'Shroud',
  flamie: 'Flamie',
  edward: 'Edward',
  zeus: 'Zeus (Ukrainian player)',
  boombl4: 'Boombl4',
  perfecto: 'Perfecto',
  ax1le: 'Ax1Le',
  hobbit: 'HObbit',
  interz: 'Interz',
  nafany: 'Nafany',
  degster: 'Degster',
  m0nesy: 'M0NESY',
  kair0n: 'KaiR0N-',
  zorte: 'Zorte',
  norbert: 'N0rb3r7',
  qikert: 'Qikert',
  buster: 'Buster',
  yekindar: 'YEKINDAR',
  mantuu: 'Mantuu',
  dycha: 'Dycha',
  hades: 'Hades (Polish player)',
  kylar: 'Kylar',
  goofy: 'Goofy',
  byali: 'Byali',
  michu: 'MICHU',
  rallen: 'Rallen',
  oskar: 'Oskar',
  styko: 'STYKO',
  allu: 'Allu',
  sergej: 'Sergej',
  aerial: 'Aerial',
  xseven: 'XseveN',
  jampi: 'Jamppi',
  suNny: 'SuNny',
  sunny: 'SuNny',
  issaa: 'ISSAA',
  calyx: 'Calyx',
  imoRR: 'ImoRR',
  imorr: 'ImoRR',
  woro2k: 'Woro2k',
  sdy: 'Sdy',
  headtr1ck: 'Headtr1ck',
  demqq: 'DemQQ',
  kvem: 'Kvem',
  r1nkle: 'R1nkle',
  maka: 'Maka',
  bodyy: 'Bodyy',
  afro: 'Afro',
  djoko: 'Djoko',
  graviti: 'Graviti',
  // Exclude known ambiguous non-matching Liquipedia titles unless exact match verified
  rage: '__SKIP__',
  mds: '__SKIP__',
  hs: '__SKIP__',
  misutaaa: 'Misutaaa',
  kyojin: 'Kyojin',
  amanek: 'AmaNEk',
  jackz: 'JACKZ',
  nexa: 'Nexa',
  mad: 'Maden',
  maden: 'Maden',
  acoR: 'AcoR',
  acor: 'AcoR',
  hooxi: 'HooXi',
  roeJ: 'RoeJ',
  roej: 'RoeJ',
  nicoodoz: 'Nicoodoz',
  sjuush: 'Sjuush',
  refrezh: 'Refrezh',
  farlig: 'Farlig',
  zyphon: 'Zyphon',
  kjaerbye: 'Kjaerbye',
  aizy: 'Aizy',
  msl: 'MSL',
  cajunb: 'Cajunb',
  k0nfig: 'K0nfig',
  b0rup: 'B0RUP',
  faven: 'FaveN',
  krimbo: 'Krimbo',
  tizian: 'TiziaN',
  kito: 'K1to',
  k1to: 'K1to',
  prosus: 'Prosus',
  jdc: 'JDC',
  slaxz: 'Slaxz-',
  rigon: 'RigoN',
  sinnopsyy: 'Sinnopsyy',
  juanflatroo: 'Juanflatroo',
  gxx: 'Gxx-',
  dexter: 'Dexter',
  liazz: 'Liazz',
  aliStair: 'AliStair',
  alistair: 'AliStair',
  matys: 'Matys',
  ins: 'INS',
  vexite: 'Vexite',
  gratisfaction: 'Gratisfaction',
  bnTeT: 'BnTeT',
  bntet: 'BnTeT',
  kaze: 'Kaze',
  somebody: 'Somebody',
  summer: 'Summer',
  attacker: 'Attacker',
  jamyoung: 'JamYoung',
  mercury: 'Mercury',
  jee: 'Jee',
  osee: 'OSee',
  floppy: 'Floppy',
  fang: 'FaNg',
  junior: 'Junior',
  hexa: 'HexT',
  hext: 'HexT',
  swisher: 'Swisher',
  lake: 'Lake',
  malbsmd: 'MalbsMd',
  dav1deus: 'Dav1deuS',
  try: 'Try',
  luken: 'Luken',
  max: 'Max',
  dgt: 'Dgt',
  nqz: 'Nqz',
  lux: 'Lux',
  snow: 'Snow',
  kauez: 'Kauez',
  drop: 'Drop',
  saffee: 'Saffee',
  exit: 'Exit',
  brnz4n: 'Brnz4n',
  wood7: 'WOOD7',
  vini: 'VINI',
  kngv: 'KNgV-',
  'kngv-': 'KNgV-',
  steel: 'Steel (Brazilian player)',
  zews: 'Zews',
  boltz: 'Boltz',
  trk: 'Trk',
  maluk3: 'Maluk3',
  yzn: 'Yzn',
  isak: 'Isak',
  ztr: 'Ztr',
  phzy: 'Phzy',
  nawwk: 'Nawwk',
  plopski: 'Plopski',
  hampus: 'Hampus',
  twist: 'Twist',
  lekr0: 'Lekr0',
  dennis: 'Dennis',
  draken: 'Draken',
  disco_doplan: 'Disco doplan',
  golden: 'Golden',
  pyth: 'Pyth',
  pronax: 'Pronax',
  schneider: 'Znajder',
  znajder: 'Znajder',
  rain: 'Rain',
  jkaem: 'Jkaem',
  rubino: 'RUBINO',
  cromen: 'Cromen',
  cromen: 'Cromen',
  hallzerk: 'Hallzerk',
  sense: 'Sense',
  grus: 'Grus',
  k0nfig: 'K0nfig',
  twistzz: 'Twistzz',
  el1an: 'El1an',
  nickelback: 'NickelBack',
  forester: 'Forester',
  kRad: 'Krad',
  krad: 'Krad',
  lack1: 'Lack1',
  mir: 'Mir',
  chopper: 'Chopper',
  magixx: 'Magixx',
  sdy: 'Sdy',
  patsi: 'Patsi',
  s1ren: 'S1ren',
  kaiR0N: 'Kair0N-',
  artfr0st: 'ArtFr0st',
  shalfey: 'Shalfey',
  glowiing: 'Glowiing',
  deko: 'Deko',
  lollipop21k: 'Lollipop21k',
  seized: 'Seized',
  bondik: 'Bondik',
  worldedit: 'WorldEdit',
  waylander: 'WayLander',
  starix: 'Starix',
  ceh9: 'Ceh9',
  ange1: 'ANGE1',
  adren: 'AdreN',
  mou: 'Mou',
  sanji: 'SANJI',
  neaLaN: 'NeaLaN',
  nealan: 'NeaLaN',
  dastan: 'Dastan',
  chrisj: 'ChrisJ',
  cruc1al: 'CRUC1AL',
  fashr: 'FASHR',
  thomas: 'Thomas',
  smooya: 'Smooya',
  alex: 'Alex (Spanish player)',
  lucky: 'Lucky (Danish player)',
  cypher: 'CYPHER',
  volt: 'Volt',
  gizmy: 'Gizmy',
  azi: 'AZR',
  azr: 'AZR',
  jks: 'Jks',
  spunj: 'SPUNJ',
  rickeh: 'Rickeh',
  ustilo: 'USTILO',
  liazz: 'Liazz',
  kuben: 'Kuben',
  loord: 'Loord',
  snatchie: 'Snatchie',
  innocent: 'Innocent',
  szpero: 'SZPERO',
  furlan: 'Furlan',
  gruby: 'GruBy',
  rallen: 'Rallen',
  keoz: 'Keoz',
  boros: 'BOROS',
  xfl0ud: 'Xfl0ud',
  imoRR: 'ImoRR',
  woxic: 'Woxic',
  calyx: 'Calyx',
  paz: 'Paz',
  ngin: 'NgiN',
  hardstyle: 'Hardstyle',
  story: 'Story',
  ewjerkz: 'Ewjerkz',
  mutiris: 'MUTiRiS',
  rmn: 'Rmn',
  arrozdoce: 'Arrozdoce',
  stadodo: 'Stadodo',
  fox: 'Fox (Portuguese player)',
  mopoz: 'Mopoz',
  alex_es: 'Alex (Spanish player)',
  dav1g: 'Dav1g',
  sausol: 'Sausol',
  martinezsa: 'MartinezSa',
  adamS: 'AdamS',
  adams: 'AdamS',
  lowel: 'LoWel',
  mixwell: 'Mixwell',
  krystal: 'Krystal',
  denis: 'Denis',
  spiidi: 'Spiidi',
  gob_b: 'Gob b',
  nex: 'Nex',
  tabsen: 'TabseN',
  syrson: 'SyrsoN',
  redgar: 'Redgar',
  karrigan: 'Karrigan',
  blamef: 'BlameF',
};

// Notable active 2025-2026 Tier-1 / Major pros to include if not already in legacy archive
// (ONLY added when Liquipedia returns a verified dated Crosshair table!).
const EXTRA_LIQUIPEDIA_PROS = {
  techno4k: 'Techno4K',
  xkacpersky: 'XKacpersky',
  chr1zn: 'Chr1zN',
  emiliaqaq: 'EmiliaQAQ',
  gr1ks: 'Gr1ks',
  hyped: 'Hyped',
  launx: 'LauNX',
  moseyuh: 'Moseyuh',
  regali: 'Regali',
  sl3nd: 'Sl3nd',
  starry: 'Starry',
  susp: 'Susp',
  westmelon: 'Westmelon',
  z4kr: 'Z4kr',
  jcobbb: 'Jcobbb',
  lnz: 'LNZ',
  yxngstxr: 'Yxngstxr',
  soulfly: 'Soulfly',
  c4llm3su3: 'C4LLM3SU3',
  s1n: 'S1n',
  kyuubii: 'Kyuubii',
  kory: 'Kory',
  tauson: 'Tauson',
  bymas: 'Bymas',
  sdaim: 'Sdaim',
  norwi: 'Norwi',
};

const FEATURED_SLUGS = ['donk', 'm0nesy', 'zywoo', 's1mple', 'niko', 'xantares', 'ropz'];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function cleanNum(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim().replace(',', '.');
  if (!s || s === 'null' || s === 'undefined' || s.includes('[object')) return null;
  const m = s.match(/^-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function computeEdpi(dpi, sens) {
  const d = cleanNum(dpi);
  const s = cleanNum(sens);
  if (d === null || s === null) return null;
  return Math.round(d * s * 100) / 100;
}

function computeCm360(edpi) {
  const e = cleanNum(edpi);
  if (e === null || e <= 0) return null;
  // Exact Source/CS2 yaw = 0.022 deg/count -> 360 / (0.022 * eDPI) * 2.54 cm
  return Math.round((41563.6363636 / e) * 10) / 10;
}

function joinBrandModel(brand, model, desc) {
  const base = [stripWikiMarkup(brand), stripWikiMarkup(model)].filter(Boolean).join(' ').trim();
  if (!base) return null;
  const d = stripWikiMarkup(desc);
  return d && !base.toLowerCase().includes(d.toLowerCase()) ? `${base} (${d})` : base;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function computeAspectRatio(res) {
  if (!res) return null;
  const m = String(res).match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  if (!w || !h) return null;
  if (w === 1280 && h === 1024) return '5:4';
  const g = gcd(w, h);
  const rw = w / g;
  const rh = h / g;
  if (rw === 8 && rh === 5) return '16:10';
  if (rw === 64 && rh === 27) return '21:9';
  return `${rw}:${rh}`;
}

function inferGameVersion(observedDate, yearLabel) {
  if (observedDate && /^\d{4}-\d{2}-\d{2}$/.test(observedDate)) {
    return observedDate >= CS2_LAUNCH_DATE ? 'CS2' : 'CS:GO';
  }
  const yStr = String(yearLabel || '');
  if (/2023\s*Major/i.test(yStr)) return 'CS:GO'; // BLAST.tv Paris Major May 2023 was the final CS:GO Major
  const yNum = parseInt(yStr, 10);
  if (Number.isFinite(yNum)) {
    return yNum >= 2024 ? 'CS2' : 'CS:GO';
  }
  return 'CS2';
}

function extractBalancedTemplate(wikitext, templateName) {
  const re = new RegExp(`\\{\\{\\s*${templateName}\\b`, 'i');
  const m = re.exec(wikitext);
  if (!m) return null;
  let depth = 0;
  let i = m.index;
  for (; i < wikitext.length; i++) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
      depth++;
      i++;
    } else if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--;
      i++;
      if (depth === 0) {
        return wikitext.slice(m.index, i + 1);
      }
    }
  }
  return null;
}

function parseTemplateParams(tplText) {
  if (!tplText) return {};
  const inner = tplText.slice(tplText.indexOf('{{') + 2, tplText.lastIndexOf('}}'));
  const params = {};
  let depthCurly = 0;
  let depthSquare = 0;
  let inRef = false;
  let cur = '';
  const parts = [];

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    const next = inner[i + 1] || '';
    if (!inRef && inner.slice(i, i + 4).toLowerCase() === '<ref') {
      const closeTagIdx = inner.indexOf('>', i);
      if (closeTagIdx !== -1 && inner[closeTagIdx - 1] === '/') {
        cur += inner.slice(i, closeTagIdx + 1);
        i = closeTagIdx;
        continue;
      }
      inRef = true;
    }
    if (inRef && inner.slice(i, i + 6).toLowerCase() === '</ref>') {
      inRef = false;
      cur += inner.slice(i, i + 6);
      i += 5;
      continue;
    }
    if (ch === '{' && next === '{') {
      depthCurly++;
      cur += '{{';
      i++;
      continue;
    }
    if (ch === '}' && next === '}') {
      depthCurly = Math.max(0, depthCurly - 1);
      cur += '}}';
      i++;
      continue;
    }
    if (ch === '[' && next === '[') {
      depthSquare++;
      cur += '[[';
      i++;
      continue;
    }
    if (ch === ']' && next === ']') {
      depthSquare = Math.max(0, depthSquare - 1);
      cur += ']]';
      i++;
      continue;
    }
    if (ch === '|' && depthCurly === 0 && depthSquare === 0 && !inRef) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur) parts.push(cur);

  for (const part of parts.slice(1)) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim().toLowerCase();
    const val = part.slice(eqIdx + 1).trim();
    if (key) params[key] = val;
  }
  return params;
}

function stripWikiMarkup(str) {
  if (!str) return '';
  return String(str)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractRefInfo(rawRef, fullWikitext) {
  if (!rawRef) return { url: null, title: null, publisher: null, isPlayerSelf: false };
  let refText = String(rawRef).trim();
  if (/^player$/i.test(refText)) {
    return { url: null, title: 'Player-submitted profile on Liquipedia', publisher: 'Player / Liquipedia', isPlayerSelf: true };
  }
  // Resolve named self-closing ref (<ref name="Konect"/>) from full wikitext
  const namedSelf = refText.match(/<ref\s+name\s*=\s*["']?([^"'\/>]+)["']?\s*\/>/i);
  if (namedSelf && fullWikitext) {
    const nm = namedSelf[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fullDef = fullWikitext.match(new RegExp(`<ref\\s+name\\s*=\\s*["']?${nm}["']?[^>]*>([\\s\\S]*?)<\\/ref>`, 'i'));
    if (fullDef) refText = fullDef[1];
  }
  const urlMatch =
    refText.match(/\|\s*url\s*=\s*(https?:\/\/[^\s|}]+)/i) ||
    refText.match(/\[(https?:\/\/[^\s\]]+)/i) ||
    refText.match(/(https?:\/\/[^\s<\]|}]+)/i);
  const titleMatch =
    refText.match(/\|\s*title\s*=\s*([^|}]+)/i) ||
    refText.match(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/i);
  const pubMatch = refText.match(/\|\s*publisher\s*=\s*([^|}]+)/i);

  let url = urlMatch ? urlMatch[1].trim().replace(/[),.;]+$/, '') : null;
  if (url && !/^https?:\/\//i.test(url)) url = null;
  const title = titleMatch ? stripWikiMarkup(titleMatch[1]) : null;
  const publisher = pubMatch ? stripWikiMarkup(pubMatch[1]) : null;
  return { url, title, publisher, isPlayerSelf: false };
}

function parseTeamHistory(wikitext) {
  const history = [];
  const re = /\{\{TH\|([^|{}]+)\|([^|{}]+)/gi;
  let m;
  while ((m = re.exec(wikitext)) !== null) {
    const span = stripWikiMarkup(m[1]);
    const team = stripWikiMarkup(m[2]);
    if (!team) continue;
    const dates = span.match(/\d{4}-\d{2}-\d{2}/g) || [];
    const years = span.match(/\b(20\d{2}|19\d{2})\b/g) || [];
    const start = dates[0] || (years[0] ? `${years[0]}-01-01` : null);
    const isPresent = /present/i.test(span);
    const end = isPresent ? '9999-12-31' : dates[1] || (years[1] ? `${years[1]}-12-31` : null);
    if (start) {
      history.push({ start, end: end || '9999-12-31', team });
    }
  }
  return history;
}

function findTeamAtDate(history, observedDate, fallbackTeam) {
  if (observedDate && /^\d{4}-\d{2}-\d{2}$/.test(observedDate) && history.length) {
    for (let i = history.length - 1; i >= 0; i--) {
      const h = history[i];
      if (observedDate >= h.start && observedDate <= h.end) {
        return h.team;
      }
    }
  }
  return fallbackTeam || null;
}

function parseCrosshairFromLiquipediaParams(chParams) {
  // 1. Prefer official share_code if present and valid!
  const rawCode = stripWikiMarkup(chParams.share_code || chParams.sharecode || chParams.code || '');
  const codeMatch = rawCode.match(/(?:CSGO(?:-[A-Za-z0-9]{5}){5}|CS[A-Za-z0-9]{20,60})/);
  if (codeMatch) {
    try {
      const shareCode = codeMatch[0];
      const settings = decodeAnyShareCode(shareCode);
      return {
        shareCode,
        cs2Code: encodeOct2026ShareCode(settings) || shareCode,
        settings,
      };
    } catch {
      // fall through to manual params if present
    }
  }

  // 2. Fallback: parse explicit Liquipedia Crosshair table parameters when no share_code exists
  const styleVal = chParams.style !== undefined ? Number(stripWikiMarkup(chParams.style)) : NaN;
  const sizeVal = chParams.size !== undefined ? Number(stripWikiMarkup(chParams.size)) : NaN;
  const thickVal = chParams.thickness !== undefined ? Number(stripWikiMarkup(chParams.thickness)) : NaN;
  const gapVal = chParams.gap !== undefined ? Number(stripWikiMarkup(chParams.gap)) : NaN;
  if (!Number.isFinite(sizeVal) || !Number.isFinite(thickVal) || !Number.isFinite(gapVal)) {
    return null;
  }
  const colorRaw = stripWikiMarkup(chParams.color || '1').toLowerCase();
  let r = 0, g = 255, b = 0;
  if (colorRaw === '0' || colorRaw === 'red') { r = 255; g = 50; b = 50; }
  else if (colorRaw === '1' || colorRaw === 'green') { r = 0; g = 255; b = 0; }
  else if (colorRaw === '2' || colorRaw === 'yellow') { r = 255; g = 255; b = 0; }
  else if (colorRaw === '3' || colorRaw === 'blue') { r = 50; g = 100; b = 255; }
  else if (colorRaw === '4' || colorRaw === 'cyan' || colorRaw === 'light blue') { r = 0; g = 255; b = 255; }
  else if (colorRaw === '5' || colorRaw === 'custom') {
    r = Number(chParams.red ?? chParams.r ?? 255);
    g = Number(chParams.green ?? chParams.g ?? 255);
    b = Number(chParams.blue ?? chParams.b ?? 255);
  }
  const dot = /^(1|yes|true|on)$/i.test(stripWikiMarkup(chParams.dot || '0'));
  const outlineOn = /^(1|yes|true|on)$/i.test(stripWikiMarkup(chParams.outline || '0'));
  const outlineThick = outlineOn ? Number(stripWikiMarkup(chParams.outline_thickness || '1')) || 1 : 0;
  const alpha = Number(stripWikiMarkup(chParams.alpha || '255')) || 255;
  const tStyle = /^(1|yes|true|on)$/i.test(stripWikiMarkup(chParams.t || chParams.t_style || '0'));
  const followRecoil = /^(1|yes|true|on)$/i.test(stripWikiMarkup(chParams.follow_recoil || '0'));

  const settings = {
    style: Number.isFinite(styleVal) ? styleVal : 4,
    length: Math.max(0, Math.min(10, sizeVal)),
    thickness: Math.max(0, Math.min(6, thickVal)),
    gap: Math.max(-5, Math.min(5, gapVal)),
    outlineMode: outlineOn ? 1 : 0,
    outlineThickness: outlineThick,
    centerDotEnabled: dot,
    tStyleEnabled: tStyle,
    followRecoil,
    red: Number.isFinite(r) ? r : 0,
    green: Number.isFinite(g) ? g : 255,
    blue: Number.isFinite(b) ? b : 0,
    alpha: Math.max(0, Math.min(255, alpha)),
    sniperWidth: Number(stripWikiMarkup(chParams.sniper_width || '1')) || 1,
    screenHeight: 1080,
    splitDistance: 7,
    innerSplitAlpha: 1,
    outerSplitAlpha: 0.5,
    splitSizeRatio: 0.3,
    dynamicSpreadLimit: 227,
  };
  let shareCode = '';
  try {
    shareCode = encodeCrosshairCode(settings);
  } catch {
    shareCode = '';
  }
  let cs2Code = '';
  try {
    cs2Code = encodeOct2026ShareCode(settings);
  } catch {
    cs2Code = shareCode;
  }
  if (!shareCode && !cs2Code) return null;
  return { shareCode: shareCode || cs2Code, cs2Code: cs2Code || shareCode, settings };
}

function normalizeDate(raw) {
  const s = stripWikiMarkup(raw || '');
  const m = s.match(/\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : null;
}

function extractTournamentFromTitle(title) {
  if (!title) return null;
  const atMatch = title.match(/\bat\s+(.+)$/i);
  if (atMatch) return atMatch[1].trim();
  if (/Major|IEM|BLAST|ESL|PGL|EWC|Esports World Cup|Katowice|Cologne|FACEIT|DreamHack/i.test(title)) {
    return title.trim();
  }
  return null;
}

function normalizePlayerStatus(raw) {
  const s = stripWikiMarkup(raw || '').toLowerCase();
  if (s.includes('active')) return 'active';
  if (s.includes('retired')) return 'retired';
  if (s.includes('inactive')) return 'inactive';
  if (s.includes('banned')) return 'inactive';
  return 'unknown';
}

async function fetchLiquipediaBatch(titles) {
  const url =
    'https://liquipedia.net/counterstrike/api.php?action=query&prop=revisions&rvprop=content|ids|timestamp&rvslots=main&redirects=1&format=json&titles=' +
    encodeURIComponent(titles.join('|'));
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Liquipedia HTTP ${res.status}`);
  return res.json();
}

function parseLiquipediaPage(pageObj) {
  if (!pageObj || pageObj.missing !== undefined) return null;
  const rev = pageObj.revisions?.[0];
  const wt = rev?.slots?.main?.['*'] || '';
  if (!wt || /#REDIRECT/i.test(wt) || /\{\{Disambiguation/i.test(wt)) return null;

  const revid = rev?.revid || null;
  const revTimestamp = rev?.timestamp ? String(rev.timestamp).slice(0, 10) : null;
  const pageTitle = pageObj.title;
  const liquipediaUrl = `https://liquipedia.net/counterstrike/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}${revid ? `?oldid=${revid}` : ''}`;

  const infobox = parseTemplateParams(extractBalancedTemplate(wt, 'Infobox player'));
  const chParams = parseTemplateParams(extractBalancedTemplate(wt, 'Crosshair table'));
  const msParams = parseTemplateParams(extractBalancedTemplate(wt, 'Mouse settings table'));
  const hwParams = parseTemplateParams(extractBalancedTemplate(wt, 'Hardware table'));

  const displayName = stripWikiMarkup(infobox.id || pageTitle.replace(/\s*\([^)]+\)$/, '')) || pageTitle;
  const realName = stripWikiMarkup(infobox.romanized_name || infobox.name || '') || null;
  const status = normalizePlayerStatus(infobox.status);
  const currentTeam = stripWikiMarkup(infobox.team || '') || null;
  const country = stripWikiMarkup(infobox.country || '') || null;
  const rolesRaw = stripWikiMarkup(infobox.roles || '');
  const role = rolesRaw ? rolesRaw.split(',')[0].trim() : null;
  const teamHistory = parseTeamHistory(wt);

  // Crosshair snapshot
  let crosshairSnap = null;
  if (Object.keys(chParams).length > 0) {
    const decoded = parseCrosshairFromLiquipediaParams(chParams);
    const observedDate = normalizeDate(chParams.date);
    if (decoded && observedDate) {
      const refInfo = extractRefInfo(chParams.ref, wt);
      const tournament = extractTournamentFromTitle(refInfo.title);
      const teamAtDate = findTeamAtDate(teamHistory, observedDate, currentTeam);
      crosshairSnap = {
        observedDate,
        gameVersion: inferGameVersion(observedDate, observedDate.slice(0, 4)),
        team: teamAtDate,
        tournament,
        matchOrRefTitle: refInfo.title,
        sourceName: refInfo.publisher
          ? `${refInfo.publisher} via Liquipedia (CC-BY-SA)`
          : 'Liquipedia (CC-BY-SA)',
        sourceUrl: refInfo.url || liquipediaUrl,
        primarySourceUrl: refInfo.url || null,
        liquipediaUrl,
        revid,
        shareCode: decoded.shareCode,
        cs2Code: decoded.cs2Code,
        settings: decoded.settings,
      };
    }
  }

  // Mouse settings snapshot (kept strictly dated; never merged across mismatched dates!)
  let mouseSnap = null;
  if (Object.keys(msParams).length > 0) {
    const observedDate = normalizeDate(msParams.date);
    const dpi = cleanNum(msParams.dpi);
    const sens = cleanNum(msParams.sensitivity);
    const zoomSensitivity = cleanNum(msParams.zoom);
    const pollingRate = cleanNum(msParams.polling);
    const edpi = computeEdpi(dpi, sens);
    const cm360 = computeCm360(edpi);
    const rawInput = stripWikiMarkup(msParams.rawinput || '') || null;
    const windowsSens = cleanNum(msParams.windows);
    const mouseAccel = stripWikiMarkup(msParams.acceleration || msParams.accel || '') || null;
    if (observedDate && (dpi !== null || sens !== null || pollingRate !== null)) {
      const refInfo = extractRefInfo(msParams.ref, wt);
      mouseSnap = {
        type: 'mouse',
        observedDate,
        gameVersion: inferGameVersion(observedDate, observedDate.slice(0, 4)),
        dpi,
        sens,
        edpi,
        edpiComputed: dpi !== null && sens !== null,
        cm360,
        cm360Computed: cm360 !== null,
        zoomSensitivity,
        pollingRate,
        rawInput,
        windowsSens,
        mouseAccel,
        mouseModel: joinBrandModel(msParams.brand, msParams.model, msParams.desc),
        sourceName: refInfo.publisher
          ? `${refInfo.publisher} via Liquipedia (CC-BY-SA)`
          : refInfo.isPlayerSelf
            ? 'Player profile on Liquipedia (CC-BY-SA)'
            : 'Liquipedia (CC-BY-SA)',
        sourceUrl: refInfo.url || liquipediaUrl,
        primarySourceUrl: refInfo.url || null,
        liquipediaUrl,
        refTitle: refInfo.title,
      };
    }
  }

  // Display + Full Peripherals / Gear snapshot (kept strictly dated!)
  let displaySnap = null;
  let gearSnap = null;
  if (Object.keys(hwParams).length > 0) {
    const observedDate = normalizeDate(hwParams.date);
    const w = cleanNum(hwParams.w);
    const h = cleanNum(hwParams.h);
    const resolution = w && h ? `${Math.round(w)}x${Math.round(h)}` : null;
    const aspectRatio = computeAspectRatio(resolution);
    const scaling = stripWikiMarkup(hwParams.scaling || '') || null;
    const refreshRate = cleanNum(hwParams['refresh-rate'] || hwParams.refreshrate);
    const monitor = joinBrandModel(hwParams['monitor-brand'], hwParams['monitor-model'], hwParams['monitor-desc']);
    const mouse = joinBrandModel(hwParams['mouse-brand'], hwParams['mouse-model'], hwParams['mouse-desc']);
    const mousepad = joinBrandModel(hwParams['pad-brand'], hwParams['pad-model'], hwParams['pad-desc']);
    const keyboard = joinBrandModel(hwParams['keyboard-brand'], hwParams['keyboard-model'], hwParams['keyboard-desc']);
    const headset = joinBrandModel(hwParams['headset-brand'], hwParams['headset-model'], hwParams['headset-desc']);
    const earphones = joinBrandModel(hwParams['earphones-brand'], hwParams['earphones-model'], hwParams['earphones-desc']);
    const refInfo = extractRefInfo(hwParams.ref, wt);
    const hwSourceName = refInfo.publisher
      ? `${refInfo.publisher} via Liquipedia (CC-BY-SA)`
      : refInfo.isPlayerSelf
        ? 'Player profile on Liquipedia (CC-BY-SA)'
        : 'Liquipedia (CC-BY-SA)';

    if (observedDate && (resolution || refreshRate)) {
      displaySnap = {
        type: 'display',
        observedDate,
        gameVersion: inferGameVersion(observedDate, observedDate.slice(0, 4)),
        resolution,
        aspectRatio,
        scaling,
        refreshRate,
        monitor,
        sourceName: hwSourceName,
        sourceUrl: refInfo.url || liquipediaUrl,
        primarySourceUrl: refInfo.url || null,
        liquipediaUrl,
        refTitle: refInfo.title,
      };
    }

    if (observedDate && (mouse || mousepad || keyboard || headset || earphones || monitor)) {
      gearSnap = {
        type: 'gear',
        observedDate,
        gameVersion: inferGameVersion(observedDate, observedDate.slice(0, 4)),
        mouse,
        mousepad,
        monitor,
        keyboard,
        headset,
        earphones,
        sourceName: hwSourceName,
        sourceUrl: refInfo.url || liquipediaUrl,
        primarySourceUrl: refInfo.url || null,
        liquipediaUrl,
        refTitle: refInfo.title,
      };
    }
  }

  return {
    pageTitle,
    liquipediaUrl,
    revid,
    revTimestamp,
    displayName,
    realName,
    status,
    currentTeam,
    country,
    role,
    teamHistory: teamHistory.slice(-8),
    crosshairSnap,
    mouseSnap,
    displaySnap,
    gearSnap,
  };
}

async function main() {
  const rawRecords = JSON.parse(fs.readFileSync(PRO_JSON_PATH, 'utf8'));
  // Important: when reading proCrosshairs.json on re-runs, drop previously synthesized verified records
  // (id ending with YYYY-MM-DD and verificationStatus === 'verified') before re-syncing fresh Liquipedia data!
  const legacyOnlyRaw = rawRecords.filter(
    (r) => !(r.verificationStatus === 'verified' && /-\d{4}-\d{2}-\d{2}$/.test(String(r.id || ''))),
  );
  console.log(`Loaded ${rawRecords.length} rows (${legacyOnlyRaw.length} legacy archive rows) from proCrosshairs.json`);

  // Step 1: Clean & canonicalize legacy records (preserving original share codes & settings, stripping corrupted values)
  const cleanedLegacy = [];
  const aliasesBySlug = new Map();
  const seenIds = new Set();

  for (const r of legacyOnlyRaw) {
    const rawSlug = String(r.slug || r.player || '').trim().toLowerCase();
    const canonicalSlug = SLUG_CANONICAL_MAP[rawSlug] || rawSlug;
    if (!aliasesBySlug.has(canonicalSlug)) aliasesBySlug.set(canonicalSlug, new Set());
    if (rawSlug !== canonicalSlug) aliasesBySlug.get(canonicalSlug).add(rawSlug);
    if (r.player && r.player.toLowerCase() !== canonicalSlug) {
      aliasesBySlug.get(canonicalSlug).add(r.player.toLowerCase());
    }

    const dpiNum = cleanNum(r.dpi);
    const sensNum = cleanNum(r.sens);
    const computedEdpi = computeEdpi(dpiNum, sensNum);
    const resClean = r.resolution && /^\d{3,4}x\d{3,4}$/i.test(String(r.resolution).trim()) ? String(r.resolution).trim() : null;
    const aspectRatio = computeAspectRatio(resClean);
    const gameVersion = inferGameVersion(r.observedDate || null, r.year);

    // Normalize minor name variations on merged/cleaned slugs
    let playerDisplay = String(r.player || '').trim();
    if (canonicalSlug === 'nbk') playerDisplay = 'NBK-';
    else if (canonicalSlug === 'krimz') playerDisplay = 'KRIMZ';
    else if (canonicalSlug === 'device') playerDisplay = 'dev1ce';

    let realName = r.realName ? String(r.realName).replace(/\s*\(Schopenhauer\)/, ' Schopenhauer').trim() : null;
    if (realName && realName.toLowerCase() === playerDisplay.toLowerCase()) realName = null;

    // Preserve exact legacy verification honesty: legacy rows without sourceUrl are unverified_archive
    const recId = seenIds.has(r.id) ? `${r.id}-dup` : r.id;
    seenIds.add(recId);

    cleanedLegacy.push({
      id: recId,
      slug: canonicalSlug,
      player: playerDisplay,
      realName: realName || playerDisplay,
      team: r.team && r.team !== 'Pro Circuit' ? r.team : null,
      teamColor: r.teamColor || '#f59e0b',
      role: r.role && r.role !== 'CS2 Pro' ? r.role : null,
      year: String(r.year || '').trim(),
      observedDate: r.observedDate || null,
      eraOrder: Number(r.eraOrder || parseInt(String(r.year || '0'), 10) || 2020),
      gameVersion,
      tournament: r.tournament || null,
      tag: r.tag || null,
      hltvRank: r.hltvRank ?? null,
      featuredRank: r.featuredRank ?? 9999,
      shareCode: r.shareCode || null,
      cs2Code: r.cs2Code || null,
      resolution: resClean,
      aspectRatio,
      scaling: r.scaling || null,
      dpi: dpiNum,
      sens: sensNum,
      edpi: computedEdpi,
      edpiComputed: computedEdpi !== null,
      zoomSensitivity: cleanNum(r.zoomSensitivity),
      pollingRate: cleanNum(r.pollingRate),
      avatar: r.avatar || null,
      settings: r.settings,
      commands: r.commands || generateCrosshairConVars(r.settings),
      verificationStatus: r.verificationStatus === 'verified' && r.sourceUrl ? 'verified' : 'unverified_archive',
      sourceName: r.sourceName || null,
      sourceUrl: r.sourceUrl || null,
      liquipediaUrl: r.liquipediaUrl || null,
    });
  }

  // Group cleaned legacy by canonical slug
  const bySlug = new Map();
  for (const r of cleanedLegacy) {
    if (!bySlug.has(r.slug)) bySlug.set(r.slug, []);
    bySlug.get(r.slug).push(r);
  }
  console.log(`Canonical unique players after dedupe/cleanup: ${bySlug.size}`);

  // Step 2: Select priority candidate slugs to verify against Liquipedia Counter-Strike CC-BY-SA API
  // Priority: 7 featured + all multi-era + all named-team + top 220 ranked players by featuredRank
  const rankedSlugs = [...bySlug.entries()]
    .map(([slug, rows]) => {
      const minRank = Math.min(...rows.map((x) => Number(x.featuredRank || 9999)));
      const hasNamedTeam = rows.some((x) => Boolean(x.team));
      const isFeatured = FEATURED_SLUGS.includes(slug);
      return { slug, rows, minRank, hasNamedTeam, isFeatured, count: rows.length };
    })
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      if (b.count !== a.count) return b.count - a.count;
      if (a.hasNamedTeam !== b.hasNamedTeam) return a.hasNamedTeam ? -1 : 1;
      if (a.minRank !== b.minRank) return a.minRank - b.minRank;
      return a.slug.localeCompare(b.slug);
    });

  const candidatePool = rankedSlugs;
  console.log(`Querying Liquipedia CC-BY-SA API exhaustively for all ${candidatePool.length} unique archive players...`);

  // Map requested Liquipedia title -> slug
  const titleToSlug = new Map();
  const allTitles = [];
  for (const item of candidatePool) {
    const samplePlayer = item.rows[0].player;
    const lpTitle =
      LIQUIPEDIA_TITLE_OVERRIDES[item.slug] ||
      samplePlayer.charAt(0).toUpperCase() + samplePlayer.slice(1);
    if (lpTitle === '__SKIP__') continue;
    if (!titleToSlug.has(lpTitle.toLowerCase())) {
      titleToSlug.set(lpTitle.toLowerCase(), item.slug);
      allTitles.push(lpTitle);
    }
  }

  // Also query notable active 2025-2026 Tier-1 pros not yet in legacy archive
  for (const [extraSlug, extraTitle] of Object.entries(EXTRA_LIQUIPEDIA_PROS)) {
    if (!bySlug.has(extraSlug) && !titleToSlug.has(extraTitle.toLowerCase())) {
      titleToSlug.set(extraTitle.toLowerCase(), extraSlug);
      allTitles.push(extraTitle);
    }
  }

  const liquipediaBySlug = new Map();
  const BATCH_SIZE = 35;
  for (let i = 0; i < allTitles.length; i += BATCH_SIZE) {
    const batch = allTitles.slice(i, i + BATCH_SIZE);
    try {
      const data = await fetchLiquipediaBatch(batch);
      const redirectsMap = new Map();
      for (const norm of data.query?.normalized || []) {
        redirectsMap.set(norm.to.toLowerCase(), norm.from.toLowerCase());
      }
      for (const red of data.query?.redirects || []) {
        const orig = redirectsMap.get(red.from.toLowerCase()) || red.from.toLowerCase();
        redirectsMap.set(red.to.toLowerCase(), orig);
      }

      for (const pageObj of Object.values(data.query?.pages || {})) {
        const parsed = parseLiquipediaPage(pageObj);
        if (!parsed) continue;
        const pageLower = pageObj.title.toLowerCase();
        const origLower = redirectsMap.get(pageLower) || pageLower;
        const matchedSlug = titleToSlug.get(origLower) || titleToSlug.get(pageLower);
        if (matchedSlug) {
          liquipediaBySlug.set(matchedSlug, parsed);
        }
      }
      console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(allTitles.length / BATCH_SIZE)} done (${liquipediaBySlug.size} Liquipedia profiles parsed)`);
    } catch (err) {
      console.warn(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} error:`, err.message);
    }
    if (i + BATCH_SIZE < allTitles.length) await sleep(900);
  }

  // Step 3: Integrate verified Liquipedia records cleanly WITHOUT cross-date merging!
  const finalRecords = [];
  const playersMeta = {};
  let verifiedCrosshairCount = 0;
  let verifiedPlayerProfilesCount = 0;

  function isSameHuman(lpReal, legacyReal, playerHandle) {
    if (!lpReal || !legacyReal) return true;
    const norm = (s) =>
      String(s)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, ' ')
        .trim();
    const a = norm(lpReal);
    const b = norm(legacyReal);
    if (!a || !b || b === norm(playerHandle)) return true;
    const aToks = a.split(/\s+/).filter((t) => t.length >= 2);
    const bToks = b.split(/\s+/).filter((t) => t.length >= 2);
    // Match if any 3-char prefix of any token matches (handles Valeriy/Valerii, Arseniy/Arsenyi, etc.)
    for (const at of aToks) {
      for (const bt of bToks) {
        if (at === bt || (at.length >= 4 && bt.length >= 4 && at.slice(0, 4) === bt.slice(0, 4))) {
          return true;
        }
      }
    }
    return false;
  }

  for (const [slug, legacyRows] of bySlug.entries()) {
    const rawLp = liquipediaBySlug.get(slug) || null;
    const baseRow = legacyRows[0];
    const lp =
      rawLp && isSameHuman(rawLp.realName, baseRow.realName, baseRow.player) ? rawLp : null;
    const playerRows = [];

    const canonicalName = lp?.displayName || baseRow.player;
    const canonicalRealName = lp?.realName || (baseRow.realName !== baseRow.player ? baseRow.realName : null);
    const playerStatus = lp?.status && lp.status !== 'unknown' ? lp.status : 'archive';
    const currentTeam = lp?.currentTeam || legacyRows.find((x) => x.team)?.team || null;

    // Build separate dated equipment snapshots (never cross-merged!)
    const equipmentSnapshots = [];
    if (lp?.mouseSnap) equipmentSnapshots.push(lp.mouseSnap);
    if (lp?.displaySnap) equipmentSnapshots.push(lp.displaySnap);
    if (lp?.gearSnap) equipmentSnapshots.push(lp.gearSnap);

    // If Liquipedia has a verified dated crosshair table, create a dedicated VERIFIED record!
    let hasVerifiedCrosshair = false;
    if (lp?.crosshairSnap) {
      hasVerifiedCrosshair = true;
      verifiedCrosshairCount++;
      const cs = lp.crosshairSnap;
      const yearNum = Number(cs.observedDate.slice(0, 4));

      // Attach mouse/display directly ONLY if observed on the EXACT SAME DATE (same snapshot — no cross-era merging!)
      const sameDateMouse = lp.mouseSnap && lp.mouseSnap.observedDate === cs.observedDate ? lp.mouseSnap : null;
      const sameDateDisplay = lp.displaySnap && lp.displaySnap.observedDate === cs.observedDate ? lp.displaySnap : null;

      const verifiedId = `${slug}-${cs.observedDate}`;
      const verifiedRec = {
        id: verifiedId,
        slug,
        player: canonicalName,
        realName: canonicalRealName || canonicalName,
        team: cs.team || currentTeam || null,
        teamColor: baseRow.teamColor || '#f59e0b',
        role: lp.role || baseRow.role || null,
        year: cs.observedDate.slice(0, 4),
        observedDate: cs.observedDate,
        eraOrder: yearNum * 10000 + Number(cs.observedDate.slice(5, 7)) * 100 + Number(cs.observedDate.slice(8, 10)),
        gameVersion: cs.gameVersion,
        tournament: cs.tournament || null,
        tag: cs.tournament || `${cs.gameVersion} Verified (${cs.observedDate})`,
        hltvRank: null,
        featuredRank: Math.min(...legacyRows.map((x) => Number(x.featuredRank || 9999))),
        shareCode: cs.shareCode,
        cs2Code: cs.cs2Code,
        resolution: sameDateDisplay?.resolution || null,
        aspectRatio: sameDateDisplay?.aspectRatio || null,
        scaling: sameDateDisplay?.scaling || null,
        dpi: sameDateMouse?.dpi ?? null,
        sens: sameDateMouse?.sens ?? null,
        edpi: sameDateMouse?.edpi ?? null,
        edpiComputed: Boolean(sameDateMouse?.edpiComputed),
        zoomSensitivity: sameDateMouse?.zoomSensitivity ?? null,
        pollingRate: sameDateMouse?.pollingRate ?? null,
        avatar: baseRow.avatar || null,
        settings: cs.settings,
        commands: generateCrosshairConVars(cs.settings),
        verificationStatus: 'verified',
        sourceName: cs.sourceName,
        sourceUrl: cs.sourceUrl,
        primarySourceUrl: cs.primarySourceUrl,
        liquipediaUrl: cs.liquipediaUrl,
        refTitle: cs.matchOrRefTitle || null,
      };
      playerRows.push(verifiedRec);
    }

    // Preserve historical/archived records (deduping identical shareCode ONLY if it duplicates the exact verified code & same year)
    for (const lr of legacyRows) {
      const duplicateOfVerified =
        hasVerifiedCrosshair &&
        playerRows[0].shareCode &&
        lr.shareCode === playerRows[0].shareCode &&
        String(lr.year).startsWith(playerRows[0].year);
      if (duplicateOfVerified) continue;

      const normEraOrder =
        lr.eraOrder < 10000 ? lr.eraOrder * 10000 + (String(lr.year).includes('Major') ? 600 : 100) : lr.eraOrder;
      playerRows.push({
        ...lr,
        player: canonicalName,
        realName: canonicalRealName || lr.realName || canonicalName,
        eraOrder: normEraOrder,
      });
    }

    // Sort player's records: verified newest first, then archived newest first
    playerRows.sort((a, b) => {
      if (a.verificationStatus !== b.verificationStatus) {
        return a.verificationStatus === 'verified' ? -1 : 1;
      }
      return Number(b.eraOrder || 0) - Number(a.eraOrder || 0);
    });

    const eraCount = playerRows.length;
    for (const r of playerRows) {
      r.eraCount = eraCount;
      finalRecords.push(r);
    }

    const hasProfilePage = hasVerifiedCrosshair;
    if (hasProfilePage) verifiedPlayerProfilesCount++;

    const aliases = [...(aliasesBySlug.get(slug) || [])].filter((a) => a !== slug);
    playersMeta[slug] = {
      playerId: slug,
      slug,
      player: canonicalName,
      realName: canonicalRealName,
      aliases,
      status: playerStatus,
      currentTeam,
      country: lp?.country || null,
      role: lp?.role || baseRow.role || null,
      liquipediaUrl: lp?.liquipediaUrl || null,
      liquipediaRevId: lp?.revid || null,
      lastVerifiedDate: lp?.crosshairSnap?.observedDate || lp?.revTimestamp || null,
      hasVerifiedCrosshair,
      hasProfilePage,
      featured: FEATURED_SLUGS.includes(slug),
      featuredRank: Math.min(...playerRows.map((x) => Number(x.featuredRank || 9999))),
      eraCount,
      gameVersions: [...new Set(playerRows.map((x) => x.gameVersion))],
      equipmentSnapshots,
      teamHistory: lp?.teamHistory || [],
    };
  }

  // Add newly verified notable pros (not in legacy archive) ONLY when Liquipedia returned a verified Crosshair table
  let newlyAddedVerifiedCount = 0;
  for (const [extraSlug] of Object.entries(EXTRA_LIQUIPEDIA_PROS)) {
    if (playersMeta[extraSlug]) continue;
    const lp = liquipediaBySlug.get(extraSlug);
    if (!lp?.crosshairSnap) continue;
    newlyAddedVerifiedCount++;
    verifiedCrosshairCount++;
    verifiedPlayerProfilesCount++;

    const cs = lp.crosshairSnap;
    const yearNum = Number(cs.observedDate.slice(0, 4));
    const sameDateMouse = lp.mouseSnap && lp.mouseSnap.observedDate === cs.observedDate ? lp.mouseSnap : null;
    const sameDateDisplay = lp.displaySnap && lp.displaySnap.observedDate === cs.observedDate ? lp.displaySnap : null;
    const equipmentSnapshots = [];
    if (lp.mouseSnap) equipmentSnapshots.push(lp.mouseSnap);
    if (lp.displaySnap) equipmentSnapshots.push(lp.displaySnap);
    if (lp.gearSnap) equipmentSnapshots.push(lp.gearSnap);

    const verifiedRec = {
      id: `${extraSlug}-${cs.observedDate}`,
      slug: extraSlug,
      player: lp.displayName,
      realName: lp.realName || lp.displayName,
      team: cs.team || lp.currentTeam || null,
      teamColor: '#f59e0b',
      role: lp.role || null,
      year: cs.observedDate.slice(0, 4),
      observedDate: cs.observedDate,
      eraOrder: yearNum * 10000 + Number(cs.observedDate.slice(5, 7)) * 100 + Number(cs.observedDate.slice(8, 10)),
      gameVersion: cs.gameVersion,
      tournament: cs.tournament || null,
      tag: cs.tournament || `${cs.gameVersion} Verified (${cs.observedDate})`,
      hltvRank: null,
      featuredRank: 45,
      shareCode: cs.shareCode,
      cs2Code: cs.cs2Code,
      resolution: sameDateDisplay?.resolution || null,
      aspectRatio: sameDateDisplay?.aspectRatio || null,
      scaling: sameDateDisplay?.scaling || null,
      dpi: sameDateMouse?.dpi ?? null,
      sens: sameDateMouse?.sens ?? null,
      edpi: sameDateMouse?.edpi ?? null,
      edpiComputed: Boolean(sameDateMouse?.edpiComputed),
      zoomSensitivity: sameDateMouse?.zoomSensitivity ?? null,
      pollingRate: sameDateMouse?.pollingRate ?? null,
      avatar: null,
      settings: cs.settings,
      commands: generateCrosshairConVars(cs.settings),
      verificationStatus: 'verified',
      sourceName: cs.sourceName,
      sourceUrl: cs.sourceUrl,
      primarySourceUrl: cs.primarySourceUrl,
      liquipediaUrl: cs.liquipediaUrl,
      refTitle: cs.matchOrRefTitle || null,
      eraCount: 1,
    };
    finalRecords.push(verifiedRec);

    playersMeta[extraSlug] = {
      playerId: extraSlug,
      slug: extraSlug,
      player: lp.displayName,
      realName: lp.realName || null,
      aliases: [],
      status: lp.status && lp.status !== 'unknown' ? lp.status : 'active',
      currentTeam: lp.currentTeam || null,
      country: lp.country || null,
      role: lp.role || null,
      liquipediaUrl: lp.liquipediaUrl || null,
      liquipediaRevId: lp.revid || null,
      lastVerifiedDate: cs.observedDate || lp.revTimestamp || null,
      hasVerifiedCrosshair: true,
      hasProfilePage: true,
      featured: false,
      featuredRank: 45,
      eraCount: 1,
      gameVersions: [cs.gameVersion],
      equipmentSnapshots,
      teamHistory: lp.teamHistory || [],
    };
  }
  console.log(`Added ${newlyAddedVerifiedCount} newly verified active CS2 pros from Liquipedia`);

  // Sort finalRecords cleanly: featured rank, verified first, newest era first
  finalRecords.sort((a, b) => {
    const fa = FEATURED_SLUGS.indexOf(a.slug);
    const fb = FEATURED_SLUGS.indexOf(b.slug);
    if (fa !== -1 || fb !== -1) {
      if (fa === -1) return 1;
      if (fb === -1) return -1;
      if (fa !== fb) return fa - fb;
    }
    if (a.verificationStatus !== b.verificationStatus) {
      return a.verificationStatus === 'verified' ? -1 : 1;
    }
    if (a.featuredRank !== b.featuredRank) return a.featuredRank - b.featuredRank;
    return Number(b.eraOrder || 0) - Number(a.eraOrder || 0);
  });

  // Verify all 7 featured players have verified profiles!
  const missingFeatured = FEATURED_SLUGS.filter((s) => !playersMeta[s]?.hasProfilePage);
  if (missingFeatured.length) {
    console.warn('WARNING: Featured players without Liquipedia crosshair:', missingFeatured);
  }

  const auditReport = {
    generatedAt: new Date().toISOString(),
    totalRecords: finalRecords.length,
    totalUniquePlayers: Object.keys(playersMeta).length,
    verifiedProfilePages: verifiedPlayerProfilesCount,
    awaitingVerificationPlayers: Object.keys(playersMeta).length - verifiedPlayerProfilesCount,
    verifiedCrosshairRecords: verifiedCrosshairCount,
    unverifiedArchiveRecords: finalRecords.length - verifiedCrosshairCount,
    playersWithMouseSnapshots: Object.values(playersMeta).filter((p) => p.equipmentSnapshots.some((e) => e.type === 'mouse')).length,
    playersWithDisplaySnapshots: Object.values(playersMeta).filter((p) => p.equipmentSnapshots.some((e) => e.type === 'display')).length,
    playersWithGearSnapshots: Object.values(playersMeta).filter((p) => p.equipmentSnapshots.some((e) => e.type === 'gear')).length,
    newlyAddedVerifiedPros: newlyAddedVerifiedCount,
    featuredVerified: FEATURED_SLUGS.map((s) => ({
      slug: s,
      player: playersMeta[s]?.player,
      hasProfilePage: playersMeta[s]?.hasProfilePage,
      observedDate: playersMeta[s]?.lastVerifiedDate,
      eraCount: playersMeta[s]?.eraCount,
      equipmentCount: playersMeta[s]?.equipmentSnapshots?.length || 0,
    })),
  };

  fs.writeFileSync(PRO_JSON_PATH, JSON.stringify(finalRecords, null, 2) + '\n', 'utf8');
  fs.writeFileSync(PLAYERS_META_PATH, JSON.stringify(playersMeta, null, 2) + '\n', 'utf8');
  fs.writeFileSync(REPORT_PATH, JSON.stringify(auditReport, null, 2) + '\n', 'utf8');

  console.log('\n=== PRO ARCHIVE AUDIT SUMMARY ===');
  console.log(JSON.stringify(auditReport, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
