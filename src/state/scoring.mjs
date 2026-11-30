import { CONFIG } from '../config.mjs';

const DAY = 24 * 60 * 60 * 1000;

export function daysSince(iso, now = Date.now()) {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((now - t) / DAY));
}

export function hungerLevel(days, cfg = CONFIG) {
  if (days == null) return 'unknown';
  const h = cfg.hunger;
  if (days <= h.fedMaxDays) return 'fed';
  if (days <= h.peckishMaxDays) return 'peckish';
  if (days <= h.hungryMaxDays) return 'hungry';
  return 'starving';
}

// majorBehind: number of deps at least one major behind (null = not checked).
// botPrs: open Dependabot + Renovate PRs (null = unknown).
export function sickLevel({ majorBehind = null, botPrs = null } = {}, cfg = CONFIG) {
  if (majorBehind == null && botPrs == null) return 'unknown';
  const m = majorBehind ?? 0;
  const b = botPrs ?? 0;
  const { sick, verySick } = cfg.sick;
  if (m >= verySick.majorBehind || b >= verySick.botPrs) return 'very-sick';
  if (m >= sick.majorBehind || b >= sick.botPrs) return 'sick';
  return 'healthy';
}

export function dirtLoad({ openIssues = null, copilotAssignedOpen = 0 } = {}, cfg = CONFIG) {
  if (openIssues == null) return null;
  const c = Math.min(copilotAssignedOpen ?? 0, openIssues);
  return openIssues - c + c * cfg.dirty.copilotWeight;
}

export function dirtyLevel(counts, cfg = CONFIG) {
  const load = dirtLoad(counts, cfg);
  if (load == null) return 'unknown';
  if (load >= cfg.dirty.filthy) return 'filthy';
  if (load >= cfg.dirty.dirty) return 'dirty';
  return 'clean';
}

const logShare = (n, saturateAt) =>
  n > 0 ? Math.min(1, Math.log1p(n) / Math.log1p(saturateAt)) : 0;

// Issues opened by or assigned to Copilot, each counted once (older snapshots only have assignedIssues).
export const copilotIssues = (copilot = {}) => copilot.issues ?? copilot.assignedIssues ?? 0;

export function loveBreakdown(copilot = {}, cfg = CONFIG) {
  const L = cfg.love;
  const prs = copilot.prs ?? 0;
  const merged = copilot.prsMerged ?? 0;
  const files = copilot.files ?? {};
  const others = ['agentsMd', 'agentsDir', 'instructionsDir', 'promptsDir', 'setupSteps']
    .filter((k) => files[k]).length;
  const parts = {
    prs: L.prs.max * logShare(prs, L.prs.saturateAt),
    merged: prs > 0 ? L.merged.max * Math.min(1, merged / prs) : 0,
    assigned: L.assigned.max * logShare(copilotIssues(copilot), L.assigned.saturateAt),
    reviews: L.reviews.max * logShare(copilot.reviewedPrs ?? 0, L.reviews.saturateAt),
    files: (files.instructions ? L.instructionsFile : 0) + Math.min(L.otherFiles.max, others * L.otherFiles.perFile),
  };
  return parts;
}

export function loveScore(copilot, cfg = CONFIG) {
  const parts = loveBreakdown(copilot, cfg);
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return Math.round(Math.min(100, total));
}

export function joyLevel(score, cfg = CONFIG) {
  if (score == null) return 'neutral';
  if (score >= cfg.joy.veryHappy) return 'very-happy';
  if (score >= cfg.joy.happy) return 'happy';
  if (score >= cfg.joy.curious) return 'curious';
  return 'neutral';
}

const SEVERITY = {
  hunger: { fed: 0, unknown: 0, peckish: 1, hungry: 2, starving: 3 },
  sick: { healthy: 0, unknown: 0, sick: 2, 'very-sick': 3 },
  dirty: { clean: 0, unknown: 0, dirty: 2, filthy: 3 },
};
// On equal severity: sick wins over dirty, dirty over hunger.
const POSE_ORDER = ['sick', 'dirty', 'hunger'];

export function assess(repo, { now = Date.now(), cfg = CONFIG } = {}) {
  const days = daysSince(repo.lastCommitAt, now);
  const copilot = repo.copilot ?? {};
  const deps = repo.deps ?? {};
  const needs = {
    hunger: hungerLevel(days, cfg),
    sick: sickLevel({ majorBehind: deps.majorBehind, botPrs: deps.botPrs }, cfg),
    dirty: dirtyLevel({ openIssues: repo.openIssues, copilotAssignedOpen: copilot.assignedOpen }, cfg),
  };
  const score = repo.copilot ? loveScore(copilot, cfg) : null;
  const joy = joyLevel(score, cfg);

  let special = null;
  if (repo.isEmpty) special = 'egg';
  else if (repo.isArchived) special = 'archived';

  let pose = 'content';
  let worst = 0;
  for (const need of POSE_ORDER) {
    const s = SEVERITY[need][needs[need]];
    if (s > worst) { worst = s; pose = need === 'sick' ? 'sick' : need === 'dirty' ? 'dirty' : needs.hunger; }
  }

  const unknown = Object.entries(needs).filter(([, v]) => v === 'unknown').map(([k]) => k);
  if (!repo.copilot) unknown.push('copilot');

  return {
    days,
    needs,
    score,
    joy,
    pose,
    special,
    unknown,
    partialDeps: Boolean(deps.partial),
    smiling: joy === 'happy' || joy === 'very-happy',
    dirt: dirtLoad({ openIssues: repo.openIssues, copilotAssignedOpen: copilot.assignedOpen }, cfg),
  };
}

// Which "room" of the zoo a creature lives in.
export function roomFor(a) {
  if (a.special === 'egg') return 'nursery';
  if (a.special === 'archived') return 'hibernation';
  if (a.smiling) return 'lounge';
  if (a.pose === 'sick') return 'sickbay';
  if (a.pose === 'dirty') return 'bath';
  if (a.pose === 'hungry' || a.pose === 'peckish') return 'snack';
  if (a.pose === 'starving') return 'nap';
  return 'garden';
}

export const ROOM_ORDER = ['lounge', 'garden', 'sickbay', 'bath', 'snack', 'nap', 'hibernation', 'nursery'];
