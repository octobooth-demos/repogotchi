import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lowerBound, majorsBehind, formatVersion } from '../src/data/semver-lite.mjs';
import { parsePackageJson, parseRequirements, parsePyproject, classifyManifests, copilotFilesFrom } from '../src/data/manifests.mjs';
import { mapRepoNode, aggregateSignals, validateZoo } from '../src/data/zoo.mjs';
import { parseRepoInput } from '../src/data/github-rest.mjs';

test('semver-lite lower bounds', () => {
  for (const [spec, want] of [['^17.0.2', '17.0.2'], ['~1.2', '1.2.0'], ['>=2.1 <3', '2.1.0'], ['1.x', '1.0.0'],
    ['^1.0.0 || ^2.0.0', '1.0.0'], ['==2.28.1', '2.28.1'], ['~=3.4', '3.4.0'], ['>=1.0,<2', '1.0.0']]) {
    assert.equal(formatVersion(lowerBound(spec)), want, spec);
  }
  for (const spec of ['latest', '*', 'github:a/b', 'file:../x', 'workspace:*', '']) assert.equal(lowerBound(spec), null, spec);
});

test('semver-lite majors behind', () => {
  assert.equal(majorsBehind('^17.0.2', '19.1.0'), 2);
  assert.equal(majorsBehind('^19.0.0', '19.1.0'), 0);
  assert.equal(majorsBehind('^0.3.0', '0.5.1'), 1);
  assert.equal(majorsBehind('latest', '1.0.0'), null);
});

test('package.json parser', () => {
  const deps = parsePackageJson(JSON.stringify({ dependencies: { react: '^17.0.2' }, devDependencies: { vite: '4' } }));
  assert.deepEqual(deps.map((d) => [d.name, d.spec, d.dev]), [['react', '^17.0.2', false], ['vite', '4', true]]);
  assert.deepEqual(parsePackageJson('{ not json'), []);
});

test('requirements.txt parser', () => {
  const deps = parseRequirements('# comment\nrequests==2.28.1\nDjango>=3.2,<4  # pinned\n-r other.txt\nuvicorn[standard]~=0.20\ngit+https://x/y\n');
  assert.deepEqual(deps.map((d) => [d.name, d.spec]), [['requests', '==2.28.1'], ['django', '>=3.2,<4'], ['uvicorn', '~=0.20']]);
});

test('pyproject parser (PEP 621 and Poetry)', () => {
  const pep = parsePyproject('[project]\nname = "x"\ndependencies = [\n  "httpx>=0.24",\n  "pydantic==1.10.2",\n]\n');
  assert.deepEqual(pep.map((d) => d.name), ['httpx', 'pydantic']);
  const poetry = parsePyproject('[tool.poetry.dependencies]\npython = "^3.10"\nfastapi = "^0.95"\nsqlalchemy = { version = "^1.4", extras = ["x"] }\nlocal = { path = "../l" }\n');
  assert.deepEqual(poetry.map((d) => [d.name, d.spec]), [['fastapi', '^0.95'], ['sqlalchemy', '^1.4']]);
});

test('manifest classification and Copilot files', () => {
  assert.deepEqual(classifyManifests(['package.json', 'requirements-dev.txt', 'go.mod', 'README.md']),
    { checked: ['package.json', 'requirements-dev.txt'], partial: ['go'] });
  const f = copilotFilesFrom(['.github/copilot-instructions.md', 'AGENTS.md', '.github/prompts/*']);
  assert.equal(f.instructions && f.agentsMd && f.promptsDir, true);
  assert.equal(f.setupSteps, false);
});

