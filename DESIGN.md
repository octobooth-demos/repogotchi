---
name: Repogotchi
description: Every GitHub repo is a little creature, redrawn from the Copilot mascot, living on a pale lilac day-care floor.
colors:
  ground: "#eceefb"
  ground-deep: "#dfe2f7"
  paper: "#ffffff"
  ink: "#141a4a"
  ink-soft: "#454c85"
  line: "#cfd3f0"
  action-blue: "#3450f0"
  action-blue-deep: "#2337c4"
  lavender: "#b8b1ff"
  joy-pink: "#e0457f"
  glow-cyan: "#29d3e8"
  error-red: "#a1173f"
  ok-green: "#0d6f52"
  unknown-amber: "#a26a00"
  hunger-amber: "#b7730a"
  sick-green: "#0f8a68"
  dirt-brown: "#7a6340"
  shell-lilac: "#d0b6ff"
  shell-violet: "#9283ff"
  shell-blue: "#3f5cff"
  shell-electric: "#1a72ff"
  visor-navy: "#071070"
  eye-cyan: "#7cf4ff"
typography:
  display:
    fontFamily: "ui-rounded, \"SF Pro Rounded\", \"Hiragino Maru Gothic ProN\", \"Arial Rounded MT Bold\", system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 2.6vw, 2.7rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "ui-rounded, \"SF Pro Rounded\", \"Hiragino Maru Gothic ProN\", \"Arial Rounded MT Bold\", system-ui, sans-serif"
    fontSize: "clamp(1.7rem, 2.6vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  title:
    fontFamily: "ui-rounded, \"SF Pro Rounded\", \"Hiragino Maru Gothic ProN\", \"Arial Rounded MT Bold\", system-ui, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 800
    lineHeight: 1.2
  speech:
    fontFamily: "ui-rounded, \"SF Pro Rounded\", \"Hiragino Maru Gothic ProN\", \"Arial Rounded MT Bold\", system-ui, sans-serif"
    fontSize: "clamp(0.95rem, 1vw, 1.1rem)"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "clamp(15px, 0.42vw + 10.5px, 19px)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.06em"
  mono:
    fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace"
    fontSize: "0.85rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  tag: "6px"
  control: "12px"
  chip: "14px"
  pod: "16px"
  card: "18px"
  speech: "20px 20px 20px 6px"
  room: "22px"
  pill: "999px"
spacing:
  page: "clamp(16px, 2.4vw, 40px)"
  gap-sm: "8px"
  gap-md: "12px"
  gap-lg: "clamp(20px, 3vw, 48px)"
components:
  button-primary:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.action-blue-deep}"
  care-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "8px 15px"
    height: "42px"
  care-button-urgent:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "8px 15px"
  input-repo:
    backgroundColor: "#f8f8ff"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "46px"
  adopt-card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "16px 18px"
  need-chip:
    backgroundColor: "rgb(255 255 255 / 0.7)"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "10px 12px"
  badge:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "3px 10px 3px 8px"
  speech-bubble:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.speech}"
    rounded: "{rounded.speech}"
    padding: "12px 16px"
  credit-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "6px 14px 6px 12px"
  lang-toggle:
    backgroundColor: "{colors.ground-deep}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "3px"
  lang-toggle-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  room:
    backgroundColor: "#e8e7fb"
    rounded: "{rounded.room}"
    padding: "12px 14px 8px"
  pod:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pod}"
    padding: "6px 4px"
  pod-selected:
    backgroundColor: "{colors.paper}"
---

# Design System: Repogotchi

## Overview

**Creative North Star: "The Copilot Day-Care"**

A bright, pale lilac day-care floor seen in an exhibition hall. One creature at a time stands on a soft spotlit stage on the left; the wall on the right is split into rooms where every other repo naps, plays or waits for a bath. Every creature is the same character, a glossy lavender-to-electric-blue helmet head with a navy visor and glowing cyan eyes, varied deterministically per repo: "one Copilot, 81 cousins".

