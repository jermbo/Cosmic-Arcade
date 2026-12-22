---
name: Solitary hidden cheats
description: "The plan for three hidden cheats in Klondike: Tuck, Wild and Reshuffle. The player finds them by trying things."
altitude: initiative
tags:
  - solitary
---

[Wiki](../../../README.md) / Solitary hidden cheats

# Solitary hidden cheats

Solitary (`games/solitary`) plays Klondike, Spider and FreeCell with the standard rules. Too many Klondike deals in a row end stuck, with no way out. This initiative adds three hidden cheats to Klondike so a stuck deal has a way out. The player finds each cheat by trying a gesture. The [decision log](decision-log.md) records each choice, and the [spec](spec.md) holds the agreed scope.

## Goals

1. **Fewer stuck deals.** A player who is stuck has a small way out.
2. **Found, not taught.** The game does not list the cheats. A player finds them by trying things.
3. **The base game stays the base game.** No new modes. Draw 1 and Draw 3 keep their rules. The cheats sit on top.

## The cheats

| Cheat | Gesture | What it does |
| --- | --- | --- |
| **Tuck** | Drag a lone card onto the stock | The card goes under the stock, and the next stock card is dealt |
| **Wild** | Long-press a face-up card | The card goes on either color, and either color goes on it, until it reaches a foundation |
| **Reshuffle** | Long-press the stock | The stock and waste are shuffled into a new order |

## What is in this version

- The three cheats, in Klondike Draw 1 and Draw 3.
- A limit of uses for each cheat, in one data file. Each starts at once a game.
- A toast that names a cheat the first time the player finds it.
- A win with a cheat counts, but sets no best.
- A quiet nudge: when the player is stuck, a cheat they have not found gives a small wiggle.

## Not in this version

- Cheats in Spider and FreeCell.
- Keyboard gestures for Wild and Reshuffle. Tuck works from the keyboard: pick up a lone card and put it on the stock.
- The Balatro-style run mode. It is the next initiative, after the owner plays the cheats.
