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
