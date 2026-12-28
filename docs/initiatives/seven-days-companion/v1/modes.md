---
name: Build, Test and Construction
description: "How the planner splits free building, testing against a horde, and the step-by-step guide, and what each one shows."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Build, Test and Construction

# Build, Test and Construction

The planner has two modes and one test. Each one answers one question ([D17](decision-log.md#d17-a-build-mode-and-a-construction-mode)).

| Where | The question | Can the base change? | The look |
| ----- | ------------ | -------------------- | -------- |
| **Build** | What if I put a block here? | Yes | Day or dark |
| **Test**, inside Build | What does a horde do to it? | No. A test change stays a test until the player keeps it | Red horde night |
| **Construction** | What do I place next? | No | Blueprint |

The tabs are Build, Construction and Bases. Zombies was a tab before version 0.3.0. Its three parts are now in Test.

## Build

The 3D view opens first and fills the screen ([D19](decision-log.md#d19-build-in-3d)). The flat plan is a second view of the same blocks. A wide screen can show both.

### Tools in 3D

| Input | What it does |
| ----- | ------------ |
| Tap or click a face | Puts the block of the brush against that face |
| Hold a finger still, or move the mouse | Shows where the block goes, before it is there |
| Drag with one finger or the left button | Turns the view. It never builds |
| Two fingers, or the wheel | Zooms and moves the view |
| Right click | Takes the block out |
| Fill or Walls, then two taps | The first tap sets the level. The second one stays on that level |
| Select, then two taps | Takes the box between two blocks, over many levels |

- **Hold the level.** With this on, each tap lands on the open level, also in the air. Without it, a tap needs a block or the ground.
- **A thin shape turns by itself.** A plate, a pole at the side, bars, a railing or a ladder turns to the block that the player tapped the side of.

### Show

One button, "Show", holds what the player can see on top of the base. All of it is off at the start ([D18](decision-log.md#d18-information-is-a-toggle)).

| Toggle | What it shows |
| ------ | ------------- |
| Enemy paths | The main route, with its length and the steps to spare. With no spot yet, the planner asks where the player stands |
| Load bearing | How well each block holds, in four colors. The words "Stands" or "3 fall" |
| What is new | New and stronger blocks, and what is gone. It compares with the last horde, or with another version |
| Trap reach | A ring for each trap whose reach the player gave |
| Hide what is above | Only the levels up to the open one |

Each toggle works while the player builds.

## Test

"Test" in Build opens the horde night. It has the parts Route, Spots and Damage. The [pathing page](pathing.md) tells how the routes work. The way back to Build is one tap, or the back button of the phone.

## Construction

Construction is the guide for next to the game. It goes up level by level ([D22](decision-log.md#d22-construction-goes-level-by-level)).

- **Levels.** A row with each level and how much of it is done. A tap opens the first step of that level that is not done.
- **Plan.** The open step on its level, with order numbers and counts from the start corner.
- **3D.** The base as it is after this step.
- **Sides.** The base from the front, right, back or left, with numbers for the levels. A cut goes into the base, one block at a time, and shows what is inside.
- **Turned blocks.** The step names how a block lies, for example "4 concrete ramps, upside down". A tap on a block tells which way it faces.

### When a level is not done in one go

Two kinds of work make the player come back to a lower level. The guide then says "Come back to level 3".

1. **Blocks that hang.** Only a block above them holds them, so they wait for that level.
2. **Upgrades.** They come after the whole first build.
