// Latest-version lookups against npm (deps.dev fallback) and PyPI.
// Never throws: a dependency that cannot be checked is marked "unknown".
import { majorsBehind } from './semver-lite.mjs';

export async function fetchWithTimeout(url, { timeoutMs = 10000, fetchImpl = globalThis.fetch, ...init } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Read a (possibly huge) response body only until `re` matches.
export async function streamMatch(res, re, maxBytes = 4_000_000) {
  if (!res.body?.getReader) {
    const m = (await res.text()).match(re);
    return m ? m[1] : null;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let read = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      read += value.byteLength;
      buf += decoder.decode(value, { stream: true });
      const m = buf.match(re);
      if (m) return m[1];
      if (read > maxBytes) break;
      buf = buf.slice(-400);
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  return null;
}

const npmPath = (name) => name.replace('/', '%2F');

async function npmLatest(name, opts) {
  try {
    const res = await fetchWithTimeout(`https://registry.npmjs.org/${npmPath(name)}/latest`, opts);
    if (res.ok) {
      const json = await res.json();
      if (json?.version) return json.version;
    }
  } catch { /* fall through to deps.dev */ }
  const res = await fetchWithTimeout(
    `https://api.deps.dev/v3/systems/npm/packages/${encodeURIComponent(name)}`,
    opts,
  );
  if (!res.ok) return null;
  return streamMatch(res, /"version":"([^"]+)"\},"publishedAt":"[^"]*","isDefault":true/);
}

async function pypiLatest(name, opts) {
  const res = await fetchWithTimeout(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`, opts);
  if (!res.ok) return null;
  return streamMatch(res, /"version":\s*"([^"]+)"/);
}

const cache = new Map();

export function latestVersion(ecosystem, name, opts = {}) {
  const key = `${ecosystem}:${name}`;
  if (!cache.has(key)) {
    const lookup = ecosystem === 'npm' ? npmLatest : pypiLatest;
    cache.set(key, lookup(name, opts).catch(() => null));
  }
  return cache.get(key);
}

async function pool(items, size, worker) {
  const out = new Array(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await worker(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, run));
  return out;
}

// deps: [{ name, spec, ecosystem, manifest }]
export async function checkDeps(deps, { concurrency = 6, limit = 200, ...opts } = {}) {
  const list = deps.slice(0, limit);
  const checked = await pool(list, concurrency, async (d) => {
    const latest = await latestVersion(d.ecosystem, d.name, opts);
    const behind = latest ? majorsBehind(d.spec, latest) : null;
    return {
      name: d.name,
      ecosystem: d.ecosystem,
      manifest: d.manifest,
      spec: d.spec,
      latest,
      majorsBehind: behind,
      status: behind == null ? 'unknown' : behind > 0 ? 'outdated' : 'ok',
    };
  });
  return summarizeDeps(checked, deps.length - list.length);
}

export function summarizeDeps(checked, skipped = 0) {
  const outdated = checked.filter((d) => d.status === 'outdated')
    .sort((a, b) => b.majorsBehind - a.majorsBehind);
  const unknown = checked.filter((d) => d.status === 'unknown').length + skipped;
  const known = checked.length - (unknown - skipped);
  return {
    total: checked.length + skipped,
    majorBehind: known > 0 ? outdated.length : null,
    unknown,
    outdated: outdated.slice(0, 12),
  };
}
