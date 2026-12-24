---
name: Game entry
description: "What a game entry in the games collection holds: the metadata that registers a game, and the landing page in its body."
altitude: part
tags:
  - site
  - content
parent: front-door.md
---

[Wiki](../README.md) / [Front door](front-door.md) / Game entry

# Game entry

A game entry registers one game in the arcade. It is a Markdown file in the games collection of the site. Its metadata tells the site what the game is. Its body is the landing page of the game.

## Why a game starts as a page

A game often starts as an idea, long before it has code. The entry lets the idea have a home at once: design notes, sketches and a devlog. When a build comes, the entry gets one more field. Nothing else moves.

## Where an entry lives

Each entry is a folder in `src/content/games/`, with an `index.md` file and its images. The name of the folder is the slug: the name of the game in its URL. The body uses [plain Markdown](content-format.md).

## The metadata of an entry

```typescript
type GameEntry = {
  title: string;
  tagline: string;          // one line for the card
  status?: "idea";          // only for an entry with no build
  date: string;             // ISO date the game was added: cabinet number, Newest, New badge
  palette: { base: string; shape: string; ink: string }; // #RRGGBB hex colors
  art?: { tall?: string; wide?: string }; // URLs of images in public/ (3:4 and wide)
  categories: Category[];   // one or more names from the fixed list
  kind: "video" | "tabletop";
  build?: string;           // package name of the game project
  platforms?: ("desktop" | "mobile")[];
  inputs?: ("keyboard" | "mouse" | "touch" | "gamepad")[];
  built?: { helped: string; missed: string; hand: string }; // the "How it was built" box
  printable?: string;       // tabletop only: the page of the build that prints the rulebook
};
```

- A game with a `build` must give `platforms` and `inputs`. The player must know if the game works on their device before they click Play.
- The `build` field uses the [build link](build-link.md), not a folder name.
- An entry with a build has no `status`. An entry with no build gives `status: idea`.
- A game is mobile ready when its `platforms` include `mobile`. Give `mobile` only when the game plays well on a phone.
- With no `art`, the site draws a picture from the `palette`.
- For a [tabletop game](tabletop-games.md), the build is a helper for the table. The entry can also have a rulebook.

## Readiness

The readiness of a game comes from the `version` of its [game project](game-project.md), not from the entry. The site reads it through the [build link](build-link.md).

| Version                                 | Readiness | Shows as     |
| --------------------------------------- | --------- | ------------ |
| None (no build)                         | Idea      | "Idea"       |
| Below 1.0.0, pre-releases included      | Prototype | "Prototype"  |
| 1.0.0 and up                            | Ready     | "v1.0.0"     |

Thus `0.9.0-beta` is a prototype, and `2.1.1` is ready. A hand-set status cannot drift from the code, because there is none.

## Categories

The list of categories is fixed in code (`src/games/game-fields.ts`): Puzzle, Cozy, Classic, Strategy, Idle, Incremental, Resource Management, Action, Driving, Adventure, Creepy, Cards, Daily, TTRPG, GM-less.

An entry gives one or more. A name that is not on the list stops the build of the site, and the error names the entry. To add a category, add it to the list in code first. Its URL name, such as `resource-management`, must not change after it is published, because the [game URLs](game-urls.md) of filtered lists hold it.

## Cabinet number

Each game has a cabinet number: its place in the order the games were added, by `date`, oldest first. A tie sorts A to Z by title. The site computes it, and the entry has no field for it. The number stays the same in each sort and filter.

A new entry with a date older than the newest game moves the numbers after it. So give a new game the date of the day it joins.

## An example

"Ember Keep" lives in `src/content/games/ember-keep/index.md`:

```yaml
title: Ember Keep
tagline: Hold the keep for one more night.
date: 2026-12-14
palette:
  base: "#2B1B17"
  shape: "#E4572E"
  ink: "#FFE8D6"
categories: [Strategy, Action]
kind: video
build: "@arcade/td-phaser"
platforms: [desktop]
inputs: [mouse, keyboard]
```

The body below this metadata tells the pitch, the design and the devlog.

## Further reading

- [Game URLs](game-urls.md): how the slug becomes the address of the landing page.
- [Game project](game-project.md): what the package that `build` names must give.
