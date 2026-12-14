---
name: Front door
description: "What the Astro site of the arcade does, and what it leaves to the games."
altitude: part
tags:
  - site
  - astro
parent: ../README.md
---

[Wiki](../README.md) / Front door

# Front door

The front door is the Astro site of the arcade. It lists every game, gives each game a landing page, and publishes the builds. It never runs or imports the code of a game.

## Why the site knows nothing about engines

Each game picks its own engine. If the site imported game code, each engine would add its packages, its build steps and its bugs to the site. One broken game would then break the arcade.

So the site and the games share no code. The only thing that goes from a game to the site is a folder of static files. The site does not look inside that folder.

## What the site does

The site reads one [game entry](game-entry.md) for each game. From these entries it makes three kinds of pages:

- A list of all games, with a card for each one.
- A landing page for each game, made from the Markdown of its entry.
- A play page, which is the build of the game itself.

It also has pages of its own, such as the home page and the help page "Install a game" at `/install/`.

## What a visitor sees on each game

The card on the list, the landing page and the strip on the home page each show the cabinet number, the readiness ("v1.0.0" or "Prototype"), and two badges: Mobile ready and Installable. The card and the landing page also show the categories. The [game entry](game-entry.md) page tells where each fact comes from.

The landing page of an installable game has a note next to Play, with a link to `/install/`.

## The list of games

The list at `/games/` has three toggles (Ready, Mobile ready, Installable), a row of category chips, and three sorts (A to Z, Newest, Most ready). One category is on at a time. All filters combine with AND. Each chip shows its count for the other filters that are on. The filters and the sort live in the URL query (see [game URLs](game-urls.md)). Newest sorts by `date`; Most ready sorts by version, highest first, and an idea goes to the end. A tie sorts A to Z.

The home strips keep the A-to-Z order and have no filters.

## Scripts in the browser

The site is static, so each page works with no script. A few small scripts add to it:

| Script | What it does | With no script |
| --- | --- | --- |
| Filters and sort (`src/scripts/game-list.ts`) | Shows, hides and orders the cards of `/games/` from the URL query | The whole list, A to Z, with no controls |
| New and Updated (`src/scripts/fresh-badges.ts`) | Shows "New" for 21 days after the `date` of an entry, or "Updated" for 21 days after `arcade.updated`. "New" wins. One badge at most | No badge |
| Surprise me (`src/scripts/surprise.ts`) | Opens the landing page of a random game: on `/games/` from the cards that show, on the home page from all games. Never the page the visitor is on | The button is hidden |

The badges are decided on the day of the visit, because a date from the build would freeze at the last deploy.

The [game URLs](game-urls.md) page gives the path of each kind.

When an entry points to a build, the site [publishes the build](publishing-builds.md) next to the landing page. The landing page then shows a Play link.

## What the site leaves to the games

The game decides its engine, its input, its saves and its tests. The game also gives the player a way back to the arcade.

## Why a game opens on its own page

The play page is a full page, not a frame inside the landing page. A frame and its parent page compete for the keyboard, the focus and the audio. A full page gives all of them to the game.

For example, "Ember Keep" is a tower defense game. Its card shows on the list of games. Its landing page at `/games/ember-keep/` has the design notes and a Play link. The Play link opens `/games/ember-keep/play/`, and the game fills the window.

## Further reading

- [Repo layout](repo-layout.md): where the files of the site live.
- [Game project](game-project.md): what each game gives the site.
