// The Repogotchi mascot: a layered SVG redrawing of the Copilot helmet-head
// character. Shared gradients/shapes live in one sprite; each creature is a
// light tree of <use> references plus the props its state needs.
//
// Only internal constants and numbers are ever interpolated into markup here.
// GitHub-derived strings are applied afterwards with setAttribute/textContent.

const NS = 'http://www.w3.org/2000/svg';

export const STRAPS = ['#29d3e8', '#ff7aa8', '#ffc94a', '#5fe0a8', '#ff9a5c'];
export const ACCESSORIES = ['none', 'antenna', 'sprout', 'bow', 'propeller', 'star', 'flower'];

// FNV-1a 32-bit.
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function variationFor(name) {
  const h = hashString(String(name).toLowerCase());
  const pick = (shift, n) => (h >>> shift) % n;
  return {
    hue: ((h % 45) - 22),                   // stays inside the lavender / electric-blue family
    strap: STRAPS[pick(6, STRAPS.length)],
    accessory: ACCESSORIES[pick(11, ACCESSORIES.length)],
    tilt: (pick(16, 9) - 4) * 1.2,          // goggle tilt in degrees
    ear: 0.9 + pick(20, 5) * 0.05,          // ear pod scale
    langHue: pick(24, 360),
  };
}

const SHELL = 'M120 38C170 38 204 68 206 116C208 160 178 192 120 192C62 192 32 160 34 116C36 68 70 38 120 38Z';
const VISOR = 'M86 94H154Q178 94 178 117V145Q178 172 152 172H88Q62 172 62 145V117Q62 94 86 94Z';
const EGG = 'M120 40C160 40 190 102 190 142C190 178 160 200 120 200C80 200 50 178 50 142C50 102 80 40 120 40Z';
const HEART = 'M0 4C-4 -2 -12 0 -12 6C-12 12 -4 16 0 20C4 16 12 12 12 6C12 0 4 -2 0 4Z';

