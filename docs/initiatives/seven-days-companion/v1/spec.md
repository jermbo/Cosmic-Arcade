---
name: Seven Days Companion v1 spec
description: "The draft scope of the base planner: a large grid, stability, build stages, cost, zombie routes, horde damage, the build guide, ideas and compare."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Spec

# Seven Days Companion v1 spec

This is a draft until the play-test. All of it is built in version 0.1.0 ([D9](decision-log.md#d9-build-all-parts-for-one-test)). Stories go in `docs/features/seven-days-companion/v<version>/`.

## The problem

In 7 Days to Die, a bad base falls down, or the horde walks where the player did not expect. The player finds this out after hours of gathering. There is no safe place to try an idea, and no list to follow during the build.

## The solution

The player draws a base, and the planner checks it at once. It shows what falls, what it costs and where zombies walk. Then the guide leads the player through the build, one step at a time.

Example: a player plans a platform 14 blocks up, with a ramp and a gap. The check finds 6 blocks that fall, and adds a pillar. The route view shows that zombies take the ramp. The player opens the guide next to the game and builds the pillars first.

## In scope

1. **The grid** (D3)
   - a. Plots of 21, 31, 41 and 51 blocks, and 40 layers. 8 layers are below ground and 32 are above. This gives a fall of 14 blocks, a base on top of it, and room to spare
   - b. Each cell holds a material, a shape and a rotation in 16 bits. The prototype uses 8 bits, which has no room for a sixth shape
   - c. Below ground is full of earth. The player digs it out for a basement or a pit
   - d. The 2D grid and the 3D view can zoom and pan. With a finger, a drag pans and a tap builds. An area takes two taps. With a mouse, a drag draws
2. **Design tools**
   - a. Draw, fill, walls, erase, pick up, turn, height, mirror, copy layer up, undo and redo
   - b. Select a part of the base over many layers, then move, copy, turn or delete it
   - c. Move the whole base on the plot, or up and down
   - d. A line that shows the height above the ground, for the length of a fall
   - e. The 3D view shows the whole base or only up to the current layer, and can show the stability colors
3. **Build stages**
   - a. A block can have a material now and a stronger material later, such as wood now and concrete in stage 2
   - b. Each stage has its own check, cost and guide
4. **Stability**
   - a. A block with solid blocks below it down to the ground always holds
   - b. All other blocks pass their mass sideways to a supported block. Where two blocks touch, the weaker one sets the limit
   - c. Fittings such as doors, ladders and storage carry no load
   - d. Red falls. Yellow uses more than 75% of the limit. Green is safe
   - e. "Add pillars for me" and "Find weak spots"
   - f. The planner always shows that this is an estimate and that the game can be stricter
5. **Cost and stock**
   - a. Total materials for the base and for each stage
   - b. Each design has its own stock. A finished step uses materials from it
   - c. The planner shows what is left to gather for the blocks that are not built yet
   - d. Doors, workstations, spikes, traps and power are only counted. The planner does not invent recipes
6. **Zombie routes** (D4): see [the pathing page](pathing.md)
7. **The build guide**
   - a. One step at a time: supports first, then work out from them, with order numbers, items to carry and check boxes
   - b. A warning when a step needs a temporary pillar
   - c. A marked start corner, the side the player faces, and counts from that corner
   - d. Large steps are split into trips. A step of the prototype can have 86 blocks
   - e. The phone screen stays on during the guide
8. **Ideas**
   - a. Base type, floor plan, storeys, roof, material and "Surprise me"
   - b. Tall bases with a fall, and routes with ramps, gaps and loops
   - c. Saved parts, such as a stair tower or a door entry, that the player can put in any design
9. **Compare**: saved designs side by side with cost, stability and main route
10. **Horde night**
    - a. The player breaks one or more blocks and sees what falls next
    - b. The planner breaks the blocks on the zombie route in order, and shows when the base falls
    - c. The cost to repair the damage
    - d. Turrets, traps, generators and wires as fittings. Their range shows when the player gives the number
11. **Saving**: the player keeps many designs, and can name, open, duplicate and delete them. Designs and progress stay in localStorage, with a schema version. What does not fit is dropped. Each design is stored as a design code, which counts equal cells in a row, and the code is checked when it is read. A name is text, never HTML
12. **Offline**: the planner installs and works with no network after the first visit

## The game data

One typed file holds all numbers, and the player can change them in the app.

| Material | Mass | Side support | Added cost |
| -------- | ---- | ------------ | ---------- |
| Wood | 5 | 40 | 10 wood (not confirmed: one guide says 8 to upgrade a wood frame) |
| Cobblestone | 10 | 120 | 10 cobblestone rocks |
| Concrete | 10 | 120 | 10 concrete mix |
| Steel | 20 | 320 (not confirmed) | 10 forged steel |

The costs add up: concrete costs wood, cobblestone and concrete mix. Assumption: each shape counts as a full block.

## Tests of the engine

1. A straight arm from a pillar holds 8 wood, 12 cobblestone, 12 concrete or 16 steel blocks. One more block makes it fall
2. The guide places each block one time, and reports the blocks that float
3. Each generated base stands, and each step of its guide stands
4. A design that is saved and opened again has the same grid
5. The costs match a small base that is counted by hand
6. A zombie takes an open ramp, not a wall. When the ramp closes, the route changes
7. Each test base from the game gives the route that the owner saw

## What the tests of the large grid showed

Measured on 2026-12-25 with the logic of the prototype, on test bases of up to 8,175 blocks:

| Subject | Result | What it means |
| ------- | ------ | ------------- |
| Stability check, 51 × 51 × 40 | 11 ms for a tower, 142 ms for a wide deck that falls | Run it in a Web Worker |
| Build guide, 51 × 51 × 40 | About 0.1 seconds | No change needed |
| Design code, as in the prototype | Up to 7,835 characters | Works for saving, but it is long |
| Design code, compressed | About 1,000 for a clean base, up to 5,600 for a very mixed one | Not needed for saving. For a later QR code, which holds about 2,900, a clean base fits and a very mixed one does not |

The 3D view uses Three.js (D8). It draws equal blocks as one group (instancing), and draws only when something changes. With 8,000 blocks on the owner's Mac, an edit takes about 3 ms and a picture about 13 ms. It was not measured on a phone.

## Open questions

1. **Grid size.** Are plots up to 51 blocks and 32 layers above ground enough?
2. **Stages.** Does the owner build all in wood first, upgrade each part at once, or mix the two?
3. **The stack.** The first plan asks for SvelteKit, Tailwind, Vitest and Playwright. The app uses Svelte, Vite, plain CSS and the test runner of Node, as the other games do. Is that right?
4. **The cost of wood.** Is it 8 or 10 wood in the owner's version of the game?
5. **The version of the game.** Which version do the numbers follow?

## Not in scope

- Sharing by link, QR code or file (D7)
- Existing buildings of the game, accounts, automatic sync, a full list of shapes, and mods
- An exact copy of how zombies think
