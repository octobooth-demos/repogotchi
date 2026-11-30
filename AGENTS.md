# Agent guide

Repogotchi is a static, dependency-free site: every GitHub repo is a creature redrawn from the Copilot mascot. Read [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) before changing the UI.

## House rules

- **No dependencies, no build step.** Plain HTML, CSS and ES modules with relative imports; Node built-ins only in `scripts/`; tests use `node:test`. No CDNs, no web fonts, no external assets.
- **Relative URLs only.** The site is served from `/repogotchi/` on GitHub Pages.
- **Thresholds live in `src/config.mjs`.** Never hard-code a threshold elsewhere. Moods are computed in the browser from raw numbers in `data/zoo.json`.
- **Untrusted text.** Render every GitHub-derived string with `textContent` (use `h()` from `src/ui/dom.mjs`), never `innerHTML`. Links to GitHub go through `safeGithubUrl`. Validate `owner/name` with `REPO_PATTERN`.
- **Tokens** are kept in memory only: never persist, log or commit them.
- **Unknown is never healthy.** Missing data shows a “?” badge, not a happy creature.
- **Two languages.** Every UI string goes through `t()` with a key in both `src/i18n/en.mjs` and `src/i18n/fr.mjs` (a test checks parity). The name “Yohann” in the credit stays as is.
- **Accessibility.** Keyboard reachable, visible focus, icon plus text (never color alone), AA contrast, `prefers-reduced-motion` respected.
- **Mascot.** Draw it in SVG; never commit reference images of the character.

## Commands

```sh
npm start        # http://localhost:5173
npm test
npm run refresh  # needs GITHUB_TOKEN or a logged-in gh
```

Run `npm test` before every commit.