The creature carries the meaning. Pose, eyes, colour cast and props (thought bubbles, thermometers, flies, hearts, confetti) are readable from 1–3 m before any text; chips, buttons and the "why" panel back them with real numbers in a quieter navy-on-white UI. Neglect reads as sleepy, never grim: dozing, dusty, faintly green, never broken or frightening. Unknown data is labelled with a "?" and is never drawn as healthy.

The chrome is light, rounded and tactile: white paper cards, pill buttons, dashed-edge credit sticker, tinted room floors. Navy ink, one action blue, pink only for Copilot joy, cyan only as glow.

**Key Characteristics:**
- Light theme only (`color-scheme: light`), built for a bright booth hall.
- Character first, numbers second: the SVG creature is the hero at up to 500px wide.
- Rounded system type (ui-rounded) for voice, system sans for reading, mono for data.
- Mood is always icon + word + colour, never colour alone.
- Zero external assets: system fonts, inline SVG, CSS only.

## Colors

A cool lilac ground with navy ink, a single saturated action blue, and mood colours reserved for state.

### Primary
- **Action Blue** (`action-blue`): the wordmark's "gotchi", the Adopt button, the one urgent care button, focus outlines, the selected pod ring. Deepens to **Action Blue Deep** on hover and for links.

### Secondary
- **Joy Pink** (`joy-pink`): Copilot love only: joy chip icon, joy marks on pods, the "why" joy heading, the joyful speech bubble ring (`#ffb3d4`). Hearts and heart eyes in the creature use the brighter `#ff6fae` / `#ff8cc6`.
- **Glow Cyan** (`glow-cyan`): light, not paint. The status-line dot, the credit dot (with a `#d4f7fc` halo), and inside the creature the eyes (`eye-cyan`), chin port and rim light.

### Tertiary (mood families)
- **Hunger Amber** (`hunger-amber`) on cream `#fff2d3` / edge `#f3cf7a`.
- **Sick Green** (`sick-green`) on mint `#d9f6ee` / edge `#8edfc6`.
- **Dirt Brown** (`dirt-brown`) on sand `#f2ebe0` / edge `#ccb999`.
- **Unknown Amber** (`unknown-amber`) with a dashed `#e7b75a` edge; the "?" badge sits on `#fff6e2`.
- **Error Red** (`error-red`) and **OK Green** (`ok-green`) for adopt-form messages only.

### Neutral
- **Lilac Ground** (`ground`): page floor, also `theme-color`. Two radial washes (`#f8f7ff` near the stage, `#e3e7ff` top-right) give it light.
- **Lilac Ground Deep** (`ground-deep`): language toggle track.
- **Paper** (`paper`): cards, speech bubble, badges, care buttons, selected pod.
- **Navy Ink** (`ink`) for text; **Soft Ink** (`ink-soft`) for secondary text, labels, descriptions.
- **Line** (`line`): hairlines, chip and button borders, the "why" divider.

### Creature palette
The sprite's own gradients: shell runs `shell-lilac` → `shell-violet` → `shell-blue` → `shell-electric`, shaded toward `#14157a`; visor `#0b1aa8` → `visor-navy` → `#050a4d` with a lilac-to-cyan rim; goggles cyan-to-blue frame around a deep blue lens; ear pods `#e3b6ff` → `#3b52ff`. Per-repo `hue-rotate` stays within ±22°, so every cousin remains in the lavender / electric-blue family.

### Room tints
Each room is a floor tint + inset edge + accent (icon and count):
Copilot lounge `#fde8f2 / #f8c0d9 / #b02a63`; Playground `#e1f6e9 / #b5e4c7 / #1d7a48`; Sick bay `#ddf4ef / #ace0d3 / #0f7a5e`; Bath time `#e1edfb / #b6cff0 / #275f9e`; Snack line `#fdf1d6 / #f0d491 / #8a5600`; Nap room `#e8e6fb / #cdc8f3 / #4f44a8`; Hibernation `#e9ebf2 / #cfd3e2 / #4b5170`; Nursery `#fbf1e2 / #ecd3ad / #85561a`; Adopted (live) `#e6ebff / #b9c5ff / action-blue-deep`.

