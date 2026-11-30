// Tiny DOM helpers. Text always goes through textContent; attributes through
// setAttribute. Nothing here ever parses strings as HTML.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// Only ever link to github.com over https.
export function safeGithubUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'github.com' ? u.href : null;
  } catch { return null; }
}

export function link(url, attrs, ...children) {
  const href = safeGithubUrl(url);
  if (!href) return h('span', { ...attrs, class: `${attrs?.class ?? ''} is-disabled` }, ...children);
  return h('a', { ...attrs, href, target: '_blank', rel: 'noopener noreferrer' }, ...children);
}

const SVG = 'http://www.w3.org/2000/svg';
const ICONS = {
  hunger: ['M4 11h16a8 8 0 0 1-16 0Z', 'M9 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4'],
  sick: ['M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7Z'],
  dirty: ['M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12Z'],
  joy: ['M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.6A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z'],
  fork: ['M7 4v5a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V4M12 12v8'],
  unknown: ['M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4', 'M12 18h.01'],
  partial: ['M12 3a9 9 0 1 0 0 18Z', 'M12 3a9 9 0 0 1 0 18'],
  live: ['M12 4v4M12 16v4M4 12h4M16 12h4', 'M12 9a3 3 0 1 1 0 6a3 3 0 0 1 0-6Z'],
  lock: ['M6 11h12v9H6Z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  egg: ['M12 3c4 0 7 6 7 10.5A7 7 0 0 1 5 13.5C5 9 8 3 12 3Z'],
  zz: ['M5 7h6l-6 7h6M13 11h6l-6 7h6'],
  play: ['M12 4l2.2 5.2 5.8.5-4.4 3.8 1.3 5.6L12 16.2 7.1 19.1l1.3-5.6L4 9.7l5.8-.5Z'],
  commit: ['M3 12h5M16 12h5', 'M12 8a4 4 0 1 1 0 8a4 4 0 0 1 0-8Z'],
  copilot: ['M5 9a7 6 0 0 1 14 0v4a7 6 0 0 1-14 0Z', 'M9 11v2M15 11v2'],
  external: ['M14 4h6v6M20 4l-9 9', 'M18 14v5H5V6h5'],
  key: ['M14 10a4 4 0 1 1-1.2-2.8L21 15v3h-3v-2h-2v-2Z'],
  pin: ['M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Z', 'M12 8a2 2 0 1 1 0 4a2 2 0 0 1 0-4Z'],
};
const FILLED = new Set(['hunger', 'sick', 'dirty', 'joy', 'egg', 'play']);

export function icon(name, cls = '') {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `ic ic-${name} ${cls}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [i, d] of (ICONS[name] ?? ICONS.unknown).entries()) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    const filled = FILLED.has(name) && i === 0;
    p.setAttribute('fill', filled ? 'currentColor' : 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', filled ? '1.2' : '2');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.append(p);
  }
  return svg;
}
