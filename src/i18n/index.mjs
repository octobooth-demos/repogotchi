import en from './en.mjs';
import fr from './fr.mjs';

export const DICTS = { en, fr };
export const LANGS = Object.keys(DICTS);
const KEY = 'repogotchi:lang';

let lang = 'en';
const listeners = new Set();

export function detectLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) return saved;
  } catch { /* storage blocked */ }
  const nav = (globalThis.navigator?.languages ?? [globalThis.navigator?.language ?? 'en']);
  return nav.some((l) => String(l).toLowerCase().startsWith('fr')) ? 'fr' : 'en';
}

export const getLang = () => lang;

export function setLang(next, { persist = true } = {}) {
  if (!LANGS.includes(next)) return;
  lang = next;
  if (persist) { try { localStorage.setItem(KEY, next); } catch { /* ignore */ } }
  for (const fn of listeners) fn(lang);
}

export const onLangChange = (fn) => listeners.add(fn);

export function t(key, vars = {}) {
  const str = DICTS[lang][key] ?? DICTS.en[key] ?? key;
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

export function daysAgo(n) {
  const d = Math.max(0, Math.round(Number(n) || 0));
  if (d === 0) return t('ago.today');
  if (d === 1) return t('ago.one');
  return t('ago.many', { n: formatNumber(d) });
}

export function formatDate(iso) {
  if (!iso) return '?';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '?';
  return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const formatNumber = (n) => Number(n ?? 0).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');
