---
title: Moonstone
tagline: Swap carved stones, line up three and fill the moon with light.
status: prototype
date: 2026-12-21
palette:
  base: "#2B2350"
  shape: "#FFD98A"
  ink: "#F6F1FF"
kind: video
build: "moonstone"
platforms: [desktop, mobile]
inputs: [mouse, keyboard, touch]
tags: [match-3, puzzle, cozy, pwa]
---

I wanted the match-3 game everybody knows, with no ads and no energy meter telling me to come back in 20 minutes. Swap two stones, line up three, and they pop.

There's a moon over the board, cut from one big moonstone. Everything you clear fills it with light. When it's full it drops a free moonstone.

## Modes

| Mode    | What you get |
| ------- | ------------ |
| Classic | Play until there are no moves left. |
| Timed   | 60 seconds. Making specials adds more, and the clock waits while stones fall. |
| Zen     | No clock and no losing. If you run out of moves, the board mixes itself. |

## Specials

| Special   | Make it with | What it does |
| --------- | ------------ | ------------ |
| Comet     | 4 in a line  | Clears a row or a column. The tail shows which way. |
| Supernova | An L, T or plus shape | Clears everything around it. |
| Moonstone | 5 in a line, or a full moon | Swap it with a stone to clear that stone everywhere. |

Swap two specials with each other for a bigger blast.

## Controls

- **Touch or mouse:** swipe a stone, or tap one and then its neighbor.
- **Keyboard:** arrows move, Enter or Space picks a stone up, an arrow swaps it, Esc pauses.
