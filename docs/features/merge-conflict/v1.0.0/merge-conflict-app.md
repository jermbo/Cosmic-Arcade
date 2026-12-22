---
name: Install and play offline
description: "The game installs on a phone and opens with no network."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-screens]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Install and play offline

# Install and play offline

As the player, I want to install the game, so that I can play it from my home screen.

## Requirements

1. The browser can install the game as an app
2. The game opens and plays with no network after the first visit
3. A new version shows an update note

## Acceptance criteria

1. GIVEN a first visit to the published game WHEN the network goes away THEN the game still opens
2. GIVEN a phone browser that offers to install WHEN the player taps Install on the title screen THEN the app lands on the home screen

## Depends on

- [Learn, set up and look back](merge-conflict-screens.md): the title screen holds the button

## Architecture

- [Spec, scope 13](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
