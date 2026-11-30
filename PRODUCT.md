# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Booth visitors** walking past a GitHub booth. The site runs full-screen on a booth display seen from 1–3 m in a bright exhibition hall; people glance, read the creatures, smile, and sometimes step closer to try their own repo.
- **Developers curious about their own repository**, who open the same site on a laptop or phone, type `owner/name`, and want to know how their repo "feels" and what to do about it.

## Product Purpose

Repogotchi turns repository health into a creature people read and smile at instantly. Each public repository is a small creature, a cousin of the GitHub Copilot mascot: it gets hungry when nobody commits, sick when dependencies are outdated, dirty when issues pile up, and very happy when Copilot is clearly adopted (Copilot coding-agent PRs, issues assigned to Copilot, Copilot reviews, Copilot instruction files).

Success: a passer-by understands a creature's state in a couple of seconds without reading numbers, and the "why" panel then backs every state with real figures and a link to the fix on GitHub.

## Positioning

Not a dashboard or a gauge: a living character whose body language encodes the same signals a maintainer would check. Copilot adoption is a first-class source of joy, so the product doubles as a friendly showcase of Copilot being used for real in a repo.

## Operating Context

- Default content: a zoo snapshot of all public repositories of one owner (default `helaili`, 81 repos), refreshed daily by a GitHub Actions workflow and served as `data/zoo.json` from GitHub Pages under `/repogotchi/`.
- Live "adopt a repo": the browser queries the public GitHub REST API unauthenticated (10 searches/min, 60 core calls/h), with a cache and an optional in-memory token.
- Shown on a booth screen unattended for long periods; also visited on personal laptops and phones.

## Capabilities and Constraints

- Needs stack: hungry, sick and dirty can coexist; Copilot joy can coexist with problems (the creature smiles AND the problem props stay visible). Missing data is never shown as healthy: it gets a "?" badge.
- Thresholds live in a single config file (`src/config.mjs`).
- Dependency checks: npm and PyPI are checked for real; Go/Ruby/Maven only via Dependabot signal ("partial" badge).
- Public repositories only. No life-stage evolution, no history over time.
- Plain HTML/CSS/JS, ES modules, zero dependencies, no build step, no external fonts or CDNs.
- UI in English and French with a toggle.

## Brand Commitments

- The creature is a redrawing (vector, layered SVG) of the GitHub Copilot mascot character: chubby helmet-shaped robot head, lavender-to-electric-blue glossy shell, goggles on top, dark navy visor with two small glowing cyan arched eyes, round ear pods, glowing cyan chin port. The reference image is never embedded or committed.
- Every repo creature is a deterministic variation of that one character ("one Copilot, 81 cousins").
- Credit: "Made by Yohann" / "Réalisé par Yohann", visible in the first viewport as a signature, plus `meta name="author"`.

## Evidence on Hand

- Real data from the GitHub API for the owner's public repos (snapshot in `data/zoo.json`). No invented statistics, testimonials, or claims.

## Product Principles

1. Read it from across the room: state is carried by the creature's body, face and props before any text.
2. Neglect reads as sleepy, never grim: most repos are old, and the zoo must stay delightful.
3. Every state is explainable: the "why" panel shows the real numbers and links to the fix.
4. Unknown is not healthy: missing data is labelled, never hidden.
5. Copilot joy is visible and earned by real usage signals.

## Accessibility & Inclusion

WCAG AA contrast, full keyboard navigation with visible focus, an `aria-live` status line, icon plus text (never color alone), `prefers-reduced-motion` respected, English and French.
