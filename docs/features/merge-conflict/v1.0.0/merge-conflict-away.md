---
name: Come back to a report
description: "The company earns while the player is away, saves on the device and reports on return."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-core-loop]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Come back to a report

# Come back to a report

As the player, I want my company to work while I am away, so that a return is a reward.

## Requirements

1. Progress saves on the device
2. After 60 seconds or more away, a report shows
   - a. Time away, money, code, bugs and features
3. Away time has a limit of hours
4. A save of a different format version starts a new company

## Acceptance criteria

1. GIVEN a saved company WHEN the player returns after one hour THEN the report shows money earned
2. GIVEN a save with an older version WHEN the game opens THEN the title screen offers a new company

## Depends on

- [Write code, launch, earn and hire](merge-conflict-core-loop.md): away time uses its rates

## Architecture

- [Spec, scope 7 and 13 c](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
