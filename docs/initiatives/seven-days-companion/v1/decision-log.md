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

**Added to by:** [D21](#d21-more-shapes-and-blocks-that-turn-every-way)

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

## D17. A build mode and a construction mode

**Date:** 2026-12-28

**Question:** How is the work in the planner split?

**Options:** The tabs Design, Zombies, Build and Bases of version 0.2.0, or two modes: one to build freely, and one to follow step by step.

**Choice:** Two modes. **Build** is free play, and only about the building. **Construction** is the step-by-step guide. The [modes page](modes.md) tells what each one holds. "Test the horde" is a part of Build.

**Reason:** In 0.2.0 the player left the base to learn something about it. The information must come to the base.

## D18. Information is a toggle

**Date:** 2026-12-28

**Question:** What does Build show next to the blocks?

**Choice:** Nothing at the start. The player turns on what they want to see, such as enemy paths and load bearing.

**Reason:** The only focus of this mode is the building.

## D19. Build in 3D

**Date:** 2026-12-28

**Question:** Where does the player place blocks?

**Options:** On the flat plan, with the 3D view to look at it, or in the 3D view.

**Choice:** In the 3D view. The planner makes the plans of the build from it. The flat plan stays as a second view.

**Reason:** The owner wants to build in 3D, and then get the blueprints of how it is done.

## D20. Fork a base

**Date:** 2026-12-28

**Question:** How does the player try different versions of one base?

**Choice:** A fork is a copy that knows where it comes from. The player can compare it with the other versions. A later change to the first base does not go into its forks.

**Reason:** The owner wants one solid base, and to test different versions of it.

## D21. More shapes, and blocks that turn every way

**Date:** 2026-12-28

**Question:** Which block shapes does the planner have?

**Options:** The 6 shapes of version 0.2.0, about 20 more, or all shapes of the game.

**Choice:** About 20 more. Each block can also lie on its side or upside down.

**Reason:** The owner wants to get out of the blocks. The game has many more: [one article](https://www.sportskeeda.com/esports/7-days-die-how-change-block-shapes) says that a single update added 162. Each shape needs a rule for the zombies. With the turns, a small set makes many forms.

## D22. Construction goes level by level

**Date:** 2026-12-28

**Question:** How does the player follow the build?

**Choice:** One level at a time, from the bottom up, with the layout of that level.

**Reason:** This is how the owner wants to read the plan while building in the game. When a level cannot be done in one go, the guide says when to come back.

## D23. Fifteen more samples, each with its own look

**Date:** 2026-12-28

**Question:** What do the next sample bases show?

**Choice:** Fifteen bases that look like something, and teach one idea each. Every sample, old or new, also has a "Try this" line with an idea for a fork.

| Base | From day | The idea to learn |
| ---- | -------- | ----------------- |
| The Treehouse | 7 | One ladder, so they arrive one at a time |
| The Barn | 7 | Leave the doors open, and fight from above |
| Home and horde deck | 7 | Sleep in one building and fight in another |
| Covered bridge | 14 | One narrow way over a trench, with a hole in it |
| The Pillbox | 7 | The least you need: under 80 blocks |
| Girders | 21 | Three slopes from side to side, all in sight |
| The Chimney | 21 | A fall that nobody can avoid |
| The Windmill | 14 | They walk past your windows to the back door |
| The Lighthouse | 21 | The path winds around the tower that holds it |
| Plan B | 21 | A second stand to go back to |
| The Pagoda | 35 | Fight inside, on the stairs |
| The Ziggurat | 35 | Four ways in become one |
| The Rocket | 35 | One thin bridge, straight at you |
| The Skull | 35 | Two views from one place: the field and the stairs |
| The Saucer | 49 | One steel leg can hold a wide floor |

**Reason:** The owner asked for 15 more samples, to see ideas and to change them. The new shapes (D21) make forms that the first samples could not have.

**Note:** The ideas are based on the rules of the planner. Nobody has tried these bases in the game.

## D24. Build with parts and painted lines

**Date:** 2026-12-28

**Question:** How does the player build?

**Options:** The eight block tools of version 0.3.0, or parts that make their own blocks: rooms, roofs, and ramps that follow a painted line.

**Choice:** Parts and painted lines. Three tools: Select, Build and Erase. The eight old tools go away. The [controls page](controls.md) tells how it works.

**Reason:** The owner tried three prototypes. The first one had better tools for blocks, the second one had parts, and the third one had painted lines. About the third one, the owner said: "This is going in the right direction. Lets lock it in and build."

**Note:** The owner wants to play with it before saying if it is right.

- **Path** is gone as a tool. A painted ramp does the same, and it now has bars or walls at its sides.
- **Plates** is a part in the list.
- **Digging** is a part too: a pit, with an arrow for its depth.

## D25. Plots are 30% wider

**Date:** 2026-12-28

**Question:** How large can a plot be?

**Choice:** 27, 41, 53 and 67 blocks, in place of 21, 31, 41 and 51. A saved base from before gets the larger plot by itself, and stays in the middle.

**Reason:** The owner has ideas that do not fit: "I need more space to build." Each size is an odd number, so a plot has a middle block.

## D26. White changes, green adds

**Date:** 2026-12-28

**Question:** How does the player know what a handle does?

**Choice:** Two kinds, with another color, another form and another place.

| Handle | Look | What it does |
| ------ | ---- | ------------ |
| Change | White and round, with arrows on it. It sits on a bend | Moves what is there. It never adds a piece |
| Add | Green and square, with a plus. It floats in front of the end | Adds the next piece |

A click on the ground adds a piece only while the player is adding. That starts with the first click of a new line, or with the plus. The bar says so, and "Done" stops it. After that, a click on the ground only lets go.

**Reason:** In the prototype, both were white balls, and the larger one added. The owner: "It took me a minute to tell the difference and I kept building the ramp."

## D27. Build knows the jobs of a base

**Date:** 2026-12-28

**Question:** The builder makes shapes. How does it help to plan a base for horde night?

**Choice:** Parts and choices for the jobs that a base has, and a checklist that looks at the base.

| The owner asked | The answer |
| --------------- | ---------- |
| "I have the base room, but I want it on stilts" | A room has "Stands on": the ground, or stilts of 3, 5 or 8 high. The legs, the door, the ramp and the ladder go along |
| "I want to decorate with windows, doors, torches" | Windows and torches for the whole room in one tap. "Furnish" has single things, and each one stays with its room |
| "I want to combine two rooms, like connect via a hallway" | A hallway: click the first room, then the second one. It finds its own way, also up stairs and around a corner |
| "I want melee areas along the building and the ramp" | A fighting spot: click a ramp or the side of a building |

**Reason:** The owner: "Take a step back and think about what this game is about and help me build a solid base designer that can help me plan and execute in the game with all relevant information I need."

**Note:** The owner still has to play with it. The checklist works with the same estimates as Test.

## D28. A fighting spot next to a ramp has an opening

**Date:** 2026-12-28

**Question:** Does a fighting spot next to a ramp have a way in?

**Options:** Bars along the whole side, or an opening at the upper end.

**Choice:** An opening at the upper end.

**Reason:** With bars all along, the player has no way in, and the zombies must break a block to get to the player. With the opening, they have an open way, and it goes past the bars first.

## D29. The camera has no fixed middle

**Date:** 2026-12-30

**Question:** How does the player look at the base from all sides?

**Options:** Keep the camera that turns around one middle point, or a camera that goes everywhere, like in other 3D builders.

**Choice:** A camera that goes everywhere. It turns around what is under the mouse, zooms to what is under the mouse, and a drag takes hold of the base and moves it. The Look tool is now **Free move**. The keys W A S D, Q and E fly. The [controls page](controls.md#the-camera) has the full list.

**Reason:** The owner: "Right now it feels like everything is locked to the center of the map. Everything rotates from there, its hard to move around and see things from different angles." And: "The controls are what is going to make or break this."

**Note:** E was the key for Erase. It is now X, because E and Q go up and down in most 3D builders. The owner still has to try all of this.

## D30. The player can walk through the base

**Date:** 2026-12-30

**Question:** How does the player see a base with their own eyes?

**Options:** Only a still view from a fighting spot, as in Test, or walking through the whole base.

**Choice:** Walk mode in Build. The player clicks a place, stands there, and walks, runs, jumps, climbs and falls. Walls stop them and doors open. Zombies come later.

**Reason:** The owner: "is there a way for me to walk around this is a first person view?" And: "Walk, run, jump, climb and fall, on computer and phone. Zombies come later."

**Note:** The size and the speed of the body are estimates. They are in `src/config/body.ts`, so they are easy to change after a look at the game. A test walks through a hallway with stairs. That showed that its top was one block too low, so new hallways are higher above the stairs. The owner still has to try walk mode.

## D31. Walk mode works without a caught mouse

**Date:** 2026-12-30

**Question:** How do the controls of walk mode get better?

**Options:** Change the numbers only, or build the controls again.

**Choice:** Built again. The view follows the mouse without a button, also in a browser that never gives the mouse to a page. G goes in at the mouse and out again. The camera then stays near the place of the player. Esc is a pause. On a phone, a tap walks to a place, a push up on the stick runs, and one block up goes by itself. New is a duck, for gaps of one block.

**Reason:** The owner: "Good start.. but I think you can do way better with the controls." A test showed that the browser in the Claude app refuses to give the mouse to a page. There, the player had to hold a button to look around.

**Note:** That a player fits through one block with bent knees comes from a setting in the files of the game (`OneBlockCrouch`), seen on a forum. The owner can check it in the game. The owner still has to try all of this.