const SPRITE = `
<svg xmlns="${NS}" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="rg-g-shell" x1="0.15" y1="0.05" x2="0.85" y2="1">
    <stop offset="0" stop-color="#d0b6ff"/>
    <stop offset="0.3" stop-color="#9283ff"/>
    <stop offset="0.65" stop-color="#3f5cff"/>
    <stop offset="1" stop-color="#1a72ff"/>
  </linearGradient>
  <radialGradient id="rg-g-shell-shade" cx="0.5" cy="0.35" r="0.75">
    <stop offset="0.55" stop-color="#1a1f8f" stop-opacity="0"/>
    <stop offset="1" stop-color="#14157a" stop-opacity="0.45"/>
  </radialGradient>
  <linearGradient id="rg-g-rim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#b7a6ff"/>
    <stop offset="0.5" stop-color="#6f8dff"/>
    <stop offset="1" stop-color="#5fd6ff"/>
  </linearGradient>
  <linearGradient id="rg-g-visor" x1="0" y1="0" x2="0.3" y2="1">
    <stop offset="0" stop-color="#0b1aa8"/>
    <stop offset="0.6" stop-color="#071070"/>
    <stop offset="1" stop-color="#050a4d"/>
  </linearGradient>
  <linearGradient id="rg-g-visor-inner" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0.55"/>
    <stop offset="0.28" stop-color="#000" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="rg-g-goggle" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8ff0ff"/>
    <stop offset="0.45" stop-color="#4d8bff"/>
    <stop offset="1" stop-color="#2a4dff"/>
  </linearGradient>
  <radialGradient id="rg-g-lens" cx="0.35" cy="0.3" r="0.8">
    <stop offset="0" stop-color="#2a3dff"/>
    <stop offset="0.7" stop-color="#0d1db8"/>
    <stop offset="1" stop-color="#08127a"/>
  </radialGradient>
  <radialGradient id="rg-g-ear" cx="0.4" cy="0.35" r="0.8">
    <stop offset="0" stop-color="#e3b6ff"/>
    <stop offset="0.5" stop-color="#9b78ff"/>
    <stop offset="1" stop-color="#3b52ff"/>
  </radialGradient>
  <radialGradient id="rg-g-glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#e9feff"/>
    <stop offset="0.45" stop-color="#5ef0ff"/>
    <stop offset="1" stop-color="#2bb8ff" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="rg-g-spec" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff" stop-opacity="0.85"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="rg-g-egg" x1="0.2" y1="0" x2="0.8" y2="1">
    <stop offset="0" stop-color="#f1e6ff"/>
    <stop offset="0.55" stop-color="#c3b2ff"/>
    <stop offset="1" stop-color="#7e8dff"/>
  </linearGradient>
  <pattern id="rg-p-scan" width="4" height="3.2" patternUnits="userSpaceOnUse">
    <rect width="4" height="1.9" fill="#fff"/>
  </pattern>
  <mask id="rg-m-scan" maskUnits="userSpaceOnUse" x="40" y="80" width="160" height="110">
    <rect x="40" y="80" width="160" height="110" fill="url(#rg-p-scan)"/>
  </mask>
  <clipPath id="rg-c-shell"><path d="${SHELL}"/></clipPath>
  <clipPath id="rg-c-visor"><path d="${VISOR}"/></clipPath>
  <mask id="rg-m-grime" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
    <path d="${SHELL}" fill="#fff"/>
    <path d="${VISOR}" fill="#000" stroke="#000" stroke-width="12" stroke-linejoin="round"/>
  </mask>
  <filter id="rg-f-glow" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="2.2" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="rg-f-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>

  <symbol id="rg-s-ear" viewBox="-20 -28 40 56" overflow="visible">
    <ellipse rx="18" ry="27" fill="url(#rg-g-ear)"/>
    <ellipse rx="10" ry="16" fill="#7d66ff" opacity="0.55"/>
    <ellipse cx="-3" cy="-5" rx="6" ry="9" fill="#fff" opacity="0.28"/>
  </symbol>
  <symbol id="rg-s-shell" viewBox="0 0 240 240" overflow="visible">
    <path d="${SHELL}" fill="url(#rg-g-shell)"/>
    <path d="${SHELL}" fill="url(#rg-g-shell-shade)"/>
    <path d="M44 150C60 182 92 190 120 190C150 190 182 180 198 148" fill="none" stroke="#7ff0ff" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
    <ellipse cx="82" cy="66" rx="30" ry="15" transform="rotate(-28 82 66)" fill="url(#rg-g-spec)" opacity="0.8"/>
  </symbol>
  <symbol id="rg-s-visor" viewBox="0 0 240 240" overflow="visible">
    <path d="${VISOR}" fill="none" stroke="url(#rg-g-rim)" stroke-width="9" stroke-linejoin="round"/>
    <path d="${VISOR}" fill="url(#rg-g-visor)"/>
    <path d="${VISOR}" fill="url(#rg-g-visor-inner)"/>
    <path d="M70 118Q72 101 90 100H118" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.22"/>
  </symbol>
  <symbol id="rg-s-goggle" viewBox="-28 -24 56 48" overflow="visible">
    <rect x="-24" y="-20" width="48" height="40" rx="15" fill="url(#rg-g-lens)" stroke="url(#rg-g-goggle)" stroke-width="7.5"/>
    <rect x="-24" y="-20" width="48" height="40" rx="15" fill="none" stroke="#fff" stroke-width="1.4" opacity="0.45"/>
    <path d="M-14 -8Q-12 -13 -5 -13" fill="none" stroke="#bff6ff" stroke-width="3.2" stroke-linecap="round" opacity="0.75"/>
  </symbol>
  <symbol id="rg-s-arch" viewBox="-7 -15 14 30" overflow="visible">
    <path d="M-6 14V-9A6 6 0 0 1 6 -9V14Z" fill="#7cf4ff"/>
  </symbol>
  <symbol id="rg-s-heart" viewBox="-13 -2 26 23" overflow="visible">
    <path d="${HEART}"/>
  </symbol>
</defs>
</svg>`;

export function mountSprite(doc = document) {
  if (doc.getElementById('rg-sprite')) return;
  const svg = new DOMParser().parseFromString(SPRITE, 'image/svg+xml').documentElement;
  svg.id = 'rg-sprite';
  doc.body.prepend(doc.importNode(svg, true));
}

function eyesFor(a) {
  if (a.special === 'archived') return 'off';
  if (a.joy === 'very-happy') return 'heart';
  if (a.joy === 'happy') return 'happy';
  if (a.pose === 'sick') return 'spiral';
  if (a.pose === 'starving') return 'sleepy';
  if (a.pose === 'hungry') return 'small';
  return 'normal';
}

