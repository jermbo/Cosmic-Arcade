---
name: Seven Days Companion v1
description: "The plan for a base planner for 7 Days to Die: design a base, check that it stands, see where zombies walk, then build it step by step."
altitude: initiative
tags:
  - seven-days-companion
---

[Wiki](../../../README.md) / Seven Days Companion v1

# Seven Days Companion v1

Seven Days Companion (`games/seven-days-companion`) is a base planner for the game 7 Days to Die. It has two jobs: to try possible layouts, and to be something to look at while the player builds in the game. Version 1 must show if this is a good idea. Parts that do not help with that come later.

The first version, 0.1.0, had all parts for one play-test of the owner ([D9](decision-log.md#d9-build-all-parts-for-one-test)). Version 0.2.0 adds what the owner missed in that test: a maze tool, combat spots, plates, a base that grows over time, and eight samples. After that came five bases that each grow over five hordes ([D16](decision-log.md#d16-five-bases-over-five-hordes)). Version 0.3.0 splits the work into a free Build mode and a step-by-step Construction mode, and adds building in 3D, forks and more shapes ([D17](decision-log.md#d17-a-build-mode-and-a-construction-mode)). Version 0.4.0 builds with parts and painted ramps in place of blocks, on larger plots ([D24](decision-log.md#d24-build-with-parts-and-painted-lines)). Version 0.5.0 adds the jobs of a base: stilts, windows and torches, hallways, fighting spots, furniture, and a checklist for horde night ([D27](decision-log.md#d27-build-knows-the-jobs-of-a-base)).

The [spec](spec.md) holds the full scope. The [modes page](modes.md) tells what each mode is for. The [controls page](controls.md) tells how the player builds. The [pathing page](pathing.md) tells how the zombie routes work. The [decision log](decision-log.md) records what the owner decided.

## Goals

1. **Play with ideas.** The player tries strange designs with no cost, and compares them.
2. **Know that it stands.** The planner shows which blocks fall before the player builds them.
3. **Explore zombie routes.** The player sees where a horde walks, what it breaks, and where it falls.
4. **Know the cost.** The planner shows what to gather, and what is left to gather.
5. **Build with no mistakes.** The guide gives one safe step at a time.

## The parts

The first plan had one release for each part. The owner chose to test them all together.

| Part | What the player gets |
| ---- | -------------------- |
| Build | A large plot in 3D and as a plan, below ground, parts that make their own blocks, select and copy, saved parts, build stages, toggles for what to see |
| Shapes | 26 shapes that turn every way |
| Forks | Versions of one base, side by side |
| Jobs of a base | Rooms on stilts, windows, torches, furniture, hallways between rooms, and fighting spots next to a ramp or on a building |
| Checklist | What the base still needs for horde night, with a button for each next step |
| Ramps | Paint a way that climbs, goes flat, turns and connects to a building, with sides and pillars, and see the route at once |
| Check | Stability, pillars, how much must break before something falls, plates, cost |
| Test: route | Routes, falls, breaks, the shortcut through a wall, and a comparison when a block changes |
| Test: spots | More than one place to fight from, side by side, and a look from each one |
| Over time | One design for each horde day, with only the new work and the new cost |
| Test: damage | Break blocks and watch what falls, repair cost, traps and power |
| Construction | The guide level by level, the sides of the base, the start corner, trips, stock |
| Bases | 28 samples with an idea to change each one, the idea generator, and all designs side by side |
| Offline | Install, and use with no network |

## Later

- Sharing: a design as a link, a QR code or a file, to move it to another device or give it to a friend ([D7](decision-log.md#d7-sharing-comes-later)).
- Existing buildings of the game, such as a house that the player makes stronger.
- Special zombies: spiders that climb and jump, cops that spit, demolishers, vultures.
- All block shapes of the game.
- Values for mods.
- Automatic sync between devices, and accounts.

## The prototype

The prototype is `games/seven-days-companion/references/prototype.html`. Its logic was tested on 2026-12-25 with all 540 bases that its generator can make:

- Each base stands, and each step of each guide stands.
- Each guide places each block one time.
- Export and import give the same grid.
- A straight arm holds 8 wood, 12 cobblestone, 12 concrete or 16 steel blocks.
