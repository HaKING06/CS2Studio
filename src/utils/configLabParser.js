import { CS2_COMMANDS } from './cs2CommandsData.js';

export const MAX_CFG_BYTES = 512 * 1024; // 512 KB
export const MAX_CFG_LINES = 10000;

export const ALLOWED_CFG_EXTENSIONS = ['.cfg', '.txt'];

/**
 * Realistic sample CS2 autoexec containing intentional conflicts, quoted semicolons,
 * duplicate binds/aliases, exec reference, verified deprecated CS:GO ConVars,
 * comments, and an unrecognized custom ConVar ("unreviewed").
 */
export const SAMPLE_CONFIG_TEXT = [
  '// CS2 Studio Config Lab — Realistic Sample autoexec.cfg',
  'fps_max "400"',
  'sensitivity "1.80"',
  'zoom_sensitivity_ratio "1.0"',
  'cl_crosshairsize "2.0"',
  'bind "v" "switchhands"',
  'bind "kp_7" "buy ak47; buy m4a1; buy m4a1_silencer;" // quoted semicolons stay intact',
  'alias "+radarzoom" "cl_radar_scale 0.7"',
  'alias "-radarzoom" "cl_radar_scale 0.35"',
  '',
  '// Legacy CS:GO lines left over from an old config:',
  'cl_righthand "0"',
  'net_graph "1"',
  '',
  '// Later overrides & duplicates further down the file:',
  'fps_max "400"',
  'sensitivity "2.15"',
  'bind "v" "+voicerecord"',
  'alias "+radarzoom" "cl_radar_scale 0.85"',
  'exec "practice_nades.cfg"',
  'my_custom_hud_note "1" // custom or unrecognized command',
  'host_writeconfig',
].join('\n');

/**
 * Verified removed/obsolete CS:GO commands in CS2 Source 2.
 * ONLY commands with verified Valve CS2 changes are classified here.
 */
export const VERIFIED_DEPRECATED_COMMANDS = {
  cl_righthand: {
    reasonKey: 'depClRighthand',
    replacementHint: 'cl_prefer_lefthanded "1" / bind "v" "switchhands"',
    suggestedLine: (val) => (String(val || '').trim() === '0' ? 'cl_prefer_lefthanded "1"' : 'cl_prefer_lefthanded "0"'),
  },
  net_graph: {
    reasonKey: 'depNetGraph',
    replacementHint: 'cl_hud_telemetry_frametime_show 2; cl_hud_telemetry_ping_show 2',
    suggestedLine: () => 'cl_hud_telemetry_frametime_show "2"',
  },
  net_graphproportionalfont: {
    reasonKey: 'depNetGraph',
    replacementHint: 'cl_hud_telemetry_frametime_show 2',
    suggestedLine: () => null,
  },
  net_graphpos: {
    reasonKey: 'depNetGraph',
    replacementHint: 'cl_hud_telemetry_frametime_show 2',
    suggestedLine: () => null,
  },
  r_drawothermodels: {
    reasonKey: 'depDrawOtherModels',
    replacementHint: 'ent_skeleton PLAYER (sv_cheats 1 private lobby only)',
    suggestedLine: () => null,
  },
  r_cleardecals: {
    reasonKey: 'depClearDecals',
    replacementHint: 'Removed in CS2 (decals clear automatically)',
    suggestedLine: () => null,
  },
  cl_bob_lower_amt: {
    reasonKey: 'depClBob',
    replacementHint: 'cl_usenewbob "0"',
    suggestedLine: () => 'cl_usenewbob "0"',
  },
  cl_bobamt_lat: {
    reasonKey: 'depClBob',
    replacementHint: 'cl_usenewbob "0"',
    suggestedLine: () => null,
  },
  cl_bobamt_vert: {
    reasonKey: 'depClBob',
    replacementHint: 'cl_usenewbob "0"',
    suggestedLine: () => null,
  },
  cl_bobcycle: {
    reasonKey: 'depClBob',
    replacementHint: 'cl_usenewbob "0"',
    suggestedLine: () => null,
  },
  cl_interp_ratio: {
    reasonKey: 'depSubtickNet',
    replacementHint: 'Managed by CS2 subtick networking',
    suggestedLine: () => null,
  },
  cl_interp: {
    reasonKey: 'depSubtickNet',
    replacementHint: 'Managed by CS2 subtick networking',
    suggestedLine: () => null,
  },
  cl_updaterate: {
    reasonKey: 'depSubtickNet',
    replacementHint: 'Managed by CS2 subtick networking',
    suggestedLine: () => null,
  },
  cl_cmdrate: {
    reasonKey: 'depSubtickNet',
    replacementHint: 'Managed by CS2 subtick networking',
    suggestedLine: () => null,
  },
};

