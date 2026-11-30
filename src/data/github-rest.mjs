// Live "adopt a repo": unauthenticated GitHub REST from the browser, one
// request at a time, cached in localStorage. The optional token lives in memory only.
import { CONFIG } from '../config.mjs';
import { classifyManifests, copilotFilesFrom, parseManifest, COPILOT_PROBE_PATHS, CHECKED_MANIFESTS } from './manifests.mjs';
import { checkDeps, fetchWithTimeout } from './deps-check.mjs';
import { isCopilotLogin } from './zoo.mjs';

export const REPO_PATTERN = /^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100})$/;

export function parseRepoInput(input) {
  let s = String(input ?? '').trim();
  s = s.replace(/^https:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  const m = s.match(REPO_PATTERN);
  if (!m || m[2] === '.' || m[2] === '..') return null;
  return { owner: m[1], name: m[2] };
}

export class RateLimitError extends Error {
  constructor(resetAt, kind) {
    super('rate-limit');
    this.resetAt = resetAt;
    this.kind = kind;
  }
}
export class NotFoundError extends Error {}

let token = '';
export const setToken = (t) => { token = String(t ?? '').trim(); };
export const hasToken = () => Boolean(token);

// Sequential queue: one GitHub request in flight at a time.
let chain = Promise.resolve();
function enqueue(task) {
  const run = chain.then(task, task);
  chain = run.catch(() => {});
  return run;
}

async function api(path, { allow = [] } = {}) {
  return enqueue(async () => {
    const headers = { Accept: 'application/vnd.github+json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchWithTimeout(`https://api.github.com${path}`, { headers, timeoutMs: CONFIG.live.requestTimeoutMs });
    if (allow.includes(res.status)) return { res, json: null };
    if (res.status === 403 || res.status === 429) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      const reset = Number(res.headers.get('x-ratelimit-reset'));
      const retryAfter = Number(res.headers.get('retry-after'));
      if (remaining === '0' || res.status === 429 || retryAfter) {
        const at = retryAfter ? new Date(Date.now() + retryAfter * 1000) : reset ? new Date(reset * 1000) : null;
        throw new RateLimitError(at, path.startsWith('/search') ? 'search' : 'core');
      }
      // Secondary limits answer 403 with quota left; GitHub asks to wait about a minute.
      const body = await res.clone().text().catch(() => '');
      if (/secondary rate limit/i.test(body)) {
        throw new RateLimitError(new Date(Date.now() + 60000), path.startsWith('/search') ? 'search' : 'core');
      }
    }
    if (res.status === 404) throw new NotFoundError(path);
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    return { res, json: await res.json() };
  });
}

function lastPageFromLink(link) {
  const m = link?.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return m ? Number(m[1]) : null;
}

async function countOpenPulls(o, r) {
  const { res, json } = await api(`/repos/${o}/${r}/pulls?state=open&per_page=1`);
  return lastPageFromLink(res.headers.get('link')) ?? json.length;
}

async function search(q, extra = '') {
  const { json } = await api(`/search/issues?q=${encodeURIComponent(q)}&per_page=1${extra}`);
  return json;
}

async function raw(o, r, path) {
  try {
    const res = await fetchWithTimeout(`https://raw.githubusercontent.com/${o}/${r}/HEAD/${path}`, { timeoutMs: CONFIG.live.requestTimeoutMs });
    return res.ok ? res.text() : null;
  } catch { return null; }
}

async function repoPaths(o, r) {
  try {
    const { json } = await api(`/repos/${o}/${r}/git/trees/HEAD?recursive=1`, { allow: [409] });
    if (json && !json.truncated) return { paths: json.tree.map((t) => t.path), probed: false };
    if (json?.truncated) {
      // Huge repo: keep root-level entries, then probe the few files we care about.
      const paths = json.tree.filter((t) => !t.path.includes('/')).map((t) => t.path);
      for (const p of COPILOT_PROBE_PATHS) {
        if (!paths.includes(p) && (await raw(o, r, p)) != null) paths.push(p);
      }
      return { paths, probed: true };
    }
  } catch (err) {
    if (err instanceof RateLimitError) throw err;
  }
  return { paths: null, probed: true };
}

const cacheKey = (o, r) => `repogotchi:live:${o.toLowerCase()}/${r.toLowerCase()}`;

export function readCache(o, r) {
  try {
    const hit = JSON.parse(localStorage.getItem(cacheKey(o, r)) ?? 'null');
    if (hit && Date.now() - hit.at < CONFIG.live.cacheTtlMs) return hit.repo;
  } catch { /* ignore */ }
  return null;
}

function writeCache(o, r, repo) {
  try { localStorage.setItem(cacheKey(o, r), JSON.stringify({ at: Date.now(), repo })); } catch { /* quota */ }
}

// onStep(label) reports progress for the status line.
export async function fetchLiveRepo(o, r, { onStep = () => {} } = {}) {
  const cached = readCache(o, r);
  if (cached) return { repo: cached, cached: true };

  onStep('repo');
  const { json: meta } = await api(`/repos/${o}/${r}`);
  if (meta.private) throw new NotFoundError('private');
  const owner = meta.owner.login;
  const name = meta.name;

  onStep('commits');
  const { res: cRes, json: commits } = await api(`/repos/${owner}/${name}/commits?per_page=1`, { allow: [409] });
  const isEmpty = cRes.status === 409;
  const lastCommitAt = commits?.[0]?.commit?.committer?.date ?? commits?.[0]?.commit?.author?.date ?? null;

  onStep('issues');
  let openIssues = null;
  let issues = [];
  let copilotAssignedOpen = 0;
  try {
    const openPrs = await countOpenPulls(owner, name);
    openIssues = Math.max(0, meta.open_issues_count - openPrs);
    if (openIssues > 0) {
      const { json } = await api(`/repos/${owner}/${name}/issues?state=open&per_page=50`);
      const list = json.filter((i) => !i.pull_request);
      copilotAssignedOpen = list.filter((i) => (i.assignees ?? []).some((a) => isCopilotLogin(a.login))).length;
      issues = list.slice(0, 10).map((i) => ({
        number: i.number,
        title: i.title,
        url: i.html_url,
        copilot: (i.assignees ?? []).some((a) => isCopilotLogin(a.login)),
      }));
    }
  } catch (err) {
    if (err instanceof RateLimitError) throw err;
  }

  onStep('files');
  const { paths } = isEmpty ? { paths: [] } : await repoPaths(owner, name);
  const rootFiles = (paths ?? []).filter((p) => !p.includes('/'));
  const { checked, partial } = classifyManifests(paths ? rootFiles : CHECKED_MANIFESTS);

  onStep('search');
  const scope = `repo:${owner}/${name}`;
  const count = async (q, extra, retried = false) => {
    try { return await search(q, extra); } catch (err) {
      if (!(err instanceof RateLimitError)) return null;
      // The search limit resets every minute: wait it out once rather than failing.
      const wait = err.resetAt ? err.resetAt.getTime() - Date.now() + 1000 : 0;
      if (!retried && err.kind === 'search' && wait > 0 && wait <= 65000) {
        onStep('wait');
        await new Promise((ok) => setTimeout(ok, wait));
        onStep('search');
        return count(q, extra, true);
      }
      throw err;
    }
  };
  const dependabot = await count(`${scope} is:pr is:open author:app/dependabot`);
  const renovate = await count(`${scope} is:pr is:open author:app/renovate`);
  const copilotPrs = await count(`${scope} is:pr author:app/copilot-swe-agent`, '&sort=created&order=desc');
  const copilotMerged = copilotPrs?.total_count ? await count(`${scope} is:pr is:merged author:app/copilot-swe-agent`) : { total_count: 0 };
  const assigned = await count(`${scope} is:issue assignee:app/copilot-swe-agent`);
  const authored = await count(`${scope} is:issue author:app/copilot-swe-agent`);
  // Search cannot OR two app qualifiers, so subtract the overlap (AND works).
  const both = authored?.total_count && assigned?.total_count
    ? await count(`${scope} is:issue author:app/copilot-swe-agent assignee:app/copilot-swe-agent`)
    : { total_count: 0 };
  const reviewed = await count(`${scope} is:pr reviewed-by:app/copilot-pull-request-reviewer`);

  onStep('deps');
  const deps = [];
  for (const path of checked) {
    const text = await raw(owner, name, path);
    if (text != null) deps.push(...parseManifest(path, text).map((d) => ({ ...d, manifest: path })));
  }
  let depSummary = { total: 0, majorBehind: checked.length || partial.length ? null : 0, unknown: 0, outdated: [] };
  if (deps.length) depSummary = await checkDeps(deps, { limit: CONFIG.live.maxDepsChecked, timeoutMs: 8000 });
  else if (checked.length && paths) depSummary.majorBehind = 0;

  const botPrs = dependabot == null && renovate == null ? null : (dependabot?.total_count ?? 0) + (renovate?.total_count ?? 0);
  const searchesOk = [copilotPrs, assigned, authored, both, reviewed].every((x) => x != null);

  const repo = {
    owner,
    name,
    url: meta.html_url,
    description: meta.description ?? '',
    language: meta.language ?? null,
    languageColor: null,
    stars: meta.stargazers_count ?? 0,
    isFork: Boolean(meta.fork),
    isArchived: Boolean(meta.archived),
    isEmpty,
    defaultBranch: meta.default_branch ?? null,
    lastCommitAt,
    openIssues,
    issues,
    deps: {
      manifests: checked,
      partialEcosystems: partial,
      partial: partial.length > 0 || !paths,
      ...depSummary,
      botPrs,
    },
    copilot: searchesOk ? {
      prs: copilotPrs.total_count,
      prsMerged: copilotMerged?.total_count ?? 0,
      lastPrAt: copilotPrs.items?.[0]?.created_at ?? null,
      issues: copilotIssueUnion(authored.total_count, assigned.total_count, both.total_count),
      assignedIssues: assigned.total_count,
      authoredIssues: authored.total_count,
      assignedOpen: copilotAssignedOpen,
      reviewedPrs: reviewed.total_count,
      files: copilotFilesFrom(paths ?? []),
    } : null,
    live: true,
  };
  writeCache(owner, name, repo);
  return { repo, cached: false };
}

// Issues opened by and/or assigned to Copilot, each counted once.
export function copilotIssueUnion(authored, assigned, both) {
  return Math.max(authored, assigned, authored + assigned - both);
}
