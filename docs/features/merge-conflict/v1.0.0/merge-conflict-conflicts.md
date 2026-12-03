---
name: Settle merge conflicts
description: "Two teammates clash and the player keeps one of the two lines."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-funding]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Settle merge conflicts

# Settle merge conflicts

As the player, I want to take a side between two teammates, so that the team has a personality.

## Requirements

1. A conflict card shows both lines, both people and both outcomes
2. The player picks "Keep mine" or "Keep theirs"
3. A card with no pick settles itself

## Acceptance criteria

1. GIVEN a conflict card WHEN the player picks "Keep mine" THEN its outcome starts
   - a. AND the card closes
2. GIVEN a conflict card WHEN its time ends THEN it closes with no bonus

## Depends on

- [Raise rounds and go public](merge-conflict-funding.md): conflicts start at Seed

## Architecture

- [Spec, scope 5](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
