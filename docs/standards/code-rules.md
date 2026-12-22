---
title: Code rules
summary: "The code rules of this project that differ from the baseline of the code-standards skill."
updated: 2026-12-18
---

# Code rules

Each rule that this page does not name stays as the baseline tells it.

## Which files get the frontend rules

Changes: the scope of the frontend rules (`native-first`, `accessible`, `bem`, `tokens`, `intrinsic-layout`, `touch-first`, `content-first`, `long-content`, `motion`).

The frontend rules apply to a screen that HTML and CSS draw. A screen that an engine draws on a canvas, such as Phaser, Three.js or Godot, gets the core rules only. Inside a canvas there is no element, no class and no container query.

A game that mixes the two follows the frontend rules for its HTML parts, such as a menu in the DOM over the canvas.

## Rules of a game project

Changes: where a rule change can live.

A game project can have its own `code-rules.md` in its folder. For the files of that project, it wins over this page and over the baseline. With no such file, the project follows this page.

## Background pause

Changes: adds a rule for every game with sound or timers.

A phone keeps a home-screen app's sound alive until the app is closed. So a game stops its sound and timers when it goes to the background (screen locked, app switched, tab hidden). Use `@arcade/app-life` (`games/app-life`). The [Background pause](../initiatives/arcade/background-pause/README.md) page tells why and which games use it:

- On sleep: suspend the `AudioContext`, stop music timers, pause a running level, save.
- On wake: resume sound only through `resumeContext`, start the music again, reset the frame clock.
- Use `every` for a `setInterval` that should stop in the background, such as the update check.

Kerplunk has no bundler, so its `npm run kit` copies the package to `src/kit/app-life/`.

## Battery

Changes: adds a rule for every game.

A still screen does no work: no frames, no timers, a resting sound engine. Read [Performance](performance.md) before you build a game, and pass its checklist before a release. Use `frameLoop`, `restWhenQuiet` and the idle pause from `@arcade/app-life`.
