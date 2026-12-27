---
name: Seven Days Companion v1 decisions
description: "The decision log of Seven Days Companion v1: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Decisions

# Seven Days Companion v1 decisions

This page holds only what the owner decided. The open questions are in the [spec](spec.md#open-questions).

## D1. Port the logic, write the UI again

**Date:** 2026-12-25

**Question:** What do we keep from the prototype?

**Choice:** Port its logic: stability, build order, costs, idea generator and design code. The 3D renderer is not ported ([D8](#d8-the-3d-view-uses-threejs)). Write the UI again as clean Svelte components.

**Reason:** The logic works. The UI code was only made to test the idea.

## D2. Two layouts, one app

**Date:** 2026-12-25

**Question:** How does the planner work on a computer and on a phone?

**Replaced by:** [D10](#d10-the-phone-is-a-full-design-tool)

**Choice:** A computer opens on Design, with the 2D grid and the 3D view side by side. A phone opens on the build guide, with small edits only.

**Reason:** The player designs at a desk, and builds with the phone next to the game. The full editor does not fit on a phone.

## D3. The grid is much larger

**Date:** 2026-12-25

**Question:** How large is the grid?

**Options:** The 14 layers and the plots of 11, 15 and 21 of the prototype, or a much larger grid.

**Choice:** Much larger. The exact size is not decided. The spec has a proposal.

**Reason:** The owner's usual bases have a fall of at least 14 blocks. The whole prototype grid is only 14 layers high, so there is no room for the base on top of the fall.

## D4. Zombie routes are part of the planner

**Date:** 2026-12-25

**Question:** Does the planner show where zombies walk?

**Options:** Leave routes out, as in the first plan, or show an estimate.

**Choice:** Show an estimate. It can be rough.

**Reason:** 7 Days to Die is a tower defense game. The owner wants to explore different routes.

## D5. The missing features go on the list

**Date:** 2026-12-25

**Question:** Which features does the prototype miss?

**Choice:** Build stages, horde damage, real stock, a start corner in the guide, select and copy, below ground, and traps and power. The order of the releases is not decided.

**Reason:** The owner liked all of them, and wants them written down so that none are lost.

## D6. No commit before the owner says so

**Date:** 2026-12-25

**Question:** When is the work committed?

**Choice:** Only when the owner says so. This replaces "commit after each step" in the first plan.

**Reason:** The owner tries each step first.

## D7. Sharing comes later

**Date:** 2026-12-25

**Question:** Does version 1 share designs by link, QR code or file?

**Options:** A link and a QR code, as in the first plan, a link only, or no sharing in version 1.

**Choice:** No sharing in version 1. It can come much later.

**Reason:** The point is to try possible layouts and to have something to look at while building in the game. The owner wants to see if that is a good idea first. Without sharing, a design stays in the browser where it was made.

## D8. The 3D view uses Three.js

**Date:** 2026-12-25

**Question:** What draws the 3D view?

**Options:** The canvas renderer of the prototype, as in the first plan, or Three.js.

**Choice:** Three.js.

**Reason:** The grid is now much larger (D3), and a base can have thousands of blocks. Three.js draws them with the graphics card.

## D9. Build all parts for one test

**Date:** 2026-12-25

**Question:** Does each release come alone, or are all parts built first?

**Choice:** Build all of them now, and test the whole app together. Sharing stays out ([D7](#d7-sharing-comes-later)).

**Reason:** The owner wants to try the whole thing and then give feedback.

## D10. The phone is a full design tool

**Date:** 2026-12-25

**Question:** What can the player do on a phone?

**Options:** The build guide and small edits only, as in D2, or everything.

**Choice:** Everything, on a phone and on a computer.

**Reason:** The owner expects to use the planner mostly on a phone.

## D11. Plates count as full blocks

**Date:** 2026-12-26

**Question:** How does the planner show a pillar that is slim but strong?

**Options:** Only full blocks, a full list of block shapes, or one new shape: a plate.

**Choice:** One new shape. A plate looks thin, but has the mass and the hit points of a full block. The planner tells how many blocks must break before something falls.

**Reason:** The owner puts plates around pillars in the game. The base looks the same, but it is much harder to break. The owner's builds are blocky, so a full list of shapes can come later.

## D12. Draw the path, not the blocks

**Date:** 2026-12-26

**Question:** How does the player try different mazes?

**Choice:** The player taps points, and the planner builds the path between them. The route shows on the same screen.

**Reason:** The owner did not see how to try mazes in 0.1.0. To place each block, change the screen and look for the route takes too long.

## D13. More than one place to fight from

**Date:** 2026-12-26

**Question:** How does the player compare combat positions?

**Choice:** A design has several spots with names. The planner compares them, and shows the base from the eyes of the player.

**Reason:** The owner wants to see different vantage points.

## D14. A base has one design for each horde

**Date:** 2026-12-26

**Question:** How does the planner show a base that grows?

**Choice:** Each horde day is its own design, and starts as a copy of the day before. The cost and the guide show only the new work.

**Reason:** The owner wants to know what it takes to get from the first blood moon to the next one.

## D15. Eight samples

**Date:** 2026-12-26

**Question:** What does a new player start from?

**Choice:** Eight sample bases for the early, middle and late game. The first visit opens a base that grows from day 7 to day 28.

**Reason:** A base to start from gives ideas, and shows what the planner can do.

## D16. Five bases over five hordes

**Date:** 2026-12-26

**Question:** Which bases show best how a base can grow?

**Choice:** Five bases with five days each, from day 7 to day 35. The owner asked for the number of bases and days. The five ideas are a first proposal, and the owner will ask questions about them.

| Base | How it grows | The idea to learn |
| ---- | ------------ | ----------------- |
| Corkscrew | Up | The tower holds its own path, so it needs few pillars |
| Three rings | Out | Cut the bridge, and lead the path around you one more time |
| The Ark | Into a ship | Each new part has a job in the fight, and nothing is thrown away |
| The Castle | Around the keep | Each horde adds one more line of defense |
| The Sinkhole | Down, then up | Digging costs time and no materials |

**Reason:** The owner wants inspiration, and wants to see what it takes to get from one blood moon to the next.
