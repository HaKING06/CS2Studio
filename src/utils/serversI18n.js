import { SERVERS_I18N_CORE } from './serversI18nCore.js';
import { SERVERS_I18N_DESCRIPTIONS } from './serversI18nDescriptions.js';

export const SERVERS_UI = Object.fromEntries(
  Object.keys(SERVERS_I18N_CORE).map((code) => [
    code,
    {
      ...SERVERS_I18N_CORE[code],
      ...(SERVERS_I18N_DESCRIPTIONS[code] || SERVERS_I18N_DESCRIPTIONS.en),
    },
  ]),
);

export function getServersUi(lang = 'en') {
  return SERVERS_UI[lang] || SERVERS_UI.en;
}

export function fmtServer(template = '', vars = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}
