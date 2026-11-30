import { createCreature } from '../creature/mascot.mjs';
import { ROOM_ORDER, roomFor } from '../state/scoring.mjs';
import { t } from '../i18n/index.mjs';
import { h, icon } from './dom.mjs';
import { stateWords, hasProblem } from './describe.mjs';

const ROOM_ICON = {
  adopted: 'pin', lounge: 'joy', garden: 'play', sickbay: 'sick', bath: 'dirty',
  snack: 'hunger', nap: 'zz', hibernation: 'lock', nursery: 'egg',
};

let observer = null;
function watch(el) {
  if (!('IntersectionObserver' in window)) return;
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('is-offscreen', !e.isIntersecting);
  }, { rootMargin: '80px' });
  observer.observe(el);
}

const keyOf = (repo) => `${repo.owner}/${repo.name}`.toLowerCase();

function pod(entry, onSelect, index) {
  const { repo, a } = entry;
  const marks = [];
  if (a.smiling) marks.push('joy');
  for (const need of ['sick', 'dirty', 'hunger']) if (hasProblem(a, need)) marks.push(need);
  if (a.unknown.length && !a.special) marks.push('unknown');
  const svg = createCreature(repo, a);
  svg.style.setProperty('--delay', String((index * 0.37) % 5));
  const btn = h('button', {
    type: 'button',
    class: 'pod',
    title: repo.name,
    'data-key': keyOf(repo),
    'aria-pressed': 'false',
    'aria-label': t('pod.select', { name: repo.name, state: stateWords(a) }),
    onclick: () => onSelect(entry, { fromUser: true }),
  },
  h('span', { class: 'pod-floor', 'aria-hidden': 'true' }),
  h('span', { class: 'pod-art' }, svg),
  h('span', { class: 'pod-name', 'aria-hidden': 'true', text: repo.name }),
  h('span', { class: 'pod-marks', 'aria-hidden': 'true' }, marks.slice(0, 3).map((m) => icon(m, `mark mark--${m}`))));
  const li = h('li', {}, btn);
  watch(li);
  return li;
}

function room(id, entries, onSelect, offset) {
  return h('section', { class: `room room--${id}`, 'aria-labelledby': `room-${id}` },
    h('header', { class: 'room-head' },
      h('h3', { id: `room-${id}` }, icon(ROOM_ICON[id]), h('span', { text: t(id === 'adopted' ? 'zoo.adopted' : `room.${id}`) }),
        h('span', { class: 'room-count', text: String(entries.length) })),
      h('p', { text: t(id === 'adopted' ? 'zoo.adopted.desc' : `room.${id}.desc`) })),
    h('ul', { class: 'pods' }, entries.map((e, i) => pod(e, onSelect, offset + i))));
}

// entries: [{ repo, a }]. adopted: live entries shown first.
export function renderZoo(root, entries, adopted, onSelect) {
  observer?.disconnect();
  observer = null;
  const groups = Object.fromEntries(ROOM_ORDER.map((r) => [r, []]));
  for (const e of entries) groups[roomFor(e.a)].push(e);
  for (const list of Object.values(groups)) list.sort((x, y) => (y.a.score ?? 0) - (x.a.score ?? 0) || x.repo.name.localeCompare(y.repo.name));
  const sections = [];
  let offset = 0;
  if (adopted.length) { sections.push(room('adopted', adopted, onSelect, offset)); offset += adopted.length; }
  for (const id of ROOM_ORDER) {
    if (!groups[id].length) continue;
    sections.push(room(id, groups[id], onSelect, offset));
    offset += groups[id].length;
  }
  root.replaceChildren(...sections);
}

export function markSelected(root, key) {
  for (const b of root.querySelectorAll('.pod')) {
    b.setAttribute('aria-pressed', String(b.dataset.key === key));
  }
}

export { keyOf };