### Named Rules
**The Cyan Is Light Rule.** Cyan never fills a surface or carries text; it glows (eyes, port, rim, status and credit dots).

**The One Urgent Blue Rule.** Only one care button per creature is filled blue: the care for its worst need. Everything else stays paper.

**The Pink Is Earned Rule.** Pink appears only where Copilot joy is real (happy or very happy, or Copilot-tagged issues).

## Typography

**Display Font:** ui-rounded (SF Pro Rounded, Hiragino Maru Gothic ProN, Arial Rounded MT Bold, system-ui)
**Body Font:** system-ui (-apple-system, Segoe UI, Roboto, Helvetica Neue, Arial)
**Label/Mono Font:** ui-monospace (SF Mono, Menlo, Consolas)

**Character:** The rounded face is the creature's voice and the brand's; the plain system sans does the reading; mono marks anything that is data (status line, `owner/name` input, issue numbers, counts, dependency versions). No web fonts.

### Hierarchy
- **Display** (800, `clamp(1.9rem, 2.6vw, 2.7rem)`, 1, −0.02em): the wordmark only.
- **Headline** (800, `clamp(1.7rem, 2.6vw, 2.6rem)`, 1.05): the staged repo's name, owner prefix in Soft Ink at 600.
- **Title** (800, 1–1.35rem, rounded): "The zoo" (1.35rem), "Adopt a repo" (1.1rem), "Why" summary (1.05rem), room names (1rem).
- **Speech** (600 rounded, `clamp(0.95rem, 1vw, 1.1rem)`, 1.35): the creature's line.
- **Body** (400, root `clamp(15px, 0.42vw + 10.5px, 19px)`, 1.5): descriptions capped at 62ch; why-panel lists at 0.9rem.
- **Label** (600, 0.72rem, 0.06em, uppercase): need-chip keys. Chip values are rounded 700 at 0.98rem.
- **Mono** (500–700, 0.78–0.95rem): status line, input, pile tags, room counts, versions.

### Named Rules
**The Rounded Voice Rule.** Anything the creature or brand "says" (wordmark, names, speech, titles, buttons) is rounded; anything you read at length is system sans.

## Layout

A day-care floor plan. Under 1000px a single column (stage, then wall). From 1000px a two-column grid `1.08fr / 1fr`: the stage column on the left, the wall (adopt card + zoo) on the right. When the viewport is also ≥760px tall, the stage column is sticky (`top: 12px`, own scroll, `max-height: 100vh − 24px`) so the selected creature stays in view while the rooms scroll.

Page padding is `clamp(16px, 2.4vw, 40px)`; column gap `clamp(20px, 3vw, 48px)`. The root font size scales with viewport (15–19px) so the booth display reads from a distance. The creature is `clamp(230px, min(31vw, 50vh), 500px)` wide.

Inside the stage: status line → figure (creature on an elliptical white floor glow, speech bubble top-right, issue piles along the bottom) → badges, name, description → four need chips in a row → care buttons → "why" panel in two columns. Rooms list pods in an auto-fill grid of `minmax(92px, 1fr)`.

At ≤640px: tagline hidden; top bar reorders (wordmark, language toggle, then credit); the speech bubble drops above the creature at full width; creature `min(64vw, 300px)`; need chips 2×2; why panel one column; care buttons stack full width; pods `minmax(78px, 1fr)` at 70px art; piles shrink to 42×36.

## Elevation & Depth

Mostly tonal, with soft navy-tinted shadows for things that float off the floor. Depth comes from paper on lilac, inset room edges, and the creature's own gradients, specular highlights and blurred ground shadow.

