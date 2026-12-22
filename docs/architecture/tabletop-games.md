---
name: Tabletop games
description: "How a tabletop RPG joins the arcade: a game entry, a rulebook and, if it wants one, a table helper."
altitude: part
tags:
  - content
  - tabletop
parent: game-entry.md
---

[Wiki](../README.md) / [Front door](front-door.md) / [Game entry](game-entry.md) / Tabletop games

# Tabletop games

A tabletop game is a game that people play at a table, such as a TTRPG. It needs no engine to play. It joins the arcade as a game entry, like any other game.

## Why tabletop games share the games collection

A tabletop RPG has the same needs as a video game on the arcade: a card in the list, a landing page, a readiness and a devlog. A second collection would need a second list, a second URL pattern and a second schema. So both kinds are in one collection, and the `kind` field tells them apart.

## What a tabletop entry can have

A tabletop entry has `kind: tabletop`. The body of the entry tells what the game is. It uses the same [plain Markdown](content-format.md) as every other entry. Two parts are optional:

- **A rulebook.** Each chapter is a Markdown file in the `rules/` folder of the game project, with a `title`, a `summary` and an `order`. The site makes a contents page and one page for each chapter. The game can show the same files inside its app, so the rules are there with no network.
- **A printable book.** A page of the build, named in the `printable` field of the entry. The site links to it.
- **A table helper.** A game project that helps at the table, for example by dealing cards. The entry points to it with `build`, and gives `platforms` and `inputs`. The landing page then has a button that opens it.

The list of games shows the kind on each card. A visitor sees at once whether a game is played in the browser or at a table.

## An example

Today's Specials lives in `src/content/games/todays-specials/`:

```yaml
title: Today's Specials
categories: [Cozy, TTRPG, GM-less]
kind: tabletop
build: "todays-specials"
platforms: [desktop, mobile]
inputs: [mouse, keyboard, touch]
```

Its landing page is `/games/todays-specials/`. The rules start at `/games/todays-specials/rules/`. The table helper opens at `/games/todays-specials/play/`.

The card tables of the game are data in its game project. A script writes them into the rulebook pages, and the build of the game fails when the two differ. So each table has one copy to edit.

The printed book is at `/games/todays-specials/play/print.html`. It is made from the same chapters and tables.

## Why the rules live with the game

A player can install a table helper and use it as an app of its own. The rules must be in it. So the game project owns the chapters, and the site reads them. The site reads only the Markdown, never the code.

## Further reading

- [Game URLs](game-urls.md): the paths that each kind of game gets.
- [Front door](front-door.md): what the site does with every entry.