const CORE_KNOWN_COMMANDS = new Set([
  'bind',
  'unbind',
  'unbindall',
  'alias',
  'exec',
  'echo',
  'clear',
  'toggle',
  'incrementvar',
  'bindtoggle',
  'host_writeconfig',
  'con_enable',
  'sensitivity',
  'zoom_sensitivity_ratio',
  'm_yaw',
  'm_pitch',
  'fps_max',
  'fps_max_ui',
  'fps_max_tools',
  'rate',
  'mm_dedicated_search_maxping',
  'volume',
  'voice_modenable',
  'voice_threshold',
  'snd_voipvolume',
  'snd_headphone_eq',
  'snd_spatialize_lerp',
  'snd_steamaudio_enable_perspective_correction',
  'snd_menumusic_volume',
  'snd_roundstart_volume',
  'snd_roundend_volume',
  'snd_mapobjective_volume',
  'snd_tensecondwarning_volume',
  'snd_deathcamera_volume',
  'snd_mvp_volume',
  'snd_mute_mvp_music_live_players',
  'viewmodel_fov',
  'viewmodel_offset_x',
  'viewmodel_offset_y',
  'viewmodel_offset_z',
  'viewmodel_presetpos',
  'cl_prefer_lefthanded',
  'cl_usenewbob',
  'cl_sniper_delay_unscope',
  'cl_sniper_auto_rezoom',
  'cl_silencer_mode',
  'cl_debounce_zoom',
  'cl_showloadout',
  'cl_showfps',
  'cl_teamid_overhead_mode',
  'cl_teamid_overhead_colors_show',
  'cl_radar_always_centered',
  'cl_radar_scale',
  'cl_radar_icon_scale_min',
  'cl_radar_rotate',
  'cl_radar_square_with_scoreboard',
  'cl_hud_radar_scale',
  'cl_hud_color',
  'cl_hud_telemetry_frametime_show',
  'cl_hud_telemetry_frametime_poor',
  'cl_hud_telemetry_ping_show',
  'cl_hud_telemetry_ping_poor',
  'cl_hud_telemetry_net_misdelivery_show',
  'cl_hud_telemetry_net_misdelivery_poor',
  'cl_hud_telemetry_serverrecvmargin_graph_show',
  'cl_crosshairstyle',
  'cl_crosshairsize',
  'cl_crosshairthickness',
  'cl_crosshairgap',
  'cl_crosshairgap_useweaponvalue',
  'cl_crosshairdot',
  'cl_crosshair_t',
  'cl_crosshair_recoil',
  'cl_crosshair_drawoutline',
  'cl_crosshair_outlinethickness',
  'cl_crosshaircolor',
  'cl_crosshaircolor_r',
  'cl_crosshaircolor_g',
  'cl_crosshaircolor_b',
  'cl_crosshairalpha',
  'cl_crosshairusealpha',
  'cl_crosshair_friendly_warning',
  'cl_crosshair_sniper_width',
  'cl_crosshair_dynamic_splitdist',
  'cl_crosshair_dynamic_splitalpha_innermod',
  'cl_crosshair_dynamic_splitalpha_outermod',
  'cl_crosshair_dynamic_maxdist_splitratio',
  'cl_grenadecrosshair_smoke',
  'cl_grenadecrosshair_flash',
  'cl_grenadecrosshair_he',
  'cl_grenadecrosshair_fire',
  'cl_grenadecrosshair_decoy',
  'cl_grenadecrosshair_keepusercrosshair',
  'cl_grenadecrosshairdelay_smoke',
  'cl_grenadecrosshairdelay_flash',
  'cl_grenadecrosshairdelay_he',
  'cl_grenadecrosshairdelay_fire',
  'cl_grenadecrosshairdelay_decoy',
  'cl_predict_body_shot_fx',
  'cl_predict_head_shot_fx',
  'cl_predict_kill_ragdolls',
  'cl_allow_animated_avatars',
  'cl_hide_avatar_images',
  'cl_sanitize_player_names',
  'cl_mute_enemy_team',
  'cl_autohelp',
  'cl_dm_buyrandomweapons',
  'cl_buywheel_donate_key',
  'cl_use_opens_buy_menu',
  'r_drawtracers_firstperson',
  'r_fullscreen_gamma',
  'engine_low_latency_sleep_after_client_tick',
  'engine_low_latency',
  'hud_scaling',
  'hud_showtargetid',
  'safezonex',
  'safezoney',
  'spec_show_xray',
  'switchhands',
  'noclip',
  'god',
  'buy',
  'drop',
  'disconnect',
  'quit',
  'retry',
  'status',
  'connect',
  'sv_cheats',
  'mp_restartgame',
  'bot_kick',
  'bot_add',
  'bot_add_t',
  'bot_add_ct',
  'bot_place',
  'bot_stop',
  'ent_skeleton',
  'ent_clear_debug_overlays',
  'cl_ent_bbox',
  'cl_ent_scale',
]);

