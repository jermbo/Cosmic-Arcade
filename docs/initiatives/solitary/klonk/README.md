---
name: Klonk
description: "The plan for Klonk: a short roguelike run of Klondike tables, with streak scoring, passes through the stock, a push-your-luck cash out, a shop of packs and boss tables."
altitude: initiative
tags:
  - solitary
---

[Wiki](../../../README.md) / Klonk

# Klonk

Solitary (`games/solitary`) plays Klondike, Spider and FreeCell with the standard rules. Klonk is a new mode on the title screen. It takes plain Klondike and makes it a short run: each table has a score target, 3 passes through the stock, and a shop between tables where Coins buy packs of Charms, Tricks and card upgrades. The [decision log](decision-log.md) records each choice, the [spec](spec.md) holds the agreed scope and the numbers, the [catalog](catalog.md) lists every Charm, Trick, upgrade and boss, and the play each one is there to push, and the [play-test commands](play-test-commands.md) page lists the console commands for testing.

## Goals

1. **Short and quick.** A run is 9 tables, about 20 to 30 minutes. A table ends when you cash out, not when all 52 cards are home.
2. **Every pass is a choice.** Drawing is free, but turning the stock over ends a streak. Send a card home now, or save it for a bigger pass?
3. **Builds that grow.** Charms, Tricks and upgrades stack up, and the numbers climb fast.
4. **Numbers are data.** Charms, Tricks, upgrades, bosses, targets and prices live in data files, so the owner can tune them after play-tests.
5. **Klondike stays Klondike.** The table rules are the classic rules. The spice sits on top.

## The loop

| Step | What happens |
| --- | --- |
| Table | A fresh Klondike deal, with a target and 3 passes. Reach the target: no need to finish the deal |
| Streak | Cards sent home in one pass make one streak. Turning the stock over cashes it in: points × mult |
| Target | Reach the target, then cash out or push on for more Coins |
| Shop | 3 packs. Buy as many as you can afford |
| Boss | Every 3rd table has a rule twist, shown before you play |

## What is in this version

- Klonk on the title screen, on Klondike tables, phone first.
- Streak scoring, passes and the push-your-luck cash out.
- A run of 3 sets (9 tables), then endless.
- A shop screen with packs of Charms, Tricks and upgrades.
- Boss tables, with twists that hit your build from set 2.
- A save after every move.
- A tutorial: a rigged practice table with a coach, then a look at the shop.
- The starter set of content in the [catalog](catalog.md).

## Not in this version

- Spider and FreeCell tables.
- New art. Klonk uses Solitary's deck and a plain HUD. The look grows over time.
- Cards beyond the 52: extra cards, duplicates or a joker card.
- The hidden cheats. They stay in the classic games.
