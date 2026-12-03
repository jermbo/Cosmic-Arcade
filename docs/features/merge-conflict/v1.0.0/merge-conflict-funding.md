---
name: Raise rounds and go public
description: "Funding rounds with goals and unlocks, the newer computer, and the IPO with its permanent bonus."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-core-loop]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Raise rounds and go public

# Raise rounds and go public

As the player, I want a clear next goal, so that I know what I am working toward.

## Requirements

1. The funding window lists the goals of the next round and what it unlocks
2. A claimed round gives cash and opens new parts
   - a. The computer and the office change
3. The IPO shows a results screen
   - a. The next company keeps a permanent bonus

## Acceptance criteria

1. GIVEN each goal of Seed is met WHEN the player claims the round THEN the developer can be hired
   - a. AND the computer has its second look
2. GIVEN each goal of the IPO is met WHEN the player goes public THEN the results screen shows
3. GIVEN the results screen WHEN the player starts the bigger company THEN the bonus shows in the funding window

## Depends on

- [Write code, launch, earn and hire](merge-conflict-core-loop.md): the goals count its numbers

## Architecture

- [Spec, scope 6](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
