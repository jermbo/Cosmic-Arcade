---
name: Merge Conflict 1.0.0 stories
description: "The stories of Merge Conflict 1.0.0, what each one needs first, and the steps of the work."
tags:
  - merge-conflict
---

[Wiki](../../../README.md) / Merge Conflict 1.0.0 stories

# Merge Conflict 1.0.0 stories

The scope and the decisions are in the [spec](../../../initiatives/merge-conflict/v1/spec.md) and the [decision log](../../../initiatives/merge-conflict/v1/decision-log.md). Each story is for the player.

## Stories

| # | Story | Depends on | Status |
| - | ----- | ---------- | ------ |
| 1 | [Write code, launch, earn and hire](merge-conflict-core-loop.md) | None | ready |
| 2 | [Raise rounds and go public](merge-conflict-funding.md) | 1 | ready |
| 3 | [Squash bugs](merge-conflict-bugs.md) | 1 | ready |
| 4 | [Settle merge conflicts](merge-conflict-conflicts.md) | 2 | ready |
| 5 | [Come back to a report](merge-conflict-away.md) | 1 | ready |
| 6 | [Learn, set up and look back](merge-conflict-screens.md) | 1 | ready |
| 7 | [Install and play offline](merge-conflict-app.md) | 6 | ready |

## Steps of the work

The stories of one step can be built at the same time.

1. Story 1
2. Stories 2, 3, 5 and 6
3. Stories 4 and 7

## Notes for the builder

- Numbers, words and looks live in `games/merge-conflict/config/`. Run `npm test -w merge-conflict` and `npm run sim -w merge-conflict` after a change of a number, and keep the output for the owner.
- A change of the saved data needs a new save version.