function buildKnownCommandSet() {
  const known = new Set(CORE_KNOWN_COMMANDS);
  for (const entry of CS2_COMMANDS) {
    if (entry.id) known.add(String(entry.id).toLowerCase());
    const sources = [entry.cmd, ...(entry.variants || [])].filter(Boolean);
    for (const s of sources) {
      for (const seg of String(s).split(';')) {
        const firstTok = seg.trim().split(/\s+/)[0];
        if (firstTok && /^[a-z0-9_+-]+$/i.test(firstTok)) {
          known.add(firstTok.toLowerCase());
        }
      }
    }
  }
  return known;
}

export const KNOWN_CS2_COMMANDS = buildKnownCommandSet();

/**
 * Validates raw uploaded file metadata and decoded text before parsing.
 */
export function validateConfigFileInput({ fileName = '', byteLength = 0, text = '' } = {}) {
  if (fileName) {
    const lower = fileName.toLowerCase();
    const hasAllowedExt = ALLOWED_CFG_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      return { ok: false, errorCode: 'unsupportedType' };
    }
  }
  if (byteLength > MAX_CFG_BYTES || text.length > MAX_CFG_BYTES) {
    return { ok: false, errorCode: 'tooLarge' };
  }
  if (text.includes('\u0000')) {
    return { ok: false, errorCode: 'unsupportedType' };
  }
  const cleanText = text.replace(/^\uFEFF/, '');
  if (cleanText.trim().length === 0) {
    return { ok: false, errorCode: 'empty' };
  }
  const lineCount = cleanText.split(/\r\n|\n|\r/).length;
  if (lineCount > MAX_CFG_LINES) {
    return { ok: false, errorCode: 'tooLarge' };
  }
  return { ok: true, errorCode: null };
}

/**
 * Tokenizes a single line of CS2 cfg while respecting:
 * - Double-quoted strings containing spaces, `;`, or `//`
 * - `//` line comments strictly outside quotes
 * - Statement splitting on `;` strictly outside quotes
 * - Detection of unclosed double quotes
 */
