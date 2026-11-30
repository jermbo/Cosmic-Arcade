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

## D7. One layout that fits any screen

**Date:** 2026-11-29

**Question:** How do the screens fit a phone and a desktop?

**Options:** A phone column on each screen, media queries for each screen size, an intrinsic layout with container queries.

**Choice:** An intrinsic layout. Parts wrap and size themselves, and a part that must change shape asks its container. No media query sets a layout.

**Reason:** The owner's rule: the game must look and work well on both.

## D8. Names come from a card too

**Date:** 2026-11-29

**Question:** How does a player get a name with no idea of their own?

**Options:** A random name button, a card flip like each other table.

**Choice:** A card flip. The suit picks the column and the rank picks the row, so each of the 52 cards gives its own name. There are tables for cooks, clients and places. The names are a draft that the owner edits.

**Reason:** The owner wants names to work like everything else in the game.

## D9. Which animations

**Date:** 2026-11-29

**Question:** Which motion makes a player say "ooh, that's nice"? A prototype showed three variants of four moments next to the game as it was.

**Options:**

| Moment | A | B | C |
| ------ | - | - | - |
| Card flip | Slide off a deck and bounce | Toss and spin | Slow reveal with a pencil ring |
| The diner lands | Drop and thump | Swoop and skid | Unfold like a pop-up book |
| Time is up | Rubber stamp | Marker scrawl | Tape and a swinging note |
| Cloche | Lifts by itself with steam | Swings open | The player drags it up |

**Choice:** Card flip B, the landing A, time is up C and the cloche A.

**Reason:** The owner's picks. The owner liked the dragged cloche, but players could miss that they must drag it.

## D10. Ask for each ingredient, and name it

**Date:** 2026-11-29

**Question:** How does the helper know which cards give an ingredient? Each card showed the same hint, next to a counter.

**Options:** Ask on each card and let the crew name it, ask with no names, let certain cards always give one.

**Choice:** Ask on each card, with a question written for that card, and let the crew name the ingredient. The name is optional.

**Reason:** The owner's pick. Not every card gives an ingredient, and a name connects exploring to cooking. The questions and the ingredient names are a draft that the owner edits.

## D11. The rules and the book live in the game

**Date:** 2026-11-29

**Question:** Where do the rules and the printable version live?

**Options:** On the website only, in the website and copied to the game, in the game with the website reading them.

**Choice:** In the game. The app shows the chapters and holds the printable book, a designed zine with cut-out cards and a folding pocket guide. The website reads the same chapters and links to the book.

**Reason:** The owner's rule: a player who installs the app must have the rules. The owner also wants a printed version so good that people print it twice.

## D12. Each game is its own restaurant

**Date:** 2026-11-29

**Question:** More than one game can be in progress at the same time. What does each game have of its own?

**Options:** Its own restaurant, one shared restaurant with several paused sessions, both.

**Choice:** Its own restaurant, with its name, crew, deck, paused session, Menu and chalkboard. The settings are shared.

**Reason:** The owner's pick. The chalkboard mystery and the Menu tell the story of one group, and two groups must not mix.

## D13. The helper sparks the idea, the player adjusts it

**Date:** 2026-11-29

**Question:** Who flips for a name that only fills in words?

**Options:** The player asks for each name, the helper fills one in and the player can change it.

**Choice:** The helper fills one in. The player keeps it, flips again or writes their own. It starts with ingredient names.

**Reason:** The owner's rule: the tool sparks ideas by itself, with the choice to adjust. A flip that is a moment of the game stays with the player.

## D14. Every section flips by itself

**Date:** 2026-11-29

**Question:** Where does the helper flip without a tap?

**Options:** Names only, names and the dish, every section.

**Choice:** Every section, and each result can be flipped again or changed. This widens D13.

**Reason:** The owner's rule: the tool sparks ideas by itself, with the choice to adjust. Two waits stay, so that nothing is spoiled: the first exploration card waits until the crew has seen the diner land, and the client reaction waits for the pitch. A crew with its own deck flips its own cards.
