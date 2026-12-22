---
name: Discoverability spec
description: "The scope of discoverability: readiness from the version, mobile ready and installable marks, categories, filters, sorts, cabinet numbers, New and Updated badges, an install page and Surprise me."
altitude: initiative
tags:
  - arcade
  - pwa
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Discoverability](README.md) / Spec

# Discoverability spec

Project: `arcade`. The words are in the [glossary](glossary.md). Each line names its decision in the [decision log](decision-log.md).

## The problem

A visitor on a phone opens the list of games and wants a game that is finished, plays well on a phone, and can go on the home screen. Today no page tells which games are ready, which are mobile ready, or which are installable. The list has one order, A to Z, with no filters, and the tags of a game show nowhere.

## The solution

Each game shows its version, its marks and its categories, and the list of games can be filtered and sorted. For example, a visitor taps the Installable toggle and the Puzzle chip, and sees Hueway, Kerplunk, Mozzi and Wordkin. Each card shows "v1.0.0" or "v2.0.0", and the Mobile ready and Installable badges. The visitor opens Mozzi, reads "Install a game", and adds it to the home screen.

## In scope

1. Readiness comes from the version of the game project (decision 3)
   - a. Below 1.0.0 is a prototype, pre-releases included (3 a)
   - b. 1.0.0 and up is ready (3)
   - c. An entry with no build is an idea. The `status` field remains only for this case (3 b)
   - d. The counts on the home page and on `/games/` count ready games and prototypes from the version (3)
2. A game is mobile ready when its platforms include mobile (decision 2)
3. A game is installable when its game project says so (decision 1 b)
   - a. The 10 games with the `pwa` tag today are installable: Bobble, Flippity, Hueway, Idle Orbit, Kerplunk, Merge Conflict, Mozzi, Solitary, Today's Specials, Wordkin (1 b)
4. Categories come from a fixed list, and each game has one or more (decisions 4, 5)
   - a. The list: Puzzle, Cozy, Classic, Strategy, Idle, Incremental, Resource Management, Action, Driving, Adventure, Creepy, Cards, Daily, TTRPG, GM-less (5, 5 b)
   - b. Each of the 15 games has the categories of the table in decision 5 (5)
   - c. A name that is not on the list stops the build of the site (4)
   - d. Tags are removed (4)
5. Each game has a fixed cabinet number, by date, oldest first; a tie sorts A to Z (decision 8)
   - a. The card and the game page show it (8)
6. The version, the marks and the categories show on each game (decision 9)
   - a. The card at `/games/`: the version or "Prototype", the Mobile ready and Installable badges, the categories (9 a)
   - b. The game page: the facts panel shows Version, Categories and Installable, next to Platforms and Inputs (9 b, 9 d)
   - c. The game page of an installable game: a short note next to Play that it can go on the home screen, with a link to the install page (9 b, 10)
   - d. The home strip: the version and the two badges, no categories (9 c)
   - e. On a 375px screen, the badges wrap under the meta line (9 d)
7. The list at `/games/` has filters (decision 6)
   - a. Three toggles: Ready, Mobile ready, Installable (6)
   - b. A row of category chips; one category at a time (6)
   - c. All filters on at once combine with AND (6)
   - d. The filters live in the URL, so a filtered list can be shared and the back button keeps it (6 a)
   - e. An empty result shows one line and a button that clears the filters (6 b)
   - f. Each category chip shows its count of games, for the other filters that are on (6 c)
   - g. With no script, the page shows the whole list (6 a)
8. The list at `/games/` has three sorts: A to Z, Newest, Most ready (decision 7)
   - a. A to Z is the default (7)
   - b. Newest sorts by date, newest first; a tie sorts A to Z (7 a)
   - c. Most ready sorts by version, highest first, then A to Z (7)
   - d. An idea goes to the end of Most ready (not confirmed)
9. A help page "Install a game" at `/install/` gives the steps for iPhone, Android and desktop (decision 10, 10 a)
   - a. The intro on the home page links to it (10)
10. "New" and "Updated" badges (decision 11)
    - a. "New" for 21 days after the date of the entry (11)
    - b. "Updated" for 21 days after the update date that the game project gives (11, 11 a)
    - c. "New" wins when both are true (11)
    - d. No update date, no "Updated" badge (11 a)
    - e. They show on the card, the head of the game page and the home strip (11 c)
    - f. The browser decides them on the day of the visit. With no script, no badge shows (11 b)
