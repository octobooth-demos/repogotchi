// Every threshold that drives a creature's mood lives here. Tune freely:
// the snapshot stores raw numbers, moods are computed in the browser.
export const CONFIG = Object.freeze({
  // Days since the last commit on the default branch.
  hunger: { fedMaxDays: 30, peckishMaxDays: 90, hungryMaxDays: 365 },

  // Outdated dependencies (at least one major behind) or open Dependabot/Renovate PRs.
  sick: {
    sick: { majorBehind: 2, botPrs: 3 },
    verySick: { majorBehind: 6, botPrs: 10 },
  },

  // Open issues (PRs excluded). An open issue assigned to Copilot counts for copilotWeight.
  dirty: { dirty: 3, filthy: 8, copilotWeight: 0.5 },

  // Copilot-love score (0-100) to joy level.
  joy: { curious: 10, happy: 35, veryHappy: 65 },

  // Copilot-love score: maximum points per signal. Log-scaled signals reach
  // their max at `saturateAt`.
  love: {
    prs: { max: 45, saturateAt: 20 },
    merged: { max: 10 },
    assigned: { max: 25, saturateAt: 10 },
    reviews: { max: 10, saturateAt: 5 },
    instructionsFile: 5,
    otherFiles: { max: 5, perFile: 2.5 },
  },

  // Default zoo owner for scripts/refresh-zoo.mjs.
  defaultOwner: 'helaili',

  // Live "adopt a repo" mode.
  live: {
    cacheTtlMs: 60 * 60 * 1000,
    requestTimeoutMs: 12000,
    maxDepsChecked: 40,
    maxIssuePiles: 9,
  },
});
