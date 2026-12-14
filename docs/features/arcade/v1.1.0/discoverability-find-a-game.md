---
name: Find a game on the list
description: "The list of games filters by Ready, Mobile ready, Installable and one category, sorts three ways, and has a Surprise me button."
tags:
  - arcade
persona: the visitor
depends-on: [discoverability-game-facts]
status: ready
---

[Wiki](../../../README.md) / [Discoverability 1.1.0 stories](discoverability-stories.md) / Find a game on the list

# Find a game on the list

As the visitor, I want to filter and sort the list of games, or let it pick one for me, so that I find a game that fits my device and my mood.

## Requirements

1. The list at `/games/` has three toggles: Ready, Mobile ready, Installable
2. The list has a row of category chips. One category is on at a time. A tap on the chip that is on turns it off
   - a. Each chip shows its count of games, for the other filters that are on
3. All filters that are on combine with AND
4. The filters live in the URL query, such as `/games/?category=puzzle&installable`
   - a. A copied URL opens the same filtered list
   - b. The back button goes back to the previous filters
   - c. The names in the query stay the same after they are published, because shared links hold them
5. An empty result shows one line and a button that clears the filters
6. The list has three sorts: A to Z, Newest, Most ready
   - a. A to Z is the default
   - b. Newest sorts by `date`, newest first. A tie sorts A to Z
   - c. Most ready sorts by version, highest first, then A to Z
   - d. An idea (no version) goes to the end of Most ready (not confirmed)
7. A "Surprise me" button opens the game page of a random game
   - a. On `/games/`, it sits next to the sort and picks from the games that the filters show
   - b. On the home page, it sits next to "All games" and picks from all games
   - c. It never picks the page the visitor is on
8. With no script, the page shows the whole list A to Z, and "Surprise me" is hidden
9. On a 375px screen, the toggles, the chips and the sort fit with no sideways scroll of the page

## Acceptance criteria

1. GIVEN the 15 games WHEN the visitor turns on Installable and taps Puzzle THEN the list shows Hueway, Kerplunk, Mozzi and Wordkin
2. GIVEN the 15 games WHEN the visitor turns on Ready and taps Creepy THEN the list shows the empty line and the clear button
   - a. AND a tap on the clear button shows all 15 games
3. GIVEN Installable is on WHEN the visitor looks at the chips THEN Cozy shows 7 and Idle shows 2
   - a. AND with Ready on too, Idle shows 1 (Merge Conflict)
4. GIVEN the visitor opens `/games/?category=puzzle&installable` THEN the list shows Hueway, Kerplunk, Mozzi and Wordkin, and Installable and Puzzle are on
5. GIVEN the visitor tapped Puzzle and then Cozy WHEN the visitor presses back THEN Puzzle is on again
6. GIVEN the 15 games WHEN the visitor picks Most ready THEN the list starts with Kerplunk, Mozzi, Bobble, Flippity
   - a. AND Idle Orbit (0.9.0-beta) is the first prototype
7. GIVEN the 15 games WHEN the visitor picks Newest THEN the list starts with Merge Conflict, Bobble, Today's Specials
8. GIVEN Cozy is on WHEN the visitor taps "Surprise me" THEN a game page of one of the 7 Cozy games opens
9. GIVEN the home page WHEN the visitor taps "Surprise me" THEN the game page of one of the 15 games opens
10. GIVEN scripts are off WHEN the visitor opens `/games/` THEN all 15 games show A to Z, and no "Surprise me" button shows

## Depends on

- [See what a game is at a glance](discoverability-game-facts.md): the filters and Most ready need readiness, the marks and the categories

## Architecture

- [Spec, scope 7, 8 and 11](../../../initiatives/arcade/discoverability/spec.md)
- [Front door](../../../architecture/front-door.md)
- [Game URLs](../../../architecture/game-urls.md)