export function parseConfigLine(rawLine, lineNumber) {
  let inQuotes = false;
  let commentIndex = -1;

  for (let i = 0; i < rawLine.length; i++) {
    const ch = rawLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes && ch === '/' && rawLine[i + 1] === '/') {
      commentIndex = i;
      break;
    }
  }

  const codePart = commentIndex >= 0 ? rawLine.slice(0, commentIndex) : rawLine;
  const commentPart = commentIndex >= 0 ? rawLine.slice(commentIndex) : '';

  if (inQuotes) {
    return {
      lineNumber,
      raw: rawLine,
      comment: commentPart,
      unclosedQuote: true,
      statements: [],
    };
  }

  // Split codePart by semicolons outside double quotes
  const segments = [];
  let segStart = 0;
  let segInQuotes = false;
  for (let i = 0; i < codePart.length; i++) {
    const ch = codePart[i];
    if (ch === '"') segInQuotes = !segInQuotes;
    else if (!segInQuotes && ch === ';') {
      segments.push(codePart.slice(segStart, i));
      segStart = i + 1;
    }
  }
  segments.push(codePart.slice(segStart));

  const statements = [];
  for (const seg of segments) {
    const trimmed = seg.trim();
    if (!trimmed) continue;

    // Tokenize words & quoted strings
    const tokens = [];
    let cur = '';
    let quoted = false;
    let tokStarted = false;
    let curWasQuoted = false;

    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '"') {
        if (!quoted) {
          quoted = true;
          tokStarted = true;
          curWasQuoted = true;
        } else {
          quoted = false;
        }
      } else if (!quoted && /\s/.test(ch)) {
        if (tokStarted) {
          tokens.push({ value: cur, quoted: curWasQuoted });
          cur = '';
          tokStarted = false;
          curWasQuoted = false;
        }
      } else {
        cur += ch;
        tokStarted = true;
      }
    }
    if (tokStarted) {
      tokens.push({ value: cur, quoted: curWasQuoted });
    }

    if (tokens.length === 0) continue;
    const rawCmd = tokens[0].value;
    const cmdLower = rawCmd.toLowerCase();
    const args = tokens.slice(1).map((tk) => tk.value);

    let type = 'cvar';
    if (cmdLower === 'bind') type = 'bind';
    else if (cmdLower === 'unbind') type = 'unbind';
    else if (cmdLower === 'unbindall') type = 'unbindall';
    else if (cmdLower === 'alias') type = 'alias';
    else if (cmdLower === 'exec') type = 'exec';

    statements.push({
      lineNumber,
      rawSegment: trimmed,
      type,
      command: rawCmd,
      commandLower: cmdLower,
      args,
      valueNormalized: args.join(' ').trim(),
    });
  }

  return {
    lineNumber,
    raw: rawLine,
    comment: commentPart,
    unclosedQuote: false,
    statements,
  };
}

function normalizeComparableValue(val) {
  const str = String(val ?? '').trim();
  if (/^[+-]?\d+(?:\.\d+)?$/.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num)) return String(num);
  }
  return str.toLowerCase();
}

/**
 * Full static analysis of a CS2 `.cfg` text payload.
 * Never executes commands, never reads external `exec` files, and never mutates original text.
 */