### Shadow Vocabulary
- **Card float** (`0 14px 40px -26px rgb(30 34 110 / 0.5), 0 0 0 1.5px #dcdff5`): adopt card.
- **Bubble float** (`0 10px 30px -14px rgb(30 34 110 / 0.45), 0 0 0 1.5px var(--line)`): speech bubble; joy variant swaps to a pink shadow and `#ffb3d4` ring.
- **Selected pod lift** (`0 0 0 2.5px var(--blue), 0 10px 24px -14px rgb(30 34 110 / 0.6)`).
- **Sticker** (`0 6px 16px -10px rgb(36 40 120 / 0.45)`): credit pill.
- **Toggle knob** (`0 2px 6px -2px rgb(36 40 120 / 0.35)`): active language.
- **Room edge** (`inset 0 0 0 1.5px var(--edge)`): rooms are flat floors, not cards.

### Named Rules
**The Navy Shadow Rule.** Shadows are always tinted navy-violet (`rgb(30 34 110)` family) and offset downward with negative spread; never neutral grey or black.

## Shapes

Everything is soft: no square corners anywhere. Radii grow with size: tags 6px, controls 12px, chips 14px, pods 16px, cards 18px, rooms 22px, and pills (999px) for buttons, badges, toggles and counts. The speech bubble has one tucked corner (`20px 20px 20px 6px`) pointing toward the creature. Borders are 1.5px; dashed borders mean "signature" (credit) or "unknown" (need chips). Issue piles are dirt mounds (rounded-top blob with two crumbs); Copilot-tagged piles are lavender with a twinkling yellow star.

## Components

### The Creature (signature)
A layered SVG redrawing of the Copilot mascot, built from one shared sprite (`#rg-sprite`) plus per-creature `<use>` trees. viewBox `-24 -30 288 262`.
- **Anatomy, back to front:** blurred ground shadow → ear pods (with a language-colour dot on the right ear) → goggle strap → helmet shell (gradient, shade, cyan rim line, specular) → face (visor with rim, scanline-masked glowing eyes, chin port) → goggles on top (two lenses and a bridge) → accessory → props.
- **Per-repo variation** (FNV-1a hash of the repo name): hue rotation −22…+22°, strap colour (`#29d3e8`, `#ff7aa8`, `#ffc94a`, `#5fe0a8`, `#ff9a5c`), accessory (none, antenna, sprout, bow, propeller, star, flower), goggle tilt ±4.8°, ear scale 0.9–1.1, language dot from GitHub's language colour or a hashed hue.
- **Faux 3D on stage:** pointer drives `--tx/--ty`; ears, face and goggles parallax at different depths, eyes glance via `--gx/--gy`.
- **Stage vs pod:** the stage plays every animation and the full prop set (thermometer, packages, smell lines, flies, confetti); pods only bob and blink, keep static props, and pause when off-screen.

### Mood language
| State | Eyes | Body & props |
|---|---|---|
| Neutral / content | arched cyan, blinking | gentle 4.2s bob |
| Curious | arched | yellow twinkle spark |
| Happy | `^ ^` arcs | dance bounce (1.6s), 2 floating hearts |
| Very happy | pink hearts | faster dance (1.1s), 4 hearts, spinning star halo, confetti |
| Peckish / hungry | small arches | thought bubble with a commit node and bowl (faint when peckish), tummy rumble |
| Starving | sleepy curves | slumped doze, low battery, "z Z" |
| Sick / very sick | green spirals | green colour cast and cheek flush, sway, eye glitch, thermometer, "v↓" packages floating up |
| Dirty / filthy | unchanged | grime blotches masked off the visor, smell wisps, orbiting flies (3 when filthy) |
| Archived | off | desaturated, dimmed, still; padlock and "z Z" |
| Egg (empty repo) | none | lavender egg with zig-zag crack and goggles, occasional rock |

Needs stack: a happy creature still shows its thermometer, grime and piles.

### Speech bubble
Paper, rounded 600 speech type, tucked bottom-left corner, `pop` entrance (500ms). Pink ring and shadow when the creature is smiling.

### Issue piles
Up to 9 linked dirt mounds along the stage floor, staggered heights, `#n` mono tag; a navy `+N` pill for the rest. Hover lifts and grows them slightly. Each is a real link with a full aria-label.

