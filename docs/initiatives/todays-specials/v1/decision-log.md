---
name: Today's Specials v1 decisions
description: "The decision log of Today's Specials v1: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - todays-specials
parent: README.md
---

[Wiki](../../../README.md) / [Today's Specials v1](README.md) / Decisions

# Today's Specials v1 decisions

## D1. Build all of it

**Date:** 2026-11-29

**Question:** How big is version 1?

**Options:** The rulebook only, the rulebook and a table helper, all features.

**Choice:** All features: the rulebook, the table helper, the sketchbook, the dish poster, the Menu, the living chalkboard, solo play and printable pages.

**Reason:** The owner wants the full idea.

## D2. One shared device

**Date:** 2026-11-29

**Question:** How do people play with the helper?

**Options:** One shared device, one phone for each player, one device now with sync later.

**Choice:** One shared device that the players pass around.

**Reason:** It works with no server and no network, and it also covers solo play.

## D3. Draw on the screen or on paper

**Date:** 2026-11-29

**Question:** Where do the players draw the dish?

**Options:** The player's choice with photos, the screen only, paper only.

**Choice:** The screen or paper, with no photos. A screen drawing is saved with its dish. A paper dish is saved with its name, cards and client reaction.

**Reason:** The owner wants both ways and no photo step.

## D4. One cooking card for each ingredient

**Date:** 2026-11-29

**Question:** How many cooking cards does the crew flip? The source pages disagree.

**Options:** One for each ingredient with at least one for each player, one for each ingredient, one for each player.

**Choice:** One card for each ingredient. The players take turns, one at a time. A solo player takes one ingredient at a time.

**Reason:** The owner's rule. Exploration sets the size of the dish.

## D5. A messy sketchbook look

**Date:** 2026-11-29

**Question:** What does the game look like?

**Options:** The living kitchen, a messy sketchbook, a neon space diner.

**Choice:** A messy sketchbook: paper, pencil lines, tape and index cards.

**Reason:** It is a good start. It will change after play tests.

## D6. One copy of each card table

**Date:** 2026-11-29

**Question:** The rulebook and the table helper both show the card tables. Where do the tables live?

**Options:** In the rulebook pages, in the game project, a copy in each.

**Choice:** One data file in the game project, `src/data/tables.json`. A script writes the tables into the rulebook pages, and the game build checks that they match.

**Reason:** The site and a game share no code. A copy in each place would drift.
