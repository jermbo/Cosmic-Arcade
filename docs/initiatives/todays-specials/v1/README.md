---
name: Today's Specials v1
description: "The plan for Today's Specials 1.0: the tabletop RPG on the arcade, with a rulebook and a table helper for one shared device."
altitude: initiative
tags:
  - todays-specials
---

[Wiki](../../../README.md) / Today's Specials v1

# Today's Specials v1

Today's Specials is a tabletop RPG with no game master. Your diner travels between worlds. The crew flips cards to build a job, explores, draws a dish together and presents it to the client. This version moves the game from the Astra-Opus project to the arcade and adds a table helper (`games/todays-specials`). The [spec](spec.md) holds the scope, and the [decision log](decision-log.md) records each choice.

## Goals

1. **The rulebook is on the arcade.** It reads well on a phone and it prints.
2. **One device runs the table.** The helper deals the cards, shows each result and keeps the count.
3. **Dishes live on.** You can draw on the screen, keep a Menu of dishes and share a poster.
4. **The mystery grows.** A chalkboard gives new clues after each session.
5. **Paper still works.** The real game needs only cards, paper and pencils.

## Build order

Each stage works on its own. Play-test after each one.

| Stage | What you get | Done when |
| ----- | ------------ | --------- |
| 1. Rulebook | The game page and the rules | All rules read well on a 375px screen |
| 2. Table helper | Cards, crew, job, explore, cook, present, solo play | A full session runs on a phone with no network |
| 3. Sketchbook and poster | Drawing on the screen and a shareable image | A crew draws a dish and shares its poster |
| 4. Menu and chalkboard | Dish history and the mystery clues | A second session shows the first dish and a new clue |
| 5. Printable pages | Rules and blank cards on paper | The pages print with no cut text |

## Not in 1.0

- Play on more than one device ([D2](decision-log.md#d2-one-shared-device)).
- Photos of paper drawings ([D3](decision-log.md#d3-draw-on-the-screen-or-on-paper)).
- Coins and a shop.
- The design history of the source: old drafts, design logs and revision history.