export function analyzeConfigText(rawInput = '') {
  const hasBom = rawInput.startsWith('\uFEFF');
  const textNoBom = hasBom ? rawInput.slice(1) : rawInput;
  const eol = textNoBom.includes('\r\n') ? '\r\n' : '\n';
  const rawLines = textNoBom.split(/\r\n|\n|\r/);

  const parsedLines = rawLines.map((line, idx) => parseConfigLine(line, idx + 1));

  const syntaxErrors = [];
  const execRefs = [];
  const unreviewedCommands = [];
  const deprecatedFindings = [];

  const cvarHistory = new Map(); // cmdLower -> [{ lineNumber, value, norm, rawLine, multiStmt }]
  const activeBinds = new Map(); // keyLower -> [{ lineNumber, action, rawLine, multiStmt }]
  const bindConflicts = [];
  const aliasHistory = new Map(); // aliasLower -> [{ lineNumber, body, rawLine, multiStmt }]

  let statementCount = 0;

  for (const pl of parsedLines) {
    if (pl.unclosedQuote) {
      syntaxErrors.push({
        type: 'unclosedQuote',
        lineNumber: pl.lineNumber,
        rawLine: pl.raw,
      });
      continue;
    }

    const multiStmt = pl.statements.length > 1;

    for (const stmt of pl.statements) {
      statementCount++;
      const { type, command, commandLower, args, valueNormalized } = stmt;

      if (type === 'exec') {
        execRefs.push({
          lineNumber: pl.lineNumber,
          target: args[0] || '',
          rawLine: pl.raw,
        });
        continue;
      }

      if (type === 'unbindall') {
        activeBinds.clear();
        continue;
      }

      if (type === 'unbind') {
        const key = (args[0] || '').toLowerCase();
        if (key) activeBinds.delete(key);
        continue;
      }

      if (type === 'bind') {
        const keyRaw = args[0] || '';
        const keyLower = keyRaw.toLowerCase();
        if (!keyLower || args.length < 2) continue;
        const action = args.slice(1).join(' ');
        const prevList = activeBinds.get(keyLower) || [];
        prevList.push({
          lineNumber: pl.lineNumber,
          keyRaw,
          keyLower,
          action,
          rawLine: pl.raw,
          multiStmt,
        });
        activeBinds.set(keyLower, prevList);
        if (prevList.length === 2) {
          bindConflicts.push(prevList);
        }
        continue;
      }

      if (type === 'alias') {
        const nameRaw = args[0] || '';
        const nameLower = nameRaw.toLowerCase();
        if (!nameLower) continue;
        const body = args.slice(1).join(' ');
        const list = aliasHistory.get(nameLower) || [];
        list.push({
          lineNumber: pl.lineNumber,
          nameRaw,
          nameLower,
          body,
          rawLine: pl.raw,
          multiStmt,
        });
        aliasHistory.set(nameLower, list);
        continue;
      }

      // Check verified deprecated CS:GO commands first
      if (VERIFIED_DEPRECATED_COMMANDS[commandLower]) {
        const dep = VERIFIED_DEPRECATED_COMMANDS[commandLower];
        deprecatedFindings.push({
          lineNumber: pl.lineNumber,
          command,
          commandLower,
          value: valueNormalized,
          reasonKey: dep.reasonKey,
          replacementHint: dep.replacementHint,
          suggestedLine: !multiStmt ? dep.suggestedLine(valueNormalized) : undefined,
          rawLine: pl.raw,
          multiStmt,
        });
      } else if (
        !KNOWN_CS2_COMMANDS.has(commandLower) &&
        !aliasHistory.has(commandLower) &&
        !/^[+-][a-z0-9_]+$/i.test(commandLower)
      ) {
        unreviewedCommands.push({
          lineNumber: pl.lineNumber,
          command,
          rawLine: pl.raw,
        });
      }

      // Track repeated ConVars with values (skip argument-less action commands like host_writeconfig/clear)
      if (args.length > 0) {
        const list = cvarHistory.get(commandLower) || [];
        list.push({
          lineNumber: pl.lineNumber,
          command,
          value: valueNormalized,
          norm: normalizeComparableValue(valueNormalized),
          rawLine: pl.raw,
          multiStmt,
        });
        cvarHistory.set(commandLower, list);
      }
    }
  }

  // Filter out custom aliases called later in the same file from unreviewedCommands
  const definedAliases = new Set(aliasHistory.keys());
  const filteredUnreviewed = unreviewedCommands.filter((u) => !definedAliases.has(u.command.toLowerCase()));

  const duplicateSame = [];
  const redefinedDiff = [];
  const duplicateAliases = [];
  const proposals = [];
  const proposedLineSet = new Set();

  const addProposal = (proposal) => {
    if (proposal.lineNumber && !proposedLineSet.has(proposal.lineNumber)) {
      proposedLineSet.add(proposal.lineNumber);
      proposals.push(proposal);
    }
  };

  for (const [cmdLower, occs] of cvarHistory.entries()) {
    if (occs.length < 2) continue;
    const uniqueNorms = new Set(occs.map((o) => o.norm));
    if (uniqueNorms.size === 1) {
      duplicateSame.push({
        command: occs[0].command,
        commandLower: cmdLower,
        value: occs[0].value,
        lines: occs.map((o) => o.lineNumber),
        occurrences: occs,
      });
      // Propose removing earlier redundant identical lines (standalone lines only)
      for (let i = 0; i < occs.length - 1; i++) {
        if (!occs[i].multiStmt) {
          addProposal({
            id: `dup-${cmdLower}-L${occs[i].lineNumber}`,
            kind: 'duplicateSame',
            command: occs[i].command,
            lineNumber: occs[i].lineNumber,
            relatedLines: occs.map((o) => o.lineNumber),
            beforeLine: occs[i].rawLine,
            afterLine: null, // null = remove line
            contextSensitive: false,
          });
        }
      }
    } else {
      redefinedDiff.push({
        command: occs[0].command,
        commandLower: cmdLower,
        lines: occs.map((o) => o.lineNumber),
        values: occs.map((o) => o.value),
        occurrences: occs,
      });
      // Propose commenting out earlier overridden lines (keeping last value active, user decides!)
      for (let i = 0; i < occs.length - 1; i++) {
        if (!occs[i].multiStmt) {
          addProposal({
            id: `redef-${cmdLower}-L${occs[i].lineNumber}`,
            kind: 'redefinedDiff',
            command: occs[i].command,
            lineNumber: occs[i].lineNumber,
            relatedLines: occs.map((o) => o.lineNumber),
            beforeLine: occs[i].rawLine,
            afterLine: `// [Config Lab: overridden by line ${occs[occs.length - 1].lineNumber}] ${occs[i].rawLine.trim()}`,
            contextSensitive: true,
          });
        }
      }
    }
  }

  const duplicateBinds = [];
  for (const list of bindConflicts) {
    if (list.length < 2) continue;
    duplicateBinds.push({
      key: list[0].keyRaw,
      keyLower: list[0].keyLower,
      lines: list.map((b) => b.lineNumber),
      actions: list.map((b) => b.action),
      occurrences: list,
    });
    for (let i = 0; i < list.length - 1; i++) {
      if (!list[i].multiStmt) {
        addProposal({
          id: `bind-${list[0].keyLower}-L${list[i].lineNumber}`,
          kind: 'duplicateBind',
          command: `bind "${list[0].keyRaw}"`,
          lineNumber: list[i].lineNumber,
          relatedLines: list.map((b) => b.lineNumber),
          beforeLine: list[i].rawLine,
          afterLine: `// [Config Lab: shadowed by line ${list[list.length - 1].lineNumber}] ${list[i].rawLine.trim()}`,
          contextSensitive: true,
        });
      }
    }
  }

  for (const [aliasLower, list] of aliasHistory.entries()) {
    if (list.length < 2) continue;
    duplicateAliases.push({
      name: list[0].nameRaw,
      nameLower: aliasLower,
      lines: list.map((a) => a.lineNumber),
      occurrences: list,
    });
    for (let i = 0; i < list.length - 1; i++) {
      if (!list[i].multiStmt) {
        addProposal({
          id: `alias-${aliasLower}-L${list[i].lineNumber}`,
          kind: 'duplicateAlias',
          command: `alias "${list[0].nameRaw}"`,
          lineNumber: list[i].lineNumber,
          relatedLines: list.map((a) => a.lineNumber),
          beforeLine: list[i].rawLine,
          afterLine: `// [Config Lab: redefined on line ${list[list.length - 1].lineNumber}] ${list[i].rawLine.trim()}`,
          contextSensitive: true,
        });
      }
    }
  }

  for (const dep of deprecatedFindings) {
    if (!dep.multiStmt && dep.suggestedLine !== undefined) {
      addProposal({
        id: `dep-${dep.commandLower}-L${dep.lineNumber}`,
        kind: 'deprecatedCsgo',
        command: dep.command,
        reasonKey: dep.reasonKey,
        replacementHint: dep.replacementHint,
        lineNumber: dep.lineNumber,
        relatedLines: [dep.lineNumber],
        beforeLine: dep.rawLine,
        afterLine: dep.suggestedLine === null ? `// [CS2 removed: ${dep.command}] ${dep.rawLine.trim()}` : dep.suggestedLine,
        contextSensitive: false,
      });
    }
  }

  proposals.sort((a, b) => a.lineNumber - b.lineNumber);

  return {
    hasBom,
    eol,
    lineCount: rawLines.length,
    statementCount,
    syntaxErrors,
    duplicateSame,
    redefinedDiff,
    duplicateBinds,
    duplicateAliases,
    deprecatedFindings,
    execRefs,
    unreviewedCommands: filteredUnreviewed,
    proposals,
  };
}

