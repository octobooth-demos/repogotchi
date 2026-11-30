// Zoo snapshot: GraphQL query fragments, mapping to the repo record used by the
// UI, schema validation and loading.
import { classifyManifests, copilotFilesFrom } from './manifests.mjs';

export const SCHEMA_VERSION = 1;

export const REPO_FIELDS = `
  name owner { login } url description isFork isArchived isEmpty stargazerCount
  primaryLanguage { name color }
  defaultBranchRef { name target { ... on Commit { history(first: 1) { nodes { committedDate } } } } }
  issues(states: OPEN) { totalCount }
  recentIssues: issues(states: OPEN, first: 10, orderBy: { field: CREATED_AT, direction: DESC }) {
    nodes { number title url assignees(first: 5) { nodes { login } } }
  }
  rootTree: object(expression: "HEAD:") { ... on Tree { entries { name type } } }
  githubDir: object(expression: "HEAD:.github") { ... on Tree { entries { name type } } }
  workflowsDir: object(expression: "HEAD:.github/workflows") { ... on Tree { entries { name } } }
  packageJson: object(expression: "HEAD:package.json") { ... on Blob { text } }
  pyproject: object(expression: "HEAD:pyproject.toml") { ... on Blob { text } }
  requirements: object(expression: "HEAD:requirements.txt") { ... on Blob { text } }
`;

export const isCopilotLogin = (login) => /^copilot(-swe-agent)?(\[bot\])?$/i.test(login ?? '');

// Paths (relative to the repo root) visible from the GraphQL tree probes.
export function pathsFromNode(node) {
  const paths = [];
  for (const e of node.rootTree?.entries ?? []) paths.push(e.name);
  for (const e of node.githubDir?.entries ?? []) {
    paths.push(`.github/${e.name}`);
    if (e.type === 'tree') paths.push(`.github/${e.name}/*`);
  }
  for (const e of node.workflowsDir?.entries ?? []) paths.push(`.github/workflows/${e.name}`);
  return paths;
}

const emptyCopilot = () => ({ prs: 0, prsMerged: 0, lastPrAt: null, issues: 0, assignedIssues: 0, authoredIssues: 0, assignedOpen: 0, reviewedPrs: 0 });

// node: GraphQL repository node. signals: per-repo search aggregates.
export function mapRepoNode(node, signals = {}) {
  const paths = pathsFromNode(node);
  const rootFiles = (node.rootTree?.entries ?? []).filter((e) => e.type === 'blob').map((e) => e.name);
  const { checked, partial } = classifyManifests(rootFiles);
  const commit = node.defaultBranchRef?.target?.history?.nodes?.[0];
  const issues = (node.recentIssues?.nodes ?? []).map((i) => ({
    number: i.number,
    title: i.title,
    url: i.url,
    copilot: (i.assignees?.nodes ?? []).some((a) => isCopilotLogin(a.login)),
  }));
  const copilot = { ...emptyCopilot(), ...(signals.copilot ?? {}), files: copilotFilesFrom(paths) };
  return {
    owner: node.owner.login,
    name: node.name,
    url: node.url,
    description: node.description ?? '',
    language: node.primaryLanguage?.name ?? null,
    languageColor: node.primaryLanguage?.color ?? null,
    stars: node.stargazerCount ?? 0,
    isFork: Boolean(node.isFork),
    isArchived: Boolean(node.isArchived),
    isEmpty: Boolean(node.isEmpty),
    defaultBranch: node.defaultBranchRef?.name ?? null,
    lastCommitAt: commit?.committedDate ?? null,
    openIssues: node.issues?.totalCount ?? null,
    issues,
    deps: {
      manifests: checked,
      partialEcosystems: partial,
      partial: partial.length > 0,
      total: 0,
      majorBehind: checked.length ? null : partial.length ? null : 0,
      unknown: 0,
      outdated: [],
      botPrs: signals.botPrs ?? 0,
    },
    copilot,
  };
}

// Group GraphQL search hits ({ repository: { name } }) by repo name.
// copilotIssues = assigned to Copilot, copilotAuthoredIssues = opened by Copilot;
// copilot.issues counts each issue once even when it is both.
export function aggregateSignals({ dependabot = [], renovate = [], copilotPrs = [], copilotIssues = [], copilotAuthoredIssues = [], reviewed = [] }) {
  const by = new Map();
  const get = (name) => {
    if (!by.has(name)) by.set(name, { botPrs: 0, copilot: emptyCopilot() });
    return by.get(name);
  };
  for (const pr of [...dependabot, ...renovate]) get(pr.repository.name).botPrs++;
  for (const pr of copilotPrs) {
    const c = get(pr.repository.name).copilot;
    c.prs++;
    if (pr.merged) c.prsMerged++;
    if (!c.lastPrAt || pr.createdAt > c.lastPrAt) c.lastPrAt = pr.createdAt;
  }
  const seen = new Set();
  const countIssue = (issue) => {
    const key = `${issue.repository.name}#${issue.number}`;
    if (seen.has(key)) return;
    seen.add(key);
    get(issue.repository.name).copilot.issues++;
  };
  for (const issue of copilotIssues) {
    const c = get(issue.repository.name).copilot;
    c.assignedIssues++;
    if (issue.state === 'OPEN') c.assignedOpen++;
    countIssue(issue);
  }
  for (const issue of copilotAuthoredIssues) {
    get(issue.repository.name).copilot.authoredIssues++;
    countIssue(issue);
  }
  for (const pr of reviewed) get(pr.repository.name).copilot.reviewedPrs++;
  return by;
}

const REQUIRED = {
  owner: 'string', name: 'string', url: 'string', isFork: 'boolean', isArchived: 'boolean',
  isEmpty: 'boolean', issues: 'object', deps: 'object', copilot: 'object',
};

export function validateZoo(zoo) {
  const errors = [];
  if (!zoo || typeof zoo !== 'object') return ['zoo is not an object'];
  if (zoo.schemaVersion !== SCHEMA_VERSION) errors.push('schemaVersion mismatch');
  if (typeof zoo.owner !== 'string') errors.push('owner missing');
  if (Number.isNaN(Date.parse(zoo.generatedAt))) errors.push('generatedAt invalid');
  if (!Array.isArray(zoo.repos)) return [...errors, 'repos is not an array'];
  zoo.repos.forEach((r, i) => {
    for (const [k, t] of Object.entries(REQUIRED)) {
      if (typeof r[k] !== t) errors.push(`repos[${i}].${k} should be ${t}`);
    }
    if (r.url && !r.url.startsWith('https://github.com/')) errors.push(`repos[${i}].url not on github.com`);
    if (r.lastCommitAt !== null && Number.isNaN(Date.parse(r.lastCommitAt))) errors.push(`repos[${i}].lastCommitAt invalid`);
    if (r.openIssues !== null && !Number.isInteger(r.openIssues)) errors.push(`repos[${i}].openIssues invalid`);
    if (!Number.isInteger(r.copilot?.prs)) errors.push(`repos[${i}].copilot.prs invalid`);
  });
  return errors;
}

export async function loadZoo(url = './data/zoo.json') {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`zoo.json: HTTP ${res.status}`);
  const zoo = await res.json();
  const errors = validateZoo(zoo);
  if (errors.length) throw new Error(`zoo.json invalid: ${errors.slice(0, 3).join('; ')}`);
  return zoo;
}
