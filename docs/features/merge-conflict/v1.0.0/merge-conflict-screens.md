---
name: Learn, set up and look back
description: "The title screen, tutorial, story messages, settings and best records."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-core-loop]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Learn, set up and look back

# Learn, set up and look back

As the player, I want a game that shows me the way, so that I start with no manual.

## Requirements

1. The title screen has continue, new company, records, settings and a link to the game page
2. A first game shows a short tutorial that can be skipped
3. Emails, chat messages and pop-ups tell the story
4. Settings has volume, mute, music, screen effects, calm motion, replay of the tutorial and reset
5. Records keeps the fastest IPO and other bests
6. Mouse, keyboard and touch all work

## Acceptance criteria

1. GIVEN a first game WHEN the player writes code THEN the tutorial moves to the next step
2. GIVEN sound is on WHEN the player presses M THEN the game is silent
3. GIVEN the settings window WHEN the player presses the back button of the phone THEN the window closes

## Depends on

- [Write code, launch, earn and hire](merge-conflict-core-loop.md): the tutorial walks through it

## Architecture

- [Spec, scope 8 to 12](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
