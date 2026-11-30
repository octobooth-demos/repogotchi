# Repogotchi

**Every repo is a little creature.** Repogotchi turns the health of a GitHub repository into a Tamagotchi redrawn from the GitHub Copilot mascot: it gets hungry without commits, sick with outdated dependencies, dirty with open issues, and very happy when Copilot is clearly adopted.

**Live:** https://octobooth-demos.github.io/repogotchi/

Made by **Yohann**.

> 🇫🇷 **En bref.** Repogotchi transforme chaque repo GitHub en petite créature inspirée de la mascotte Copilot. Elle a faim quand il n’y a plus de commits, elle est malade quand les dépendances sont périmées, sale quand les issues s’accumulent, et très heureuse quand Copilot est bien adopté (PR ouvertes par l’agent, issues assignées à Copilot, revues, fichiers d’instructions). Le zoo montre les 81 repos publics de [helaili](https://github.com/helaili) ; le champ « Adopter un repo » lit n’importe quel repo public en direct. Interface en anglais et en français. Réalisé par Yohann.

## What you see

- **The zoo**: one creature per public repo of the zoo owner (default `helaili`), sorted into rooms by mood (Copilot lounge, playground, sick bay, bath, snack queue, nap room, hibernation, nursery). Each creature gets small deterministic variations from a hash of the repo name: one Copilot, many cousins.
- **The stage**: the selected creature, animated, with its props (one dirt pile per open issue, thermometer, outdated packages, low battery…), care links (feed, heal, clean, make happy) and a “why it feels this way” panel with the real numbers.
- **Adopt a repo**: type `owner/name` (or open `#owner/name`) to read any public repo live from the GitHub REST API.

## The rules

All thresholds live in [`src/config.mjs`](src/config.mjs).

| Need | Signal | Levels |
|---|---|---|
| Hungry | days since the last commit on the default branch | fed ≤ 30 · peckish 31–90 · hungry 91–365 · starving > 365 (reads as dozing, low battery) |
| Sick | dependencies ≥ 1 major behind, or open Dependabot/Renovate PRs | sick: 2+ deps or 3+ PRs · very sick: 6+ deps or 10+ PRs |
| Dirty | open issues (PRs excluded) | dirty 3+ · filthy 8+ · an open issue assigned to Copilot counts ½ |
| Copilot joy | Copilot-love score 0–100 | neutral < 10 · curious 10–34 · happy 35–64 · very happy 65+ |

**Copilot-love score** (max points): PRs opened by the Copilot coding agent 45 (log scale, saturates near 20) · merge rate of those PRs 10 · issues opened by or assigned to Copilot, each counted once, 25 (log, saturates near 10) · PRs reviewed by Copilot 10 (log, saturates near 5) · Copilot files 10 (`.github/copilot-instructions.md` 5, plus up to 5 across `AGENTS.md`, `.github/agents/`, `.github/instructions/`, `.github/prompts/`, `.github/workflows/copilot-setup-steps.yml`).

Needs stack. The pose follows the most severe need, but when Copilot joy is at least *happy* the creature keeps smiling and the problems stay visible. Missing data shows a **?** badge (unknown is never healthy). Go, Ruby and Maven projects only get the Dependabot signal and show a **partial** badge. Archived repos hibernate, empty repos are eggs, forks get a badge.

## Run it

No dependencies, no build step. Node 20+.

```sh
npm start          # static server on http://localhost:5173 (PORT=… to change)
npm test           # node:test suite
npm run refresh    # regenerate data/zoo.json (token from GITHUB_TOKEN or `gh auth token`)
npm run refresh -- --owner some-user   # build a zoo for another owner
```

## Data sources and limits

- **Zoo snapshot** (`scripts/refresh-zoo.mjs` → `data/zoo.json`): GitHub GraphQL in batches of 20 repos (last commit date, open issues, manifests, Copilot files) and the search API (Dependabot/Renovate PRs, `author:app/copilot-swe-agent` PRs, issues opened by (`author:`) or assigned to (`assignee:`) Copilot (each issue counted once), PRs reviewed by `app/copilot-pull-request-reviewer`). Outdated versions come from the npm registry (fallback `api.deps.dev`) and PyPI; when a registry is unreachable the dependency is marked unknown instead of failing. Moods are computed in the browser, so tuning the config needs no refresh.
- **Refresh**: [`refresh-zoo.yml`](.github/workflows/refresh-zoo.yml) runs daily (and on demand), commits the new snapshot and redeploys Pages. [`pages.yml`](.github/workflows/pages.yml) tests and deploys on every push to `main`.
- **Live adoption**: unauthenticated REST calls from the browser (6 to 8 search calls and a few core calls per repo). GitHub allows 10 searches per minute and 60 core calls per hour without a token, so calls are queued, results are cached in `localStorage` for one hour, and the page tells you when the limit resets. You can paste a token in the optional field; it stays in memory only and is never stored.

## Project layout

```
index.html            page shell (+ design contract comment)
src/config.mjs        every threshold
src/state/            scoring (needs, love score, rooms)
src/data/             GitHub REST client, manifests, semver-lite, deps check, zoo mapping
src/creature/         the SVG mascot and its mood animations
src/ui/               stage, zoo wall, descriptions, DOM helpers, styles
src/i18n/             English and French strings
scripts/              refresh-zoo (snapshot) and serve (static server)
tests/                node:test suite
```

See [PRODUCT.md](PRODUCT.md) for the product brief, [DESIGN.md](DESIGN.md) for the visual system and [AGENTS.md](AGENTS.md) for house rules.

---

Made by Yohann · Réalisé par Yohann
