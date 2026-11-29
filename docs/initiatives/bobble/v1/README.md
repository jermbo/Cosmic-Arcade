---
name: Bobble v1
description: "The plan for Bobble 1.0: cozy Battleship against the computer, with sonar ripples, charms, Coins and a shop."
altitude: initiative
tags:
  - bobble
---

[Wiki](../../../README.md) / Bobble v1

# Bobble v1

Bobble (`games/bobble`) is a Battleship game for the arcade. You and the computer each hide a fleet of toy boats on a 10×10 harbor. You take turns casting lanterns at each other's harbor. Sink the whole fleet to win. The look comes from the [cozy kit](../../arcade/cozy-kit/README.md). The [decision log](decision-log.md) records each choice, and the [spec](spec.md) holds the agreed scope.

## Goals

1. **Classic Battleship, done well.** It's clear on a phone: you can see both harbors at once, and every hit, miss and sink is easy to read.
2. **Three levels of rival.** Easy, Medium and Hard change only how smart the computer's guesses are.
3. **Two small twists.** Sonar ripples make a miss useful. Charms reward each sink.
4. **Coins and a shop.** Wins buy cozy kit themes and boat paint sets.
5. **A PWA.** It installs as an app and plays offline, like the other cozy games.

## What is in 1.0

- A 10×10 board and the classic fleet of five boats (5, 4, 3, 3, 2).
- Drag-and-drop placement, with tap to rotate and a Shuffle button.
- Sonar ripples and charms (Flare, Spyglass, Gull), the same for both sides.
- Both harbors stacked on one screen during play.
- Coins, a shop of themes and paint sets, and stats for each level.
- A game in progress is saved. The title screen shows **Continue**.

## Not in 1.0

- Tide shifts (boats that move), shaped fleets, a daily harbor, and the solo logic mode.
- Pass and play, and online play ([D3](decision-log.md#d3-only-against-the-computer)).
- Sound packs.
