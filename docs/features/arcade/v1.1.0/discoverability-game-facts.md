---
name: See what a game is at a glance
description: "Each game shows its cabinet number, its readiness from the version, the Mobile ready and Installable badges, and its categories."
tags:
  - arcade
persona: the visitor
depends-on: []
status: ready
---

[Wiki](../../../README.md) / [Discoverability 1.1.0 stories](discoverability-stories.md) / See what a game is at a glance

# See what a game is at a glance

As the visitor, I want each game to show its cabinet number, how ready it is, where it plays and what kind of game it is, so that I can pick a game without opening each one.

## Requirements

1. Readiness comes from the `version` in the `package.json` of the game project
   - a. Below 1.0.0 is a prototype, pre-releases included (`0.9.0-beta`)
   - b. 1.0.0 and up is ready
   - c. An entry with no build is an idea
   - d. `status` is removed from each entry with a build. It stays only for an entry with no build, with the value `idea`
   - e. The counts on the home page and on `/games/` count ready games and prototypes from the version
2. A game is mobile ready when its `platforms` include `mobile`
   - a. Before this story is built, the owner checks the 14 entries with `mobile`, and removes it where a game does not play well on a phone
3. A game is installable when its game project has `arcade.installable: true`
   - a. These 10 game projects get the flag: Bobble, Flippity, Hueway, Idle Orbit, Kerplunk, Merge Conflict, Mozzi, Solitary, Today's Specials, Wordkin
4. Categories come from a fixed list in code: Puzzle, Cozy, Classic, Strategy, Idle, Incremental, Resource Management, Action, Driving, Adventure, Creepy, Cards, Daily, TTRPG, GM-less
   - a. Each entry gives one or more in a new field `categories`, as the table of decision 5 tells
   - b. A name that is not on the list stops the build of the site, and the error names the entry
   - c. The field `tags` is removed from the schema and from each entry
5. Each game has a cabinet number: its place by `date`, oldest first, ties A to Z by title
   - a. The site computes it. The entry has no field for it
   - b. It replaces the number of the A-to-Z place everywhere that number shows today
6. The card at `/games/` shows the cabinet number, the version (such as "v1.0.0") or "Prototype", a Mobile ready badge, an Installable badge, and the categories
7. The game page shows the cabinet number and the version or "Prototype" in its meta line
   - a. The facts panel shows Version, Categories and Installable, next to Platforms and Inputs
8. The home strip shows the cabinet number, the version or "Prototype", and the two badges. No categories
9. On a 375px screen, the badges wrap under the meta line, and nothing scrolls sideways

## Acceptance criteria

1. GIVEN Wordkin is at version 1.0.0 WHEN the visitor opens `/games/` THEN the card of Wordkin shows "v1.0.0"
2. GIVEN Idle Orbit is at version 0.9.0-beta WHEN the visitor opens `/games/` THEN the card of Idle Orbit shows "Prototype"
3. GIVEN Crash Report is at version 0.1.0 WHEN the visitor opens its game page THEN the meta line shows "Prototype"
4. GIVEN today's versions WHEN the visitor opens `/games/` THEN the counts are 8 ready games and 7 prototypes
5. GIVEN Exit 0 has `platforms: [desktop]` WHEN the visitor opens `/games/` THEN the card of Exit 0 has no Mobile ready badge
6. GIVEN Mozzi is installable and mobile ready WHEN the visitor opens `/games/` THEN the card of Mozzi shows both badges
   - a. AND the card of Crash Report shows Mobile ready and no Installable badge
7. GIVEN Today's Specials has the categories Cozy, TTRPG and GM-less WHEN the visitor opens its game page THEN the facts panel shows "Cozy, TTRPG, GM-less" and Installable
8. GIVEN an entry with the category "Racing" WHEN the owner runs `npm run check` THEN the check fails and names the entry
9. GIVEN today's dates WHEN the visitor opens `/games/` THEN Idle Orbit (2026-11-09) is cabinet 1 and Merge Conflict (2026-11-30) is cabinet 15
   - a. AND Crash Report, Crystal Siege, Nulldrift and Planet Hop (all 2026-11-22) are cabinets 2, 3, 4 and 5
10. GIVEN the home page WHEN the visitor opens the strip of Kerplunk THEN it shows cabinet 10, "v2.1.1" and both badges, and no categories
11. GIVEN a 375px screen WHEN the visitor opens `/games/` THEN the badges of Mozzi wrap inside its card, and the page does not scroll sideways

## Depends on

None.

## Architecture

- [Spec, scope 1 to 6, except 6 c](../../../initiatives/arcade/discoverability/spec.md)
- [Game entry](../../../architecture/game-entry.md)
- [Game project](../../../architecture/game-project.md)
- [Build link](../../../architecture/build-link.md)
- [Tabletop games](../../../architecture/tabletop-games.md)
- [Front door](../../../architecture/front-door.md)
- [Glossary](../../../glossary.md)
