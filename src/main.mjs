import { mountSprite } from './creature/mascot.mjs';
import { loadZoo } from './data/zoo.mjs';
import { fetchLiveRepo, parseRepoInput, readCache, setToken, RateLimitError, NotFoundError } from './data/github-rest.mjs';
import { assess } from './state/scoring.mjs';
import { t, detectLang, setLang, getLang, onLangChange, formatDate, formatNumber } from './i18n/index.mjs';
import { renderStage } from './ui/stage.mjs';
import { renderZoo, markSelected, keyOf } from './ui/zoo.mjs';
import { stateWords } from './ui/describe.mjs';

const $ = (sel) => document.querySelector(sel);
const stageEl = $('#stage');
const roomsEl = $('#rooms');
const statusEl = $('#status');
const adoptMsg = $('#adopt-msg');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ADOPTED_KEY = 'repogotchi:adopted';

const state = { zoo: null, entries: [], adopted: [], selected: null, creature: null, adoptMsg: null };

// ---------- i18n of static markup ----------
function applyStatic() {
  document.documentElement.lang = getLang();
  document.title = t('meta.title');
  $('meta[name="description"]').setAttribute('content', t('meta.description'));
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const b of document.querySelectorAll('.lang button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === getLang()));
    b.setAttribute('title', b.dataset.lang === getLang() ? '' : t('lang.switch'));
  }
  if (state.adoptMsg) showAdoptMsg(...state.adoptMsg);
  else adoptMsg.textContent = t('adopt.help');
}

function renderSummary() {
  if (!state.zoo) return;
  $('#zoo-summary').textContent = t('zoo.summary', {
    n: formatNumber(state.zoo.repoCount), owner: state.zoo.owner, date: formatDate(state.zoo.generatedAt),
  });
}

// ---------- selection ----------
function entryFor(repo) { return { repo, a: assess(repo) }; }

function select(entry, { fromUser = false, announce = true, updateHash = true } = {}) {
  state.selected = entry;
  stageEl.setAttribute('aria-busy', 'false');
  state.creature = renderStage(stageEl, entry.repo, entry.a);
  markSelected(roomsEl, keyOf(entry.repo));
  if (announce) statusEl.textContent = t('status.selected', { name: entry.repo.name, state: stateWords(entry.a) });
  if (updateHash) history.replaceState(null, '', `#${entry.repo.owner}/${entry.repo.name}`);
  if (fromUser) {
    stopTour();
    if (matchMedia('(max-width: 900px)').matches) stageEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }
}

function rerender() {
  renderZoo(roomsEl, state.entries, state.adopted, select);
  renderSummary();
  if (state.selected) {
    const key = keyOf(state.selected.repo);
    const fresh = [...state.adopted, ...state.entries].find((e) => keyOf(e.repo) === key) ?? state.selected;
    select(fresh, { announce: true, updateHash: false });
  }
}

const findEntry = (key) => [...state.adopted, ...state.entries].find((e) => keyOf(e.repo) === key);

// ---------- adopt ----------
function showAdoptMsg(key, vars = {}, kind = 'info') {
  state.adoptMsg = [key, vars, kind];
  const resolved = { ...vars };
  if (vars.step) resolved.step = t(`adopt.step.${vars.step}`);
  adoptMsg.textContent = t(key, resolved);
  adoptMsg.dataset.kind = kind;
}

function rememberAdopted() {
  try { localStorage.setItem(ADOPTED_KEY, JSON.stringify(state.adopted.map((e) => keyOf(e.repo)).slice(0, 12))); } catch { /* ignore */ }
}

function restoreAdopted() {
  try {
    const keys = JSON.parse(localStorage.getItem(ADOPTED_KEY) ?? '[]');
    for (const key of Array.isArray(keys) ? keys : []) {
      const p = parseRepoInput(key);
      const repo = p && readCache(p.owner, p.name);
      if (repo) state.adopted.push(entryFor(repo));
    }
  } catch { /* ignore */ }
}

let adopting = false;
async function adopt(owner, name) {
  const existing = findEntry(`${owner}/${name}`.toLowerCase());
  if (existing && !existing.repo.live) { select(existing, { fromUser: true }); return; }
  if (adopting) return;
  adopting = true;
  const label = `${owner}/${name}`;
  const form = $('#adopt');
  form.setAttribute('aria-busy', 'true');
  try {
    const { repo, cached } = await fetchLiveRepo(owner, name, {
      onStep: (step) => showAdoptMsg('adopt.loading', { repo: label, step }),
    });
    const entry = entryFor(repo);
    state.adopted = [entry, ...state.adopted.filter((e) => keyOf(e.repo) !== keyOf(repo))];
    rememberAdopted();
    renderZoo(roomsEl, state.entries, state.adopted, select);
    select(entry, { fromUser: true });
    showAdoptMsg(cached ? 'adopt.cached' : 'adopt.done', { repo: `${repo.owner}/${repo.name}` }, 'ok');
  } catch (err) {
    if (err instanceof RateLimitError) {
      const time = err.resetAt ? err.resetAt.toLocaleTimeString(getLang() === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : null;
      showAdoptMsg(time ? 'adopt.rateLimit' : 'adopt.rateLimitNoTime', { time }, 'error');
    } else if (err instanceof NotFoundError) {
      showAdoptMsg('adopt.notFound', { repo: label }, 'error');
    } else {
      showAdoptMsg('adopt.failed', { repo: label, msg: err?.name === 'AbortError' ? 'timeout' : (err?.message ?? 'error') }, 'error');
    }
  } finally {
    adopting = false;
    form.removeAttribute('aria-busy');
  }
}

$('#adopt').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const input = $('#adopt-input');
  const parsed = parseRepoInput(input.value);
  if (!parsed) {
    input.setAttribute('aria-invalid', 'true');
    showAdoptMsg('adopt.invalid', {}, 'error');
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  adopt(parsed.owner, parsed.name);
});
$('#token-input').addEventListener('input', (ev) => setToken(ev.target.value));