test('GraphQL node maps to a snapshot record', () => {
  const node = {
    name: 'demo', owner: { login: 'octo' }, url: 'https://github.com/octo/demo', description: null,
    isFork: false, isArchived: false, isEmpty: false, stargazerCount: 3, primaryLanguage: { name: 'Go', color: '#00ADD8' },
    defaultBranchRef: { name: 'main', target: { history: { nodes: [{ committedDate: '2026-11-01T00:00:00Z' }] } } },
    issues: { totalCount: 4 },
    recentIssues: { nodes: [{ number: 7, title: 'Bug', url: 'https://github.com/octo/demo/issues/7', assignees: { nodes: [{ login: 'Copilot' }] } }] },
    rootTree: { entries: [{ name: 'go.mod', type: 'blob' }, { name: 'AGENTS.md', type: 'blob' }] },
    githubDir: { entries: [{ name: 'copilot-instructions.md', type: 'blob' }] },
    workflowsDir: null,
  };
  const signals = aggregateSignals({
    dependabot: [{ repository: { name: 'demo' } }],
    copilotPrs: [{ repository: { name: 'demo' }, merged: true, createdAt: '2026-10-01T00:00:00Z' },
      { repository: { name: 'demo' }, merged: false, createdAt: '2026-11-02T00:00:00Z' }],
    copilotIssues: [{ repository: { name: 'demo' }, state: 'OPEN' }],
  }).get('demo');
  const r = mapRepoNode(node, signals);
  assert.equal(r.lastCommitAt, '2026-11-01T00:00:00Z');
  assert.equal(r.openIssues, 4);
  assert.equal(r.issues[0].copilot, true);
  assert.deepEqual(r.deps.partialEcosystems, ['go']);
  assert.equal(r.deps.partial, true);
  assert.equal(r.deps.botPrs, 1);
  assert.deepEqual([r.copilot.prs, r.copilot.prsMerged, r.copilot.lastPrAt, r.copilot.assignedOpen], [2, 1, '2026-11-02T00:00:00Z', 1]);
  assert.equal(r.copilot.files.instructions && r.copilot.files.agentsMd, true);
  assert.deepEqual(validateZoo({ schemaVersion: 1, owner: 'octo', generatedAt: new Date().toISOString(), repos: [r] }), []);
});

test('data/zoo.json matches the schema', async () => {
  const zoo = JSON.parse(await readFile(new URL('../data/zoo.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateZoo(zoo), []);
  assert.equal(zoo.repos.length, zoo.repoCount);
});

test('adopt input is validated strictly', () => {
  assert.deepEqual(parseRepoInput(' dotnet/runtime '), { owner: 'dotnet', name: 'runtime' });
  assert.deepEqual(parseRepoInput('https://github.com/helaili/unconference-me'), { owner: 'helaili', name: 'unconference-me' });
  for (const bad of ['', 'nope', 'a/b/c', '<x>/y', '-x/y', 'x/..', 'x/y z']) assert.equal(parseRepoInput(bad), null, bad);
});

test('issues opened by and assigned to Copilot count once', async () => {
  const { aggregateSignals } = await import('../src/data/zoo.mjs');
  const { copilotIssueUnion } = await import('../src/data/github-rest.mjs');
  const { loveBreakdown } = await import('../src/state/scoring.mjs');
  const issue = (number, state = 'CLOSED') => ({ repository: { name: 'r' }, number, state });
  const c = aggregateSignals({
    copilotIssues: [issue(1, 'OPEN'), issue(2)],
    copilotAuthoredIssues: [issue(2), issue(3)],
  }).get('r').copilot;
  assert.deepEqual([c.issues, c.assignedIssues, c.authoredIssues, c.assignedOpen], [3, 2, 2, 1]);
  const onlyAuthored = aggregateSignals({ copilotAuthoredIssues: [issue(7)] }).get('r').copilot;
  assert.equal(onlyAuthored.issues, 1);
  assert.equal(onlyAuthored.assignedOpen, 0);
  assert.ok(loveBreakdown(onlyAuthored).assigned > 0);
  assert.equal(copilotIssueUnion(2, 2, 1), 3);
  assert.equal(copilotIssueUnion(1, 0, 0), 1);
});