/**
 * Applies ONLY the user-accepted proposal IDs onto the original raw config text.
 * Invariant: when acceptedIds is empty, returns rawInput verbatim without altering
 * BOM, EOL, comments, whitespace, or unreviewed commands.
 */
export function applyConfigProposals(rawInput = '', analysis = null, acceptedIds = new Set()) {
  const accepted = acceptedIds instanceof Set ? acceptedIds : new Set(acceptedIds || []);
  if (!analysis || accepted.size === 0) {
    return rawInput;
  }

  const propByLine = new Map();
  for (const p of analysis.proposals || []) {
    if (accepted.has(p.id)) {
      propByLine.set(p.lineNumber, p);
    }
  }
  if (propByLine.size === 0) {
    return rawInput;
  }

  const bomPrefix = rawInput.startsWith('\uFEFF') ? '\uFEFF' : '';
  const body = bomPrefix ? rawInput.slice(1) : rawInput;
  const eol = analysis.eol || (body.includes('\r\n') ? '\r\n' : '\n');
  const lines = body.split(/\r\n|\n|\r/);

  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const prop = propByLine.get(lineNo);
    if (!prop) {
      out.push(lines[i]);
    } else if (prop.afterLine === null) {
      // Explicitly omit removed redundant line
      continue;
    } else {
      out.push(prop.afterLine);
    }
  }

  return `${bomPrefix}${out.join(eol)}`;
}
