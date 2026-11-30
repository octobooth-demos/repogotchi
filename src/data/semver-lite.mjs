// Just enough semver to answer "how many majors behind is this dependency?".

const VERSION_RE = /(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/i;

export function parseVersion(text) {
  if (text == null) return null;
  const m = String(text).trim().match(VERSION_RE);
  if (!m) return null;
  const num = (s) => (s == null || /^[x*]$/i.test(s) ? 0 : Number(s));
  return { major: Number(m[1]), minor: num(m[2]), patch: num(m[3]) };
}

// Lower bound of an npm or PEP 440 range. Returns null when the spec does not
// point at a registry version (git URLs, file:, workspace:, tags such as "latest").
export function lowerBound(spec) {
  if (spec == null) return null;
  const s = String(spec).trim();
  if (!s || s === '*' || /^(latest|next|beta|canary)$/i.test(s)) return null;
  if (/^(file:|link:|git|github:|http|workspace:|npm:|portal:)/i.test(s) || s.includes('/')) return null;

  // Take the first alternative of an "a || b" range: its floor is the lowest.
  const first = s.split('||')[0].trim();
  // Split comparator sets ("  >=1.2 <2", ">=1.2,<2").
  const parts = first.split(/[\s,]+/).filter(Boolean);
  let best = null;
  for (const part of parts) {
    const op = part.match(/^(\^|~=|~|>=|<=|==|===|!=|>|<|=)?\s*v?(.*)$/);
    if (!op) continue;
    const [, operator = '', rest] = op;
    if (operator === '<' || operator === '<=' || operator === '!=') continue;
    const v = parseVersion(rest);
    if (v && (!best || compare(v, best) < 0)) best = v;
  }
  if (best) return best;
  // Hyphen ranges like "1.2.3 - 2.0.0" are covered above; anything else:
  return parseVersion(first);
}

export function compare(a, b) {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}

export function majorsBehind(spec, latest) {
  const low = lowerBound(spec);
  const top = parseVersion(latest);
  if (!low || !top) return null;
  // 0.x releases: a minor bump is a breaking bump.
  if (low.major === 0 && top.major === 0) return Math.max(0, top.minor - low.minor) > 0 ? 1 : 0;
  return Math.max(0, top.major - low.major);
}

export const formatVersion = (v) => (v ? `${v.major}.${v.minor}.${v.patch}` : '?');
