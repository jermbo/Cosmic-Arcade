---
name: See what is new or updated
description: "A New badge for 21 days after a game is added, and an Updated badge for 21 days after its last release worth calling out."
tags:
  - arcade
persona: the visitor
depends-on: []
status: ready
---

[Wiki](../../../README.md) / [Discoverability 1.1.0 stories](discoverability-stories.md) / See what is new or updated

# See what is new or updated

As the visitor who comes back, I want a badge on each game that is new or was updated in the last 21 days, so that I see what changed without a sort.

## Requirements

1. A game project can give `arcade.updated`, an ISO date, in its `package.json`
   - a. The owner sets it when a release is worth calling out. No game gets a value in this story
2. A game shows "New" while the day of the visit is less than 21 days after the `date` of its entry
3. A game shows "Updated" while the day of the visit is less than 21 days after its `arcade.updated`
   - a. A game with no `arcade.updated` never shows "Updated"
4. "New" wins when both are true. A game shows one badge at most
5. The badge shows on the card at `/games/`, in the head of the game page, and on the home strip
6. The browser decides the badge on the day of the visit, not the build
   - a. With no script, no badge shows

## Acceptance criteria

1. GIVEN Merge Conflict has the date 2026-11-30 WHEN the visitor opens `/games/` on 2026-12-14 THEN its card shows "New"
   - a. AND the same visit on 2026-12-21 shows no badge
2. GIVEN Crash Report has the date 2026-11-22 and no `arcade.updated` WHEN the visitor opens `/games/` on 2026-12-14 THEN its card shows no badge
3. GIVEN test data Kerplunk with `arcade.updated: "2026-12-10"` WHEN the visitor opens the home page on 2026-12-14 THEN the strip of Kerplunk shows "Updated"
4. GIVEN test data Mozzi (date 2026-11-27) with `arcade.updated: "2026-12-10"` WHEN the visitor opens the game page of Mozzi on 2026-12-14 THEN it shows "New" and not "Updated"
5. GIVEN scripts are off WHEN the visitor opens `/games/` THEN no game shows "New" or "Updated"

## Depends on

None. It edits the same card, game page and strip as [See what a game is at a glance](discoverability-game-facts.md), so build it after that story, or merge with care.

## Architecture

- [Spec, scope 10](../../../initiatives/arcade/discoverability/spec.md)
- [Game project](../../../architecture/game-project.md)
- [Build link](../../../architecture/build-link.md)
- [Front door](../../../architecture/front-door.md)
