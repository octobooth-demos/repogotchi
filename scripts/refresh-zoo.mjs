#!/usr/bin/env node
// Regenerates data/zoo.json for one owner: `npm run refresh [-- --owner helaili]`.
// Token: GITHUB_TOKEN, else `gh auth token`.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config.mjs';
import { REPO_FIELDS, SCHEMA_VERSION, aggregateSignals, mapRepoNode, validateZoo } from '../src/data/zoo.mjs';
import { parseManifest, isRequirementsFile } from '../src/data/manifests.mjs';
import { checkDeps } from '../src/data/deps-check.mjs';

const OUT = fileURLToPath(new URL('../data/zoo.json', import.meta.url));
const args = process.argv.slice(2);
const owner = args.includes('--owner') ? args[args.indexOf('--owner') + 1] : (process.env.ZOO_OWNER || CONFIG.defaultOwner);
if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner)) throw new Error(`Invalid owner: ${owner}`);

function token() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try { return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim(); } catch { return ''; }
}
const TOKEN = token();
if (!TOKEN) throw new Error('No token: set GITHUB_TOKEN or log in with `gh auth login`.');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function graphql(query, variables = {}, attempt = 1) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'repogotchi' },
    body: JSON.stringify({ query, variables }),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  if (!res.ok || !json || (json.errors && !json.data)) {
    if (attempt < 4) { await sleep(1500 * attempt); return graphql(query, variables, attempt + 1); }
    throw new Error(`GraphQL ${res.status}: ${json?.errors?.[0]?.message ?? text.slice(0, 200)}`);
  }
  if (json.errors) console.warn('GraphQL partial errors:', json.errors.map((e) => e.message).join('; ').slice(0, 300));
  return json.data;
}

async function listRepos() {
  const names = [];
  let after = null;
  do {
    const data = await graphql(
      `query($login: String!, $after: String) { repositoryOwner(login: $login) {
        repositories(first: 100, after: $after, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: NAME, direction: ASC }) {
          pageInfo { hasNextPage endCursor } nodes { name } } } }`,
      { login: owner, after },
    );
    const conn = data.repositoryOwner?.repositories;
    if (!conn) throw new Error(`Owner not found: ${owner}`);
    names.push(...conn.nodes.map((n) => n.name));
    after = conn.pageInfo.hasNextPage ? conn.pageInfo.endCursor : null;
  } while (after);
  return names;
}

async function fetchRepoNodes(names) {
  const nodes = [];
  for (let i = 0; i < names.length; i += 20) {
    const batch = names.slice(i, i + 20);
    const body = batch.map((n, j) => `r${j}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(n)}) { ${REPO_FIELDS} }`).join('\n');
    const data = await graphql(`query { ${body} }`);
    batch.forEach((_, j) => data[`r${j}`] && nodes.push(data[`r${j}`]));
    process.stdout.write(`  repos ${Math.min(i + 20, names.length)}/${names.length}\r`);
  }
  process.stdout.write('\n');
  return nodes;
}

async function searchAll(q, fields) {
  const items = [];
  let after = null;
  do {
    const data = await graphql(
      `query($q: String!, $after: String) { search(type: ISSUE, query: $q, first: 100, after: $after) {
        pageInfo { hasNextPage endCursor } nodes { ${fields} } } }`,
      { q, after },
    );
    items.push(...data.search.nodes.filter((n) => n.repository && n.repository.owner?.login?.toLowerCase() === owner.toLowerCase()));
    after = data.search.pageInfo.hasNextPage ? data.search.pageInfo.endCursor : null;
  } while (after);
  return items;
}

const PR_FIELDS = '... on PullRequest { repository { name owner { login } } merged createdAt }';
const ISSUE_FIELDS = '... on Issue { repository { name owner { login } } number state }';

async function fetchSignals() {
  const scope = `user:${owner}`;
  const [dependabot, renovate, copilotPrs, copilotIssues, copilotAuthoredIssues, reviewed] = [
    await searchAll(`${scope} is:pr is:open author:app/dependabot`, PR_FIELDS),
    await searchAll(`${scope} is:pr is:open author:app/renovate`, PR_FIELDS),
    await searchAll(`${scope} is:pr author:app/copilot-swe-agent`, PR_FIELDS),
    await searchAll(`${scope} is:issue assignee:app/copilot-swe-agent`, ISSUE_FIELDS),
    await searchAll(`${scope} is:issue author:app/copilot-swe-agent`, ISSUE_FIELDS),
    await searchAll(`${scope} is:pr reviewed-by:app/copilot-pull-request-reviewer`, PR_FIELDS),
  ];
  console.log(`  dependabot ${dependabot.length} · renovate ${renovate.length} · copilot PRs ${copilotPrs.length} · copilot issues ${copilotIssues.length} assigned, ${copilotAuthoredIssues.length} opened · copilot reviews ${reviewed.length}`);
  return aggregateSignals({ dependabot, renovate, copilotPrs, copilotIssues, copilotAuthoredIssues, reviewed });
}

async function rawFile(repo, path) {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`);
    return res.ok ? res.text() : null;
  } catch { return null; }
}

async function addDeps(repo, node) {
  const texts = { 'package.json': node.packageJson?.text, 'pyproject.toml': node.pyproject?.text, 'requirements.txt': node.requirements?.text };
  const deps = [];
  for (const path of repo.deps.manifests) {
    let text = texts[path];
    if (text == null && isRequirementsFile(path)) text = await rawFile(repo.name, path);
    if (text == null) continue;
    deps.push(...parseManifest(path, text).map((d) => ({ ...d, manifest: path })));
  }
  if (!repo.deps.manifests.length) return;
  const summary = await checkDeps(deps, { timeoutMs: 15000 });
  Object.assign(repo.deps, summary);
  if (!deps.length) repo.deps.majorBehind = 0;
}

async function main() {
  console.log(`Refreshing zoo for ${owner}…`);
  const names = await listRepos();
  const nodes = await fetchRepoNodes(names);
  const signals = await fetchSignals();
  const repos = nodes.map((n) => ({ node: n, repo: mapRepoNode(n, signals.get(n.name)) }));
  let done = 0;
  for (const { node, repo } of repos) {
    await addDeps(repo, node);
    process.stdout.write(`  deps ${++done}/${repos.length}\r`);
  }
  process.stdout.write('\n');
  const zoo = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    owner,
    repoCount: repos.length,
    repos: repos.map((r) => r.repo).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
  };
  const errors = validateZoo(zoo);
  if (errors.length) throw new Error(`Snapshot invalid: ${errors.slice(0, 5).join('; ')}`);
  await writeFile(OUT, `${JSON.stringify(zoo, null, 1)}\n`);
  const unknownDeps = zoo.repos.reduce((n, r) => n + (r.deps.unknown ?? 0), 0);
  console.log(`Wrote ${zoo.repos.length} creatures to data/zoo.json (${unknownDeps} dependency lookups unknown).`);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