11. A "Surprise me" button opens the page of a random game (decision 12)
    - a. On `/games/`, next to the sort, it picks from the games that the filters show (12 a)
    - b. On the home page, next to "All games", it picks from all games (12 a)
    - c. It never picks the page the visitor is on (12 a)
    - d. With no script, it is hidden (12 b)

## Out of scope

1. A "made for phone" level in platforms, or a second field for mobile ready (decision 2)
2. A check of the build for a manifest; the site still never looks inside a build (decision 1 b)
3. A hand-set status for a game with a build (decision 3)
4. Free-text tags, shown or hidden (decision 4)
5. More than one category at a time, with OR or with AND (decision 6)
6. A default sort other than A to Z (decision 7)
7. Filters and sorts on the home page; the home strips keep the A-to-Z order (decision 6)
8. An update date from git history, or in the game entry (decision 11 a)

## What changes in the system

### Architecture pages

| Page | The change |
| --- | --- |
| [Game entry](../../../architecture/game-entry.md) | `tags` becomes `categories` from a fixed list. `status` is only for an entry with no build. Readiness comes from the version of the build. |
| [Game project](../../../architecture/game-project.md) | `version` now matters to the arcade. The `arcade` block gets `installable` and `updated`. |
| [Build link](../../../architecture/build-link.md) | The data of a build gets `version`, `installable` and `updated`. |
| [Front door](../../../architecture/front-door.md) | The list of games filters and sorts. The site has a fourth kind of page, the install page. |
| [Game URLs](../../../architecture/game-urls.md) | The query of `/games/` for filters and sort. The new path `/install/`. |
| [Tabletop games](../../../architecture/tabletop-games.md) | Its mention of "a status" follows the new readiness. |

### Stored data

| Data | The change | One-way door? |
| --- | --- | --- |
| `package.json` of each game project | `version` is read by the site and must be kept up to date. New `arcade.installable` (true or absent). New `arcade.updated` (an ISO date, or absent). | No. The site reads these at build time. |
| Game entry front matter | `tags` removed. New `categories` (one or more names from the list). `status` removed from each entry with a build. | No. The 15 entries change in the same work. |
| `platforms` of each entry | The owner checks the 14 entries with `mobile`, and removes it where a game does not play well on a phone. | No. |
| The URL query of `/games/` | New: the filters and the sort. A shared link holds them, so their names stay after they are published. | Yes, from the first share. |
| Saved game data | No change. | |

## How you test it

### What the owner sees

| Scope | What the owner sees |
| --- | --- |
| 1 | Wordkin shows v1.0.0. Idle Orbit and Crash Report show "Prototype". The counts on the home page and `/games/` agree with the versions. |
| 2 | Exit 0 has no Mobile ready badge. The others have one, unless the owner removed `mobile`. |
| 3 | The 10 installable games have the badge. Crash Report does not. |
| 4 | `npm run check` fails when an entry names a category that is not on the list. |
| 5 | Idle Orbit is cabinet 1 on its card and its page. The number stays the same in each sort and filter. |
| 6 | On a 375px screen, the card, the game page and a home strip show the version and badges, and nothing overflows. |
| 7 | Installable and Puzzle show Hueway, Kerplunk, Mozzi and Wordkin. Ready and Creepy show the empty line and the clear button. A copied URL opens the same filtered list. |
| 8 | Most ready starts with Kerplunk, then Mozzi. Newest starts with Merge Conflict (2026-11-30). |
| 9 | `/install/` opens from the home intro and from the note on Mozzi's page. |
| 10 | A game with `arcade.updated` set to yesterday shows "Updated". A game dated today shows "New", even with an update date. |
| 11 | With the Cozy filter on, "Surprise me" opens only a Cozy game. With no script, the button is not there. |

### Rules worth an automatic test

The arcade has no tests today (project facts). These rules are pure, so each one can be tested where the catalog is made: a list of entries and builds goes in, and the catalog comes out.

- A version goes in; prototype or ready comes out. Includes `0.9.0-beta`, `1.0.0` and no version.
- A list of games and a date go in; the cabinet number of each game comes out.
- A list of games, filters and a sort go in; the games in their order come out.
- Two dates and the day of the visit go in; "New", "Updated" or no badge comes out.
