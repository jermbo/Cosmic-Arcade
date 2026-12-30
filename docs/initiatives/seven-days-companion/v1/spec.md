---
name: Seven Days Companion v1 spec
description: "The draft scope of the base planner: a large grid, 3D building, block shapes, forks, stability, cost, zombie routes, horde damage and the build guide."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Spec

# Seven Days Companion v1 spec

This is a draft until the play-test. Parts 1 to 12 are built in version 0.1.0 ([D9](decision-log.md#d9-build-all-parts-for-one-test)), parts 13 to 17 in version 0.2.0, and parts 18 to 21 in version 0.3.0. Stories go in `docs/features/seven-days-companion/v<version>/`.

## The problem

In 7 Days to Die, a bad base falls down, or the horde walks where the player did not expect. The player finds this out after hours of gathering. There is no safe place to try an idea, and no list to follow during the build.

## The solution

The player draws a base, and the planner checks it at once. It shows what falls, what it costs and where zombies walk. Then the guide leads the player through the build, one step at a time.

Example: a player plans a platform 14 blocks up, with a ramp and a gap. The check finds 6 blocks that fall, and adds a pillar. The route view shows that zombies take the ramp. The player opens the guide next to the game and builds the pillars first.

## In scope

1. **The grid** (D3)
   - a. Plots of 27, 41, 53 and 67 blocks (D25), and 40 layers. 8 layers are below ground and 32 are above. This gives a fall of 14 blocks, a base on top of it, and room to spare
   - b. Each cell holds a material now, a material for later, a shape, a turn and how the block lies, in 32 bits. The lower 16 bits are the cell of version 0.2.0, so older saved bases still open
   - c. Below ground is full of earth. The player digs it out for a basement or a pit
   - d. The 2D grid and the 3D view can zoom and move. With a finger, a drag moves or turns the view and a tap builds. With a mouse, a drag builds, the right button turns the view, and Free move moves it ([D29](decision-log.md#d29-the-camera-has-no-fixed-middle)). In walk mode, the player goes through the base on foot ([D30](decision-log.md#d30-the-player-can-walk-through-the-base))
2. **Design tools**
   - a. Parts that make their own blocks, painted ramps and walls, single blocks, erase, turn, mirror, undo and redo (D24). The [controls page](controls.md) tells how they work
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
   - e. "Add pillars for me", and "How strong is it?" (part 14)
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
13. **The maze** (D12)
    - a. The player paints a ramp, by a drag or by points. The planner makes the slopes, the landings and the pillars (D24)
    - b. The path is 1, 2 or 3 blocks wide. Its sides are open, bars or walls
    - c. The route of the zombies shows in Build, also before the path is built
    - d. The planner tells how many steps the route can grow before a way through a wall is cheaper
    - e. "Watch" lets a zombie walk the route
14. **Plates** (D11)
    - a. A plate is a thin block with the full mass, hit points and cost of its material
    - b. One tap puts plates around a pillar, from the ground to the floor. No plate goes next to a ramp or at the height of a floor, because it would block the path or be a step for zombies
    - c. "How strong is it?" lists the smallest groups of blocks near the ground that bring something down, with their hit points
15. **Combat spots** (D13)
    - a. A design has up to 6 spots, each with a name
    - b. For each spot: the steps of the route that it sees, how far away they are, how many a club can hit, whether zombies get to it, and what holds its floor
    - c. "Look from here" shows the base from the eyes of the player
16. **The base over time** (D14)
    - a. A base has one design for each horde day. A new day starts as a copy of the last one
    - b. The planner shows what is new, what gets stronger, what goes away and what to gather
    - c. The guide builds only the new work. The player can also start with nothing
17. **Samples**
    - a. Eight bases for one stage of the game (D15): three early ones on the ground, three in the middle of the game that stand high, and two late ones
    - b. Five bases that grow over five hordes, from day 7 to day 35 (D16)
    - c. Fifteen bases with their own look (D23): five early, five in the middle of the game and five late
    - d. Each sample has an idea for a fork of it (D23)
18. **Two modes** (D17, D18, D22): see [Build, Test and Construction](modes.md)
    - a. Build: one large view, the tools, and the toggles of "Show"
    - b. Test: the horde night, one tap away from Build
    - c. Construction: level by level, with a plan, a 3D view and the four sides
19. **Building in 3D** (D19)
    - a. A tap on a face places a block there. A drag of a finger only moves or turns the view
    - b. A see-through block shows where it goes
    - c. All tools of the plan work in 3D
20. **Shapes** (D21)
    - a. 26 shapes: the 6 old ones and 20 new ones
    - b. 24 ways to lie: 6 sides that can be up, and 4 turns for each
    - c. Each shape is one description of its solid parts. The 3D view, the plan, the sides, the picture on the button, the line of sight and the rule for zombies all come from it
    - d. A shape whose top a zombie can walk on is "low". All others are a wall. This is a guess
21. **Forks** (D20)
    - a. "Fork" copies the base with all its days, and keeps a link to the first one
    - b. "Versions" shows the base and its forks
    - c. Compare two versions side by side: blocks, stability, route, longest fall, materials, and how many blocks differ
    - d. Mark the blocks that differ on the base itself

## The shapes

The names are ours, not the names of the game. The owner checks them against the shape menu of the game.

| Group | Shapes |
| ----- | ------ |
| Basic | Block, half block, thin slab, small cube, beam |
| Ramps | Ramp, ramp corner, inner ramp corner, ramp tip, gentle ramp (low), gentle ramp (high), pyramid |
| Stairs | Stairs, stair corner, inner stair corner |
| Poles | Pole, side pole, corner pole, round pillar |
| Walls | Plate, corner plate, bars, railing, arrow slit, window, arch |

## The game data

One typed file holds all numbers, and the player can change them in the app.

| Material | Mass | Side support | Added cost |
| -------- | ---- | ------------ | ---------- |
| Wood | 5 | 40 | 10 wood (not confirmed: one guide says 8 to upgrade a wood frame) |
| Cobblestone | 10 | 120 | 10 cobblestone rocks |
| Concrete | 10 | 120 | 10 concrete mix |
| Steel | 20 | 320 (not confirmed) | 10 forged steel |

The costs add up: concrete costs wood, cobblestone and concrete mix. Assumption: each shape counts as a full block, in cost, mass and hit points. One [guide](https://xgamingserver.com/blog/7-days-to-die-base-building-guide/) says that shapes keep the strength of their material. We did not find numbers for each shape.

## Tests of the engine

1. A straight arm from a pillar holds 8 wood, 12 cobblestone, 12 concrete or 16 steel blocks. One more block makes it fall
2. The guide places each block one time, and reports the blocks that float
3. Each generated base stands, and each step of its guide stands
4. A design that is saved and opened again has the same grid
5. The costs match a small base that is counted by hand
6. A zombie takes an open ramp, not a wall. When the ramp closes, the route changes
7. Each test base from the game gives the route that the owner saw
8. A bare pillar falls after 1 block. With plates on 4 sides, it falls after 5
9. Each day of each sample stands, and zombies can walk to each of its spots that needs it
10. The guide of a new day ends in the design of that day
11. A base that was saved in version 0.2.0 opens with the same blocks
12. The 6 old shapes keep their rule for zombies and for the line of sight
13. Each shape comes back to the same form after four turns, and after two mirrors
14. A tap in 3D finds the block and the face that the player sees, on a ramp and on the ground too
15. A fork has the same blocks as its first base, and a change to one does not change the other

## What the tests of the large grid showed

Measured on 2026-12-25 with the logic of the prototype, on test bases of up to 8,175 blocks:

| Subject | Result | What it means |
| ------- | ------ | ------------- |
| Stability check, 51 × 51 × 40 | 11 ms for a tower, 142 ms for a wide deck that falls | Run it in a Web Worker |
| Build guide, 51 × 51 × 40 | About 0.1 seconds | No change needed |
| Design code, as in the prototype | Up to 7,835 characters | Works for saving, but it is long |
| Design code, compressed | About 1,000 for a clean base, up to 5,600 for a very mixed one | Not needed for saving. For a later QR code, which holds about 2,900, a clean base fits and a very mixed one does not |

The 3D view uses Three.js (D8). It draws equal blocks as one group (instancing), and draws only when something changes. With 8,000 blocks on the owner's Mac, an edit takes about 3 ms and a picture about 13 ms. It was not measured on a phone.

The same engine on the largest plot of version 0.4.0, measured on 2026-12-28 in the Docker container:

| Subject | Result |
| ------- | ------ |
| Stability check, 67 × 67 × 40 | 9 ms for a tower of 3,270 blocks, 8 ms for a flat deck of 4,499 blocks on one pillar |
| Build guide, 67 × 67 × 40 | 220 ms for that tower |

The 3D view was not measured again on this plot.

## Open questions

1. **The numbers of the shortcut.** Do zombies go through the wall at the point where the planner says so? This needs a test in the game.
2. **Plates.** Does a plate of the game have the same hit points and mass as a full block of its material?
3. **Grid size.** The owner needed more than 51 blocks, so the largest plot is now 67. Is that enough, with 32 layers above ground?
4. **Stages.** Does the owner build all in wood first, upgrade each part at once, or mix the two?
5. **The stack.** The first plan asks for SvelteKit, Tailwind, Vitest and Playwright. The app uses Svelte, Vite, plain CSS and the test runner of Node, as the other games do. Is that right?
6. **The cost of wood.** Is it 8 or 10 wood in the owner's version of the game?
7. **The version of the game.** Which version do the numbers follow?
8. **The shapes.** Which shapes of the game does the owner miss, and what are they called there?
9. **Zombies and shapes.** Do zombies walk over ramp corners, pyramids and thin slabs as the planner says?
10. **Forks.** Should a change to the first base go into its forks, when the player asks for it?

## Not in scope

- Sharing by link, QR code or file (D7)
- Existing buildings of the game, accounts, automatic sync, all shapes of the game, and mods
- An exact copy of how zombies think
