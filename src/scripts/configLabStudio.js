import {
  SAMPLE_CONFIG_TEXT,
  analyzeConfigText,
  applyConfigProposals,
  validateConfigFileInput,
} from '../utils/configLabParser.js';
import { notify, t } from './clientBridge.js';

function tr(key, vars = {}, fallback = '') {
  const v = t(`configLab.${key}`, vars);
  return v && v !== `configLab.${key}` ? v : fallback || key;
}

async function copyPlainText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    notify('success', successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    notify('success', successMsg);
  }
}

function downloadCfgFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

export function mountConfigLabStudio() {
  const root = document.getElementById('config-lab-root');
  if (!root) return;

  const dropzone = document.getElementById('cfg-dropzone');
  const fileInput = document.getElementById('cfg-file-input');
  const textarea = document.getElementById('cfg-editor-textarea');
  const fileLabelEl = document.getElementById('cfg-active-filename');
  const loadSampleBtn = document.getElementById('cfg-load-sample-btn');
  const analyzeBtn = document.getElementById('cfg-analyze-btn');
  const clearBtn = document.getElementById('cfg-clear-btn');

  const errorBanner = document.getElementById('cfg-error-banner');
  const emptyState = document.getElementById('cfg-empty-state');
  const resultsWrap = document.getElementById('cfg-results-wrap');

  const statsStrip = document.getElementById('cfg-stats-strip');
  const findingsList = document.getElementById('cfg-findings-list');
  const proposalsWrap = document.getElementById('cfg-proposals-wrap');
  const proposalsList = document.getElementById('cfg-proposals-list');
  const acceptedCountEl = document.getElementById('cfg-accepted-count');
  const acceptAllBtn = document.getElementById('cfg-accept-all-btn');
  const undoAllBtn = document.getElementById('cfg-undo-all-btn');
  const outputPreview = document.getElementById('cfg-output-preview');
  const downloadBtn = document.getElementById('cfg-download-btn');
  const copyOutBtn = document.getElementById('cfg-copy-out-btn');

  let currentFileName = 'autoexec.cfg';
  let rawSourceText = '';
  let lastAnalysis = null;
  const acceptedIds = new Set();

  function showError(code) {
    if (!errorBanner) return;
    if (!code) {
      errorBanner.hidden = true;
      errorBanner.textContent = '';
      return;
    }
    const map = {
      empty: tr('errEmpty', {}, 'Paste a CS2 config or load a .cfg file first.'),
      tooLarge: tr('errTooLarge', {}, 'File exceeds the 512 KB / 10,000-line browser safety limit.'),
      unsupportedType: tr('errUnsupported', {}, 'Unsupported file format. Choose a plain-text .cfg or .txt file.'),
    };
    errorBanner.textContent = map[code] || map.unsupportedType;
    errorBanner.hidden = false;
  }

  function formatLinesLabel(lines) {
    return lines.map((n) => `L${n}`).join(', ');
  }

  function renderStats(a) {
    if (!statsStrip) return;
    const totalConflicts =
      a.duplicateSame.length +
      a.redefinedDiff.length +
      a.duplicateBinds.length +
      a.duplicateAliases.length +
      a.deprecatedFindings.length +
      a.syntaxErrors.length;

    const tiles = [
      { label: tr('statLines', {}, 'Lines'), val: String(a.lineCount), tone: 'text-zinc-100' },
      { label: tr('statStatements', {}, 'Commands'), val: String(a.statementCount), tone: 'text-zinc-100' },
      { label: tr('statConflicts', {}, 'Findings'), val: String(totalConflicts), tone: totalConflicts > 0 ? 'text-amber-300' : 'text-emerald-300' },
      { label: tr('statUnreviewed', {}, 'Unreviewed'), val: String(a.unreviewedCommands.length), tone: 'text-zinc-300' },
    ];

    statsStrip.replaceChildren(
      ...tiles.map((item) => {
        const box = el('div', 'rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2.5');
        box.append(
          el('div', 'text-[11px] text-zinc-400 truncate', item.label),
          el('div', `text-base sm:text-lg font-mono font-semibold mt-0.5 ${item.tone}`, item.val),
        );
        box.lastChild.dir = 'ltr';
        return box;
      }),
    );
  }

  function renderFindings(a) {
    if (!findingsList) return;
    findingsList.replaceChildren();
    const cards = [];

    const pushGroup = (badgeText, badgeCls, titleText, descText, items) => {
      const box = el('div', 'rounded-xl border border-white/[0.08] bg-[#09090b] p-3.5 space-y-2');
      const top = el('div', 'flex flex-wrap items-center justify-between gap-2');
      top.append(
        el('h3', 'text-xs sm:text-sm font-semibold text-zinc-100', titleText),
        el('span', `px-2 py-0.5 rounded-full text-[11px] font-mono border ${badgeCls}`, badgeText),
      );
      box.appendChild(top);
      if (descText) box.appendChild(el('p', 'text-xs text-zinc-400 leading-relaxed', descText));

      const ul = el('ul', 'space-y-1.5 text-xs');
      for (const item of items) {
        const li = el('li', 'rounded-lg bg-zinc-950/90 border border-white/[0.06] px-2.5 py-2 space-y-1');
        const head = el('div', 'flex flex-wrap items-center justify-between gap-2');
        const cmdCode = el('code', 'font-mono text-amber-300 break-all', item.cmd);
        cmdCode.dir = 'ltr';
        const lineTag = el('span', 'font-mono text-[11px] text-zinc-400 shrink-0', item.lines);
        lineTag.dir = 'ltr';
        head.append(cmdCode, lineTag);
        li.appendChild(head);
        if (item.detail) {
          const det = el('div', 'text-[11px] text-zinc-300 break-words', item.detail);
          if (item.detailLtr) det.dir = 'ltr';
          li.appendChild(det);
        }
        ul.appendChild(li);
      }
      box.appendChild(ul);
      cards.push(box);
    };

    if (a.syntaxErrors.length > 0) {
      pushGroup(
        `${a.syntaxErrors.length}`,
        'bg-rose-500/15 border-rose-500/35 text-rose-300',
        tr('groupUnclosedQuoteTitle', {}, 'Unclosed Quotes'),
        tr('groupUnclosedQuoteDesc', {}, 'Lines with an unclosed double quote could not be split reliably. Close the quote in the editor and re-run.'),
        a.syntaxErrors.map((e) => ({
          cmd: e.rawLine.trim(),
          lines: `L${e.lineNumber}`,
          detail: tr('errUnclosedQuoteLine', { line: e.lineNumber }, `Line ${e.lineNumber} has an unclosed quote.`),
        })),
      );
    }

    if (a.redefinedDiff.length > 0) {
      pushGroup(
        `${a.redefinedDiff.length}`,
        'bg-amber-500/15 border-amber-500/35 text-amber-300',
        tr('groupRedefinedTitle', {}, 'Settings Redefined with Different Values'),
        tr('groupRedefinedDesc', {}, 'Final effect depends on execution order and context. Later assignments typically override earlier ones.'),
        a.redefinedDiff.map((r) => ({
          cmd: r.command,
          lines: formatLinesLabel(r.lines),
          detail: r.occurrences.map((o) => `L${o.lineNumber}: "${o.value}"`).join(' → '),
          detailLtr: true,
        })),
      );
    }

    if (a.duplicateBinds.length > 0) {
      pushGroup(
        `${a.duplicateBinds.length}`,
        'bg-orange-500/15 border-orange-500/35 text-orange-300',
        tr('groupDupBindTitle', {}, 'Duplicate Key Binds'),
        tr('groupDupBindDesc', {}, 'Multiple binds target the same key without an intervening unbind. Later binds generally replace earlier ones depending on load order.'),
        a.duplicateBinds.map((b) => ({
          cmd: `bind "${b.key}"`,
          lines: formatLinesLabel(b.lines),
          detail: b.occurrences.map((o) => `L${o.lineNumber}: "${o.action}"`).join(' → '),
          detailLtr: true,
        })),
      );
    }

    if (a.duplicateSame.length > 0) {
      pushGroup(
        `${a.duplicateSame.length}`,
        'bg-sky-500/15 border-sky-500/35 text-sky-300',
        tr('groupDupSameTitle', {}, 'Identical Repeated Settings'),
        tr('groupDupSameDesc', {}, 'These settings repeat the exact same value on multiple lines.'),
        a.duplicateSame.map((d) => ({
          cmd: `${d.command} "${d.value}"`,
          lines: formatLinesLabel(d.lines),
        })),
      );
    }

    if (a.duplicateAliases.length > 0) {
      pushGroup(
        `${a.duplicateAliases.length}`,
        'bg-purple-500/15 border-purple-500/35 text-purple-300',
        tr('groupDupAliasTitle', {}, 'Multiple Alias Definitions'),
        tr('groupDupAliasDesc', {}, 'Some toggle scripts redefine aliases intentionally; confirm whether the override is intentional based on execution order.'),
        a.duplicateAliases.map((al) => ({
          cmd: `alias "${al.name}"`,
          lines: formatLinesLabel(al.lines),
        })),
      );
    }

    if (a.deprecatedFindings.length > 0) {
      pushGroup(
        `${a.deprecatedFindings.length}`,
        'bg-rose-500/15 border-rose-500/35 text-rose-300',
        tr('groupDeprecatedTitle', {}, 'Verified Legacy CS:GO Commands'),
        tr('groupDeprecatedDesc', {}, 'Only commands confirmed as removed or replaced in CS2 Source 2 are flagged here.'),
        a.deprecatedFindings.map((d) => ({
          cmd: d.rawLine.trim(),
          lines: `L${d.lineNumber}`,
          detail: `${tr(d.reasonKey, {}, d.replacementHint)} (${d.replacementHint})`,
        })),
      );
    }

    if (a.execRefs.length > 0) {
      pushGroup(
        `${a.execRefs.length}`,
        'bg-zinc-800 border-white/15 text-zinc-200',
        tr('groupExecTitle', {}, 'External exec References (Not Read or Executed)'),
        tr('groupExecDesc', {}, 'For browser safety, external files referenced by exec are never opened or run. Keep in mind those files may define additional overrides in game.'),
        a.execRefs.map((ex) => ({
          cmd: ex.rawLine.trim(),
          lines: `L${ex.lineNumber}`,
        })),
      );
    }

    if (a.unreviewedCommands.length > 0) {
      pushGroup(
        `${a.unreviewedCommands.length}`,
        'bg-zinc-800 border-white/10 text-zinc-300',
        tr('groupUnreviewedTitle', {}, 'Unreviewed Commands'),
        tr('groupUnreviewedDesc', {}, 'Not listed in CS2 Studio’s verified catalog or known removed list. Preserved untouched without guessing validity.'),
        a.unreviewedCommands.map((u) => ({
          cmd: u.command,
          lines: `L${u.lineNumber}`,
          detail: u.rawLine.trim(),
          detailLtr: true,
        })),
      );
    }

    if (cards.length === 0) {
      const cleanBox = el('div', 'rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs sm:text-sm text-emerald-200');
      cleanBox.textContent = tr('cleanConfigMsg', {}, 'No duplicate settings, bind conflicts, unclosed quotes, or verified removed CS:GO commands were found in this text.');
      cards.push(cleanBox);
    }

    findingsList.replaceChildren(...cards);
  }

  function renderOutput() {
    if (!lastAnalysis || !outputPreview) return;
    const outputText = applyConfigProposals(rawSourceText, lastAnalysis, acceptedIds);
    outputPreview.textContent = outputText;
    if (acceptedCountEl) {
      acceptedCountEl.textContent = tr(
        'acceptedCountLabel',
        { count: acceptedIds.size, total: lastAnalysis.proposals.length },
        `${acceptedIds.size} / ${lastAnalysis.proposals.length} applied`,
      );
    }
  }

  function renderProposals(a) {
    if (!proposalsWrap || !proposalsList) return;
    proposalsList.replaceChildren();
    if (!a.proposals.length) {
      proposalsWrap.hidden = true;
      renderOutput();
      return;
    }

    proposalsWrap.hidden = false;

    const kindLabelMap = {
      duplicateSame: tr('propKindDupSame', {}, 'Remove identical duplicate'),
      redefinedDiff: tr('propKindRedef', {}, 'Comment earlier overridden line'),
      duplicateBind: tr('propKindBind', {}, 'Comment shadowed key bind'),
      duplicateAlias: tr('propKindAlias', {}, 'Comment earlier alias definition'),
      deprecatedCsgo: tr('propKindDep', {}, 'Update verified legacy CS:GO line'),
    };

    for (const prop of a.proposals) {
      const isAccepted = acceptedIds.has(prop.id);
      const card = el(
        'div',
        `rounded-xl border p-3.5 space-y-2.5 transition-colors ${
          isAccepted ? 'bg-emerald-500/[0.06] border-emerald-500/35' : 'bg-[#09090b] border-white/[0.08]'
        }`,
      );
      card.dataset.proposalId = prop.id;

      const header = el('div', 'flex flex-wrap items-center justify-between gap-2');
      const left = el('div', 'flex flex-wrap items-center gap-2 min-w-0');
      const lnBadge = el('span', 'px-1.5 py-0.5 rounded bg-zinc-900 border border-white/10 text-[11px] font-mono text-amber-300', `L${prop.lineNumber}`);
      lnBadge.dir = 'ltr';
      left.append(lnBadge, el('span', 'text-xs font-semibold text-zinc-100', kindLabelMap[prop.kind] || prop.kind));
      if (prop.contextSensitive) {
        left.appendChild(el('span', 'text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300', tr('orderContextTag', {}, 'Order / context dependent')));
      }

      const toggleBtn = el(
        'button',
        `min-h-9 px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
          isAccepted
            ? 'bg-zinc-900 border-white/20 text-zinc-200 hover:bg-zinc-800'
            : 'bg-emerald-500/20 border-emerald-500/45 text-emerald-200 hover:bg-emerald-500/30'
        }`,
        isAccepted ? tr('undoProposalBtn', {}, 'Undo') : tr('acceptProposalBtn', {}, 'Accept'),
      );
      toggleBtn.type = 'button';
      toggleBtn.setAttribute('aria-pressed', isAccepted ? 'true' : 'false');
      toggleBtn.addEventListener('click', () => {
        if (acceptedIds.has(prop.id)) acceptedIds.delete(prop.id);
        else acceptedIds.add(prop.id);
        renderProposals(a);
      });

      header.append(left, toggleBtn);
      card.appendChild(header);

      // Before / After diff rows (explicitly LTR for config syntax!)
      const diffBox = el('div', 'rounded-lg border border-white/[0.06] bg-zinc-950 p-2.5 space-y-1.5 font-mono text-xs');
      diffBox.dir = 'ltr';

      const beforeRow = el('div', 'flex items-start gap-2 text-rose-300 break-all');
      beforeRow.append(
        el('span', 'shrink-0 text-[10px] uppercase px-1 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300', tr('diffBeforeTag', {}, 'Before')),
        el('code', 'text-left', prop.beforeLine),
      );

      const afterRow = el('div', 'flex items-start gap-2 text-emerald-300 break-all');
      afterRow.append(
        el('span', 'shrink-0 text-[10px] uppercase px-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300', tr('diffAfterTag', {}, 'After')),
        el('code', 'text-left', prop.afterLine === null ? tr('diffRemovedLabel', {}, '(line removed)') : prop.afterLine),
      );

      diffBox.append(beforeRow, afterRow);
      card.appendChild(diffBox);
      proposalsList.appendChild(card);
    }

    renderOutput();
  }

  function runAnalysis(text, { fileName = '', byteLength = 0 } = {}) {
    const validation = validateConfigFileInput({ fileName, byteLength, text });
    if (!validation.ok) {
      showError(validation.errorCode);
      if (emptyState) emptyState.hidden = false;
      if (resultsWrap) resultsWrap.hidden = true;
      lastAnalysis = null;
      acceptedIds.clear();
      return;
    }

    showError(null);
    rawSourceText = text;
    acceptedIds.clear();
    lastAnalysis = analyzeConfigText(rawSourceText);

    if (emptyState) emptyState.hidden = true;
    if (resultsWrap) resultsWrap.hidden = false;

    renderStats(lastAnalysis);
    renderFindings(lastAnalysis);
    renderProposals(lastAnalysis);
  }

  async function handleFileObject(file) {
    if (!file) return;
    if (file.size > 512 * 1024) {
      showError('tooLarge');
      return;
    }
    const lower = (file.name || '').toLowerCase();
    if (!lower.endsWith('.cfg') && !lower.endsWith('.txt')) {
      showError('unsupportedType');
      return;
    }
    const content = await file.text();
    currentFileName = file.name || 'autoexec.cfg';
    if (fileLabelEl) fileLabelEl.textContent = currentFileName;
    if (textarea) textarea.value = content;
    runAnalysis(content, { fileName: currentFileName, byteLength: file.size });
  }

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) handleFileObject(file);
  });

  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('border-amber-400/60', 'bg-amber-500/[0.04]');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('border-amber-400/60', 'bg-amber-500/[0.04]');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('border-amber-400/60', 'bg-amber-500/[0.04]');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileObject(file);
    });
  }

  loadSampleBtn?.addEventListener('click', () => {
    currentFileName = 'sample_autoexec.cfg';
    if (fileLabelEl) fileLabelEl.textContent = currentFileName;
    if (textarea) textarea.value = SAMPLE_CONFIG_TEXT;
    runAnalysis(SAMPLE_CONFIG_TEXT, { fileName: currentFileName, byteLength: SAMPLE_CONFIG_TEXT.length });
  });

  analyzeBtn?.addEventListener('click', () => {
    const val = textarea?.value ?? '';
    runAnalysis(val, { byteLength: new Blob([val]).size });
  });

  clearBtn?.addEventListener('click', () => {
    if (textarea) textarea.value = '';
    if (fileInput) fileInput.value = '';
    currentFileName = 'autoexec.cfg';
    if (fileLabelEl) fileLabelEl.textContent = currentFileName;
    rawSourceText = '';
    lastAnalysis = null;
    acceptedIds.clear();
    showError(null);
    if (emptyState) emptyState.hidden = false;
    if (resultsWrap) resultsWrap.hidden = true;
  });

  acceptAllBtn?.addEventListener('click', () => {
    if (!lastAnalysis) return;
    lastAnalysis.proposals.forEach((p) => acceptedIds.add(p.id));
    renderProposals(lastAnalysis);
  });

  undoAllBtn?.addEventListener('click', () => {
    if (!lastAnalysis) return;
    acceptedIds.clear();
    renderProposals(lastAnalysis);
  });

  downloadBtn?.addEventListener('click', () => {
    if (!lastAnalysis) return;
    const outText = applyConfigProposals(rawSourceText, lastAnalysis, acceptedIds);
    const baseName = currentFileName.replace(/\.(cfg|txt)$/i, '');
    const outName = acceptedIds.size > 0 ? `${baseName}_reviewed.cfg` : currentFileName;
    downloadCfgFile(outName, outText);
    notify('success', tr('downloadSuccess', {}, 'Config file downloaded!'));
  });

  copyOutBtn?.addEventListener('click', () => {
    if (!lastAnalysis) return;
    const outText = applyConfigProposals(rawSourceText, lastAnalysis, acceptedIds);
    copyPlainText(outText, tr('copiedSuccess', {}, 'Result config copied to clipboard!'));
  });
}
