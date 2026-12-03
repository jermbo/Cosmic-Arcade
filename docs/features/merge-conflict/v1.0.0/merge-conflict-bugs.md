---
name: Squash bugs
description: "Bugs crawl over the office, slow income and pay a bounty when squashed."
tags:
  - merge-conflict
persona: the player
depends-on: [merge-conflict-core-loop]
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Squash bugs

# Squash bugs

As the player, I want a job for my taps when the team writes the code, so that I stay busy.

## Requirements

1. Bugs show after the team has three people
2. Each live bug slows income, with a limit
3. A tap squashes a bug and pays a bounty
   - a. Quick squashes build a combo
4. A big bug needs three taps. A gold bug runs away
5. QA testers and one manager squash bugs by themselves

## Acceptance criteria

1. GIVEN a live bug WHEN the player taps it THEN it splats and the bounty adds to the money
2. GIVEN three live bugs WHEN the player reads the status bar THEN it shows the slowdown
3. GIVEN the keyboard WHEN the player presses B THEN the oldest bug takes a hit

## Depends on

- [Write code, launch, earn and hire](merge-conflict-core-loop.md): bugs slow its income

## Architecture

- [Spec, scope 4](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