const EYE_X = [104, 136];
const EYES = {
  normal: () => EYE_X.map((x) => `<use href="#rg-s-arch" x="${x - 7}" y="116" width="14" height="30"/>`).join(''),
  small: () => EYE_X.map((x) => `<use href="#rg-s-arch" x="${x - 5}" y="126" width="10" height="21"/>`).join(''),
  happy: () => EYE_X.map((x) => `<path d="M${x - 8} 140L${x} 128L${x + 8} 140" fill="none" stroke="#7cf4ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join(''),
  heart: () => EYE_X.map((x) => `<use href="#rg-s-heart" x="${x - 10}" y="124" width="20" height="18" fill="#ff8cc6"/>`).join(''),
  spiral: () => EYE_X.map((x) => `<path d="M${x} 134m-1.5 0a1.5 1.5 0 1 1 3 0a3.5 3.5 0 1 1 -7 0a5.8 5.8 0 1 1 11.6 0" fill="none" stroke="#8cf7c8" stroke-width="2.6" stroke-linecap="round"/>`).join(''),
  sleepy: () => EYE_X.map((x) => `<path d="M${x - 7} 136Q${x} 141 ${x + 7} 136" fill="none" stroke="#7cf4ff" stroke-width="4" stroke-linecap="round"/>`).join(''),
  off: () => '',
};

const ACCESSORY = {
  none: '',
  antenna: '<g class="acc-antenna"><path d="M120 40V18" stroke="#7d8bff" stroke-width="4" stroke-linecap="round"/><circle cx="120" cy="15" r="6.5" fill="url(#rg-g-glow)" filter="url(#rg-f-glow)"/></g>',
  sprout: '<g class="acc-sprout"><path d="M120 40Q120 28 121 22" stroke="#3aa76d" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M121 25Q108 14 100 22Q110 30 121 25Z" fill="#5fe0a8"/><path d="M121 23Q132 10 142 17Q133 27 121 23Z" fill="#46cc8f"/></g>',
  bow: '<g class="acc-bow" transform="translate(170 52) rotate(18)"><path d="M0 0L-14 -9V9Z" fill="#ff7aa8"/><path d="M0 0L14 -9V9Z" fill="#ff7aa8"/><circle r="4.5" fill="#ff4f8e"/></g>',
  propeller: '<g class="acc-propeller"><path d="M106 42Q120 26 134 42Z" fill="#ffc94a"/><path d="M120 30V22" stroke="#6e5cff" stroke-width="3"/><g class="spin"><ellipse cx="108" cy="21" rx="12" ry="3.4" fill="#ff7aa8"/><ellipse cx="132" cy="21" rx="12" ry="3.4" fill="#29d3e8"/></g></g>',
  star: '<path class="acc-star" d="M186 150l3.5 7 7.7 1.1-5.6 5.4 1.3 7.7-6.9-3.6-6.9 3.6 1.3-7.7-5.6-5.4 7.7-1.1z" fill="#ffd45e" stroke="#fff" stroke-width="1.5"/>',
  flower: '<g class="acc-flower" transform="translate(212 92)"><circle r="5" cx="0" cy="-6" fill="#fff"/><circle r="5" cx="6" cy="0" fill="#fff"/><circle r="5" cx="0" cy="6" fill="#fff"/><circle r="5" cx="-6" cy="0" fill="#fff"/><circle r="4" fill="#ffc94a"/></g>',
};

function propsFor(a, stage, issuesCount) {
  const out = [];
  const n = a.needs;
  if (a.special === 'archived') {
    out.push('<g class="p-lock" transform="translate(22 178)"><rect x="-13" y="-4" width="26" height="22" rx="5" fill="#8d93c7"/><path d="M-8 -4V-11A8 8 0 0 1 8 -11V-4" fill="none" stroke="#8d93c7" stroke-width="4.5"/><circle cy="6" r="3" fill="#fff"/></g>');
    out.push('<g class="p-zz"><text x="188" y="52">z</text><text x="202" y="34" class="big">Z</text></g>');
    return out.join('');
  }
  if (n.hunger === 'starving') {
    out.push('<g class="p-battery" transform="translate(14 22)"><rect width="34" height="17" rx="4" fill="#fff" stroke="#5f63b8" stroke-width="2.4"/><rect x="34" y="5" width="4" height="7" rx="1.5" fill="#5f63b8"/><rect class="charge" x="4" y="4" width="7" height="9" rx="1.5" fill="#ff9a5c"/></g>');
    out.push('<g class="p-zz"><text x="186" y="56">z</text><text x="200" y="38" class="big">Z</text></g>');
  } else if (n.hunger === 'hungry' || (stage && n.hunger === 'peckish')) {
    out.push(`<g class="p-thought${n.hunger === 'peckish' ? ' faint' : ''}"><circle cx="188" cy="52" r="3.5"/><circle cx="198" cy="40" r="5.5"/><rect x="186" y="-8" width="60" height="40" rx="20"/><g class="commit"><path d="M196 12H236" stroke="#8d93c7" stroke-width="2.4"/><circle cx="205" cy="12" r="5" fill="#fff" stroke="#6e5cff" stroke-width="2.6"/></g><path class="bowl" d="M216 14H236Q235 26 226 26Q217 26 216 14Z" fill="#ffc94a" stroke="#d7962a" stroke-width="1.6"/></g>`);
  }
  if (n.sick === 'sick' || n.sick === 'very-sick') {
    out.push('<path class="p-tint" d="' + SHELL + '"/>');
    out.push('<g class="p-flush"><ellipse cx="82" cy="160" rx="11" ry="6"/><ellipse cx="158" cy="160" rx="11" ry="6"/></g>');
    if (stage) {
      out.push('<g class="p-thermo" transform="translate(160 168) rotate(32)"><rect x="-4" y="-2" width="8" height="34" rx="4" fill="#fff" stroke="#9aa0d4" stroke-width="1.6"/><rect x="-1.6" y="10" width="3.2" height="20" rx="1.6" fill="#ff6b8b"/><circle cy="32" r="6" fill="#ff6b8b"/></g>');
      const count = n.sick === 'very-sick' ? 3 : 2;
      const spots = [[18, 200], [44, 214], [2, 176]];
      for (let i = 0; i < count; i++) {
        out.push(`<g class="p-pkg" style="--i:${i}" transform="translate(${spots[i][0]} ${spots[i][1]})"><rect x="-11" y="-10" width="22" height="20" rx="4" fill="#efe3c8" stroke="#b9945a" stroke-width="1.5"/><text y="4.5" text-anchor="middle">v↓</text></g>`);
      }
    }
  }
  if (n.dirty === 'dirty' || n.dirty === 'filthy') {
    const spots = n.dirty === 'filthy'
      ? [[50, 150, 14, 10], [192, 140, 10, 8], [118, 184, 18, 6], [46, 104, 8, 7], [182, 178, 10, 5]]
      : [[50, 152, 12, 8], [192, 146, 9, 7], [120, 185, 13, 5]];
    out.push(`<g class="p-grime" mask="url(#rg-m-grime)">${spots.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}</g>`);
    if (stage) {
      out.push('<g class="p-smell"><path d="M28 70q-6 -8 0 -16t0 -16"/><path d="M212 74q6 -8 0 -16t0 -16"/><path d="M42 50q-5 -7 0 -14t0 -14"/></g>');
      const flies = n.dirty === 'filthy' ? 3 : 2;
      for (let i = 0; i < flies; i++) {
        out.push(`<g class="p-fly" style="--i:${i}"><g class="fly-body"><ellipse rx="3" ry="2.4" fill="#2c2f5a"/><ellipse cx="-1.5" cy="-3" rx="2.8" ry="1.8" fill="#fff" opacity="0.85"/><ellipse cx="1.8" cy="-3" rx="2.8" ry="1.8" fill="#fff" opacity="0.85"/></g></g>`);
      }
    }
  }
  if (a.joy === 'curious') {
    out.push('<path class="p-spark" d="M196 70l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd45e"/>');
  }
  if (a.joy === 'happy' || a.joy === 'very-happy') {
    const hearts = a.joy === 'very-happy' ? 4 : 2;
    const spots = [[30, 80], [206, 96], [46, 40], [196, 30]];
    for (let i = 0; i < hearts; i++) {
      const [x, y] = spots[i];
      out.push(`<use class="p-heart" style="--i:${i}" href="#rg-s-heart" x="${x - 9}" y="${y - 8}" width="18" height="16" fill="#ff6fae"/>`);
    }
  }
  if (a.joy === 'very-happy') {
    const dots = Array.from({ length: 9 }, (_, i) => {
      const ang = (i / 9) * Math.PI * 2;
      return `<path d="M${(120 + Math.cos(ang) * 52).toFixed(1)} ${(14 + Math.sin(ang) * 9).toFixed(1)}m0 -5l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6z"/>`;
    }).join('');
    out.push(`<g class="p-halo">${dots}</g>`);
    if (stage) {
      const colors = ['#ff6fae', '#ffd45e', '#5fe0a8', '#29d3e8', '#9a86ff'];
      const bits = Array.from({ length: 14 }, (_, i) => `<rect class="p-confetti" style="--i:${i}" x="${(i * 37) % 260 - 10}" y="-24" width="6" height="10" rx="1.5" fill="${colors[i % colors.length]}"/>`).join('');
      out.push(`<g class="p-confetti-wrap">${bits}</g>`);
    }
  }
  void issuesCount;
  return out.join('');
}

function eggMarkup(v) {
  return `
  <g class="rg-bob"><g class="rg-head rg-egg">
    <path d="${EGG}" fill="url(#rg-g-egg)"/>
    <path d="${EGG}" fill="url(#rg-g-shell-shade)" opacity="0.6"/>
    <ellipse cx="94" cy="86" rx="14" ry="24" transform="rotate(-20 94 86)" fill="url(#rg-g-spec)"/>
    <path d="M70 132L86 122L98 136L112 124L126 138L140 124L154 136L170 126" fill="none" stroke="#6e5cff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="rotate(${v.tilt} 120 70)">
      <use href="#rg-s-goggle" x="68" y="54" width="48" height="40"/>
      <use href="#rg-s-goggle" x="124" y="54" width="48" height="40"/>
    </g>
  </g></g>`;
}

// a: assessment from scoring.assess(). opts.stage: full prop set.
export function createCreature(repo, a, { stage = false } = {}) {
  const v = variationFor(repo.name);
  const eyes = eyesFor(a);
  const classes = [
    'rg',
    stage ? 'rg--stage' : 'rg--pod',
    `pose-${a.pose}`,
    `joy-${a.joy}`,
    `hunger-${a.needs.hunger}`,
    `sick-${a.needs.sick}`,
    `dirty-${a.needs.dirty}`,
    a.special ? `special-${a.special}` : '',
    `eyes-${eyes}`,
  ].filter(Boolean).join(' ');

  const head = a.special === 'egg' ? eggMarkup(v) : `
  <g class="rg-bob"><g class="rg-head">
    <g class="rg-ears">
      <use href="#rg-s-ear" x="${34 - 20 * v.ear}" y="${122 - 28 * v.ear}" width="${40 * v.ear}" height="${56 * v.ear}"/>
      <use href="#rg-s-ear" x="${206 - 20 * v.ear}" y="${122 - 28 * v.ear}" width="${40 * v.ear}" height="${56 * v.ear}" transform="rotate(180 206 122)"/>
      <circle class="rg-lang" cx="214" cy="122" r="5.5" stroke="#fff" stroke-width="2"/>
    </g>
    <path class="rg-strap" d="M37 104Q44 70 74 66M203 104Q196 70 166 66" fill="none" stroke="${v.strap}" stroke-width="7" stroke-linecap="round"/>
    <use href="#rg-s-shell" width="240" height="240"/>
    <g class="rg-face">
      <use href="#rg-s-visor" width="240" height="240"/>
      <g clip-path="url(#rg-c-visor)">
        <g class="rg-eyes" filter="url(#rg-f-glow)"><g class="rg-blink" mask="url(#rg-m-scan)">${EYES[eyes]()}</g></g>
      </g>
      <ellipse class="rg-port" cx="120" cy="188" rx="16" ry="4.5" fill="url(#rg-g-glow)" filter="url(#rg-f-glow)"/>
    </g>
    <g class="rg-goggles" transform="rotate(${v.tilt} 120 70)">
      <rect x="110" y="58" width="20" height="9" rx="4" fill="#5a78ff"/>
      <use href="#rg-s-goggle" x="50" y="30" width="72" height="62"/>
      <use href="#rg-s-goggle" x="118" y="30" width="72" height="62"/>
    </g>
    ${ACCESSORY[v.accessory]}
  </g></g>`;

  const markup = `<svg xmlns="${NS}" viewBox="-24 -30 288 262" class="${classes}" style="--hue:${v.hue}deg" aria-hidden="true" focusable="false">
    <ellipse class="rg-shadow" cx="120" cy="214" rx="74" ry="9"/>
    ${head}
    <g class="rg-props">${a.special === 'egg' ? '' : propsFor(a, stage)}</g>
  </svg>`;
  const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  const el = document.importNode(svg, true);
  const lang = el.querySelector('.rg-lang');
  if (lang) {
    const color = /^#[0-9a-f]{3,8}$/i.test(repo.languageColor ?? '') ? repo.languageColor : `hsl(${v.langHue} 70% 60%)`;
    lang.setAttribute('fill', color);
  }
  return el;
}