### Need chips
Four tiles (Hunger, Health, Cleanliness, Copilot love): icon spanning two lines, uppercase label key, rounded value. Translucent white at rest; when the need is a problem they take their mood family's tint, edge and icon colour; unknown gets a dashed amber edge and "?" icon. The joy chip appends the score (`Happy · 41`).

### Care buttons
Pill links (42px min height) to the fix on GitHub: Feed it a commit, Heal: update deps, Clean: triage issues, Make Copilot happy (hidden when already smiling). Paper with Line border; hover lifts 1px and borders blue. The worst need's care is filled Action Blue. Archived repos get only "Open on GitHub".

### Why panel
An open `<details>` under a Line divider: rounded 800 summary with a CSS chevron, then a 2-column grid of Copilot love, Hunger, Health, Cleanliness. Each lists real figures and a small Soft Ink rule line quoting the thresholds from `src/config.mjs`; outdated dependencies show in mono as `spec → latest`.

### Badges
Pill chips above the name: live, archived, empty, fork, unknown (amber on `#fff6e2`), partial. Live is blue on `#eef1ff`.

### Rooms and pods
Rooms are tinted floors (see Colors) ordered Adopted, Copilot lounge, Playground, Sick bay, Bath time, Snack line, Nap room, Hibernation, Nursery; empty rooms are omitted. Header: accent icon, rounded name, mono count pill, one-line description. Pods are transparent buttons (82px art, two-line clamped name, up to 3 mood marks); hover lifts 3px on a 50% white wash; selected (`aria-pressed`) becomes a paper card with a 2.5px blue ring and bold name.

### Adopt form
Paper card with Card float shadow. Title, mono `owner/name` input (46px, `#f8f8ff`, `#b9bde3` border, red border when invalid) beside the Adopt primary button; a polite live message line (Soft Ink, red error, green ok); a collapsible "Use a token" with a password field.

### Top bar
Wordmark "Repo**gotchi**" (gotchi in Action Blue), Soft Ink tagline, the credit pill, and the EN/FR segmented toggle pushed right.

### Credit pill
"Made by **Yohann**" / "Réalisé par **Yohann**": a paper sticker with a dashed lavender border (`#a9a3f5`), cyan dot, rounded 500 type with the name in 800 Ink, tilted −2.5°. Always in the first viewport.

### Status line
Mono Soft Ink line above the stage with a cyan dot; `role="status"`, `aria-live="polite"`.

### Motion

Easing `--ease: cubic-bezier(.22, 1, .36, 1)` for UI (200–220ms hovers, 500ms speech pop); `cubic-bezier(.2,.8,.2,1)` at 420–600ms for faux-3D parallax. Creature loops run 1.1–9s. Pod blink is staggered by `--delay`; off-screen pods pause via IntersectionObserver. Under `prefers-reduced-motion: reduce` every animation and transition collapses: creatures freeze in their pose, hearts, z's, packages and smell lines show statically, confetti is removed.

## Do's and Don'ts

### Do:
- **Do** let the creature carry state first: eyes, pose and props before any text.
- **Do** pair every mood colour with an icon and a word (chips, marks, room headers, badges).
- **Do** show missing data as "?" (dashed amber edge, unknown badge), never as a content creature.
- **Do** keep every cousin inside the lavender / electric-blue family (hue shift ±22° max) and draw it from the shared sprite.
- **Do** render GitHub text with `textContent` and keep focus visible (3px Action Blue outline, 3px offset).
- **Do** keep hit targets ≥42px for care buttons and ≥44×36px for the language toggle.

### Don't:
- **Don't** add a dark theme, web fonts, CDN assets or raster mascot images.
- **Don't** make neglect grim: no skulls, alarm-red warnings or broken creatures; starving dozes, archived sleeps.
- **Don't** fill more than one care button with blue.
- **Don't** use cyan as a fill or text colour, or pink for anything but Copilot joy.
- **Don't** use neutral grey or black shadows.
- **Don't** convey a mood with colour alone.