// ---------- hash deep links: #owner/name ----------
function fromHash({ initial = false } = {}) {
  let raw = '';
  try { raw = decodeURIComponent(location.hash.slice(1)); } catch { return false; }
  const parsed = parseRepoInput(raw);
  if (!parsed) return false;
  const hit = findEntry(`${parsed.owner}/${parsed.name}`.toLowerCase());
  if (hit) { select(hit, { fromUser: !initial, updateHash: false }); return true; }
  $('#adopt-input').value = `${parsed.owner}/${parsed.name}`;
  adopt(parsed.owner, parsed.name);
  return false;
}
addEventListener('hashchange', () => fromHash());

// ---------- life: pointer-follow head turn and eye glances ----------
let pointer = null;
const stageCol = $('.stage-col');
stageCol.addEventListener('pointermove', (ev) => {
  if (reduceMotion.matches || !state.creature) return;
  const box = state.creature.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  pointer = { x: clamp((ev.clientX - cx) / (box.width * 0.9)), y: clamp((ev.clientY - cy) / (box.height * 0.9)) };
  look(pointer.x, pointer.y, pointer.x, pointer.y);
});
stageCol.addEventListener('pointerleave', () => { pointer = null; look(0, 0, 0, 0); });

function look(tx, ty, gx, gy) {
  const s = state.creature?.style;
  if (!s) return;
  s.setProperty('--tx', tx.toFixed(3));
  s.setProperty('--ty', ty.toFixed(3));
  s.setProperty('--gx', gx.toFixed(3));
  s.setProperty('--gy', gy.toFixed(3));
}

function glance() {
  if (!reduceMotion.matches && !pointer && !document.hidden && state.selected && !state.selected.a.special) {
    const r = () => (Math.random() * 2 - 1);
    const sleepy = state.selected.a.pose === 'starving';
    const gx = sleepy ? 0 : r() * 0.9;
    const gy = sleepy ? 0 : r() * 0.6;
    look(gx * 0.35, gy * 0.2, gx, gy);
  }
  setTimeout(glance, 1800 + Math.random() * 2600);
}

// ---------- attract tour: after a quiet spell, show off a few residents ----------
const TOUR_IDLE_MS = 45000;
const TOUR_STEP_MS = 9000;
let idleTimer = 0;
let tourTimer = 0;
let tourIndex = 0;

function tourList() {
  const byRoom = new Map();
  for (const e of state.entries) {
    const room = e.a.special ?? (e.a.smiling ? 'lounge' : e.a.pose);
    if (!byRoom.has(room)) byRoom.set(room, e);
  }
  return [...byRoom.values()];
}
function stopTour() {
  clearInterval(tourTimer);
  tourTimer = 0;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(startTour, TOUR_IDLE_MS);
}
function startTour() {
  if (reduceMotion.matches || document.activeElement?.matches('input')) { stopTour(); return; }
  const list = tourList();
  if (list.length < 2) return;
  tourTimer = setInterval(() => {
    tourIndex = (tourIndex + 1) % list.length;
    select(list[tourIndex], { announce: false, updateHash: false });
  }, TOUR_STEP_MS);
}
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, stopTour, { passive: true });

// ---------- language ----------
for (const b of document.querySelectorAll('.lang button')) {
  b.addEventListener('click', () => setLang(b.dataset.lang));
}
onLangChange(() => { applyStatic(); rerender(); });

// ---------- boot ----------
async function boot() {
  setLang(detectLang(), { persist: false });
  applyStatic();
  mountSprite();
  restoreAdopted();
  try {
    state.zoo = await loadZoo('./data/zoo.json');
  } catch (err) {
    stageEl.setAttribute('aria-busy', 'false');
    stageEl.replaceChildren();
    const p = document.createElement('p');
    p.className = 'stage-loading is-error';
    p.textContent = t('stage.error', { msg: err.message });
    stageEl.append(p);
    return;
  }
  state.entries = state.zoo.repos.map(entryFor);
  renderZoo(roomsEl, state.entries, state.adopted, select);
  renderSummary();
  if (!fromHash({ initial: true })) {
    const best = [...state.entries].sort((x, y) => (y.a.score ?? 0) - (x.a.score ?? 0))[0];
    if (best && !state.selected) select(best, { updateHash: false });
  }
  glance();
  stopTour();
}
boot();
