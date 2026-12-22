---
name: Learn how to install a game
description: "A help page at /install/ with the steps for iPhone, Android and desktop, linked from each installable game and the home page."
tags:
  - arcade
  - pwa
persona: the visitor
depends-on: [discoverability-game-facts]
status: ready
---

[Wiki](../../../README.md) / [Discoverability 1.1.0 stories](discoverability-stories.md) / Learn how to install a game

# Learn how to install a game

As the visitor, I want to learn how to put an installable game on my home screen, and find that help from the game and from the home page, so that I can play it like an app and offline.

## Requirements

1. A help page "Install a game" at `/install/`
   - a. Steps for iPhone (Safari), Android (Chrome) and desktop (Chrome and Edge)
   - b. The words follow the [voice](../../../standards/voice.md) of the site
2. The game page of an installable game has a short note next to Play that it can go on the home screen, with a link to `/install/`
   - a. A game that is not installable has no note
3. The intro on the home page links to `/install/` where it says "add it to your home screen"
4. On a 375px screen, `/install/` reads with no sideways scroll

## Acceptance criteria

1. GIVEN Mozzi is installable WHEN the visitor opens its game page THEN a note next to Play links to `/install/`
2. GIVEN Crash Report is not installable WHEN the visitor opens its game page THEN no install note shows
3. GIVEN the home page WHEN the visitor taps the link in "add it to your home screen" THEN `/install/` opens
4. GIVEN `/install/` WHEN the visitor reads it THEN it has a part for iPhone, for Android and for desktop
5. GIVEN a 375px screen WHEN the visitor opens `/install/` THEN the page does not scroll sideways

## Depends on

- [See what a game is at a glance](discoverability-game-facts.md): the note shows only on installable games

## Architecture

- [Spec, scope 6 c and 9](../../../initiatives/arcade/discoverability/spec.md)
- [Front door](../../../architecture/front-door.md)
- [Game URLs](../../../architecture/game-urls.md)
