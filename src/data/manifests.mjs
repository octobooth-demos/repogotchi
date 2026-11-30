// Manifest detection and parsing. Only root-level manifests are considered.

export const CHECKED_MANIFESTS = ['package.json', 'pyproject.toml']; // + requirements*.txt
export const PARTIAL_MANIFESTS = {
  'go.mod': 'go',
  Gemfile: 'ruby',
  'pom.xml': 'maven',
  'build.gradle': 'maven',
  'build.gradle.kts': 'maven',
};

export const isRequirementsFile = (path) => /^requirements[\w.-]*\.txt$/i.test(path);

// Given root-level file paths, list the manifests worth reading and the
// ecosystems that only get the Dependabot signal.
export function classifyManifests(paths) {
  const checked = [];
  const partial = new Set();
  for (const p of paths) {
    if (CHECKED_MANIFESTS.includes(p) || isRequirementsFile(p)) checked.push(p);
    else if (PARTIAL_MANIFESTS[p]) partial.add(PARTIAL_MANIFESTS[p]);
  }
  return { checked: checked.slice(0, 6), partial: [...partial] };
}

export function parsePackageJson(text) {
  let json;
  try { json = JSON.parse(text); } catch { return []; }
  const out = [];
  for (const field of ['dependencies', 'devDependencies']) {
    const deps = json?.[field];
    if (!deps || typeof deps !== 'object') continue;
    for (const [name, spec] of Object.entries(deps)) {
      if (typeof spec === 'string') out.push({ name, spec, ecosystem: 'npm', dev: field === 'devDependencies' });
    }
  }
  return out;
}

const PEP508 = /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)\s*(?:\[[^\]]*\])?\s*\(?\s*([^;#)]*)\)?/;

export function parsePep508(line) {
  const m = line.match(PEP508);
  if (!m) return null;
  const spec = m[2].trim();
  if (spec.startsWith('@')) return null; // direct URL reference
  return { name: m[1].toLowerCase(), spec, ecosystem: 'pypi' };
}

export function parseRequirements(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').trim();
    if (!line || line.startsWith('#') || line.startsWith('-') || /^(git\+|https?:|\.|\/)/.test(line)) continue;
    const dep = parsePep508(line);
    if (dep) out.push(dep);
  }
  return out;
}

// Minimal TOML reading for [project].dependencies, [project.optional-dependencies]
// and [tool.poetry.*dependencies] tables.
export function parsePyproject(text) {
  const out = [];
  const lines = String(text).split(/\r?\n/);
  let section = '';
  let inArray = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\s+#.*$/, '').trim();
    if (!line) continue;
    if (inArray) {
      for (const s of line.matchAll(/["']([^"']+)["']/g)) {
        const dep = parsePep508(s[1]);
        if (dep) out.push(dep);
      }
      if (line.includes(']')) inArray = false;
      continue;
    }
    const header = line.match(/^\[([^\]]+)\]$/);
    if (header) { section = header[1].trim(); continue; }

    const projectDeps = section === 'project' && /^dependencies\s*=/.test(line);
    const optionalDeps = section === 'project.optional-dependencies' && /=\s*\[/.test(line);
    if (projectDeps || optionalDeps) {
      const after = line.slice(line.indexOf('[') + 1);
      for (const s of after.matchAll(/["']([^"']+)["']/g)) {
        const dep = parsePep508(s[1]);
        if (dep) out.push(dep);
      }
      inArray = !after.includes(']');
      continue;
    }
    if (/^tool\.poetry\.(dependencies|dev-dependencies|group\.[\w-]+\.dependencies)$/.test(section)) {
      const kv = line.match(/^([A-Za-z0-9][A-Za-z0-9._-]*)\s*=\s*(.+)$/);
      if (!kv || kv[1].toLowerCase() === 'python') continue;
      let spec = kv[2].trim();
      const inline = spec.match(/version\s*=\s*["']([^"']+)["']/);
      if (inline) spec = inline[1];
      else if (/^["']/.test(spec)) spec = spec.slice(1, -1);
      else continue; // git/path tables
      out.push({ name: kv[1].toLowerCase(), spec, ecosystem: 'pypi' });
    }
  }
  return out;
}

export function parseManifest(path, text) {
  if (path === 'package.json') return parsePackageJson(text);
  if (path === 'pyproject.toml') return parsePyproject(text);
  if (isRequirementsFile(path)) return parseRequirements(text);
  return [];
}

// Copilot customisation files, from a list of repo paths (any depth).
export function copilotFilesFrom(paths) {
  const has = (re) => paths.some((p) => re.test(p));
  return {
    instructions: paths.includes('.github/copilot-instructions.md'),
    agentsMd: paths.includes('AGENTS.md'),
    agentsDir: has(/^\.github\/agents\/./),
    instructionsDir: has(/^\.github\/instructions\/./),
    promptsDir: has(/^\.github\/prompts\/./),
    setupSteps: paths.includes('.github/workflows/copilot-setup-steps.yml'),
  };
}

export const COPILOT_PROBE_PATHS = [
  '.github/copilot-instructions.md',
  'AGENTS.md',
  '.github/workflows/copilot-setup-steps.yml',
];
