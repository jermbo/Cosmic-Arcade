---
name: Discoverability 1.1.0 stories
description: "The stories of discoverability for the arcade 1.1.0, with their persona, what each depends on, and the steps of the work."
tags:
  - arcade
---

[Wiki](../../../README.md) / Discoverability 1.1.0 stories

# Discoverability 1.1.0 stories

Arcade version 1.1.0. The scope and the decisions are in the [spec](../../../initiatives/arcade/discoverability/spec.md) and the [decision log](../../../initiatives/arcade/discoverability/decision-log.md).

## The stories

| Story | Persona | Depends on | Status |
| --- | --- | --- | --- |
| [See what a game is at a glance](discoverability-game-facts.md) | the visitor | None | ready |
| [See what is new or updated](discoverability-new-and-updated.md) | the visitor | None | ready |
| [Find a game on the list](discoverability-find-a-game.md) | the visitor | See what a game is at a glance | ready |
| [Learn how to install a game](discoverability-install-a-game.md) | the visitor | See what a game is at a glance | ready |

## The steps

1. See what a game is at a glance; See what is new or updated. They do not need each other, but both edit the card, the game page and the home strip. Build them one after the other, or merge with care.
2. Find a game on the list; Learn how to install a game. They can be built at the same time.

## Before step 1

The owner checks the `platforms` of the 14 entries with `mobile`, and removes it where a game does not play well on a phone (spec scope 2).
