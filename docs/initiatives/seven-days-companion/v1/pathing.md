---
name: Zombie routes
description: "How the planner estimates where zombies walk, what they break and where they fall, and which numbers are not confirmed."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Zombie routes

# Zombie routes

The planner shows the route that a zombie is likely to take from the edge of the plot to the player. It is an estimate, and the planner always says so.

## The main idea

A zombie takes the cheapest route, not the shortest one. Each step has a small cost. To break a block has a larger cost, which grows with the hit points of the block. So a long open ramp can win against one concrete wall.

Player guides describe the game this way (see [Sources](#sources)). We found no page from the developer that confirms it, so tests in the game matter.

**Example:** the player stands on a platform 14 blocks up. A ramp of 30 steps leads to it. The ramp is open, so zombies take it. The player then puts a steel door at the top. If the door costs more than the wall next to it, the route moves to the wall. The planner shows this change before the player builds it.

## What the player can do

1. Put a **player spot** on the grid: the place where they stand on horde night. A design can have up to 6, to compare them.
2. Choose the **sides** that the horde comes from: one side, or all four.
3. See the **main route** in 2D and in 3D, with a direction and its cost.
4. See the **other routes** that are almost as cheap. A small change can make one of these the main route.
5. See the **blocks that zombies attack** on the route.
6. See each **fall**: the place where they fall, how far, and where they land.
7. See the **way back**: the route from the landing place to the player again.
8. Try a **"what if"**: open a gap, close a door or break a block, and see the old and the new route together.
9. Get **warnings**:
   - There is no open route, so zombies attack the base.
   - A second route costs almost the same as the main one.
   - A zombie that falls lands near a pillar that holds the base.
   - There is no way back from the landing place.
10. **Draw a path** from point to point, and see the new route before it is built.
11. See the **shortcut**: the cheapest way that breaks a wall, and how many steps are left before zombies take it.
12. See the **traps** on the route.
13. **Watch** a zombie walk the route.

## The shortcut

A maze can get too long. Then it is cheaper to break a wall than to walk. The planner looks for two routes: the cheapest open one, and the cheapest one that breaks at least one block. The difference is the number of steps "to spare". A block counts only when it skips at least 4 steps of the open route. The low wall beside the player skips nothing, so it is not a shortcut.

**Example:** the open route costs 46. The way through a wall costs 62. The player has 16 steps to spare. A path that is 20 steps longer sends the zombies through the wall. A stronger wall gives more steps.

The costs of the walls are rough guesses (see [The numbers](#the-numbers)), so the steps to spare are a guess too.

## What a spot sees

The planner draws a line from the eyes of the player, 1.6 blocks above the floor, to each step of the route. A full block, a door or a plate in the way stops the line. Bars do not. The reach of a club is 3 blocks. It is not confirmed, and the player can change it.

## How the estimate works

1. A place is open when the block below is solid and the 2 cells above it are free.
2. From an open place a zombie can walk to the 4 sides, go up 1 block, fall down, or climb a ladder.
3. A zombie can also go through a block. Each material has its own cost, and the player can change it.
4. The planner finds the cheapest route from each side to the player spot.
5. A block that a zombie can walk on from its lowest point to its top, such as a ramp or a thin slab, is no wall for its feet. Each other shape counts as a full block.
6. The planner finds the places next to the route where a hit or a missing block makes a zombie fall. From each landing place, it finds the way back.
7. A route changes when the base changes, so the planner runs this again after each edit.

The code is pure TypeScript in the engine, like the stability check.

## The numbers

All of these are in the data file, and the player can change them in the app. Each one shows "not confirmed" until the owner tests it in the game.

| Number | Start value | State |
| ------ | ----------- | ----- |
| Cost to walk 1 block | 1 | One guide |
| Cost to break a wood frame | 5 | One guide |
| Cost to break wood | To find | Not known |
| Cost to break cobblestone | 20 | One guide |
| Cost to break concrete | 50 | One guide |
| Cost to break steel | 100 | One guide |
| Hit points of wood | 500 | Guides do not agree: 250 and 500 |
| Hit points of cobblestone | 1,500 | Guides do not agree: 500 and 1,500 |
| Hit points of concrete | 5,000 | Guides do not agree: 2,500 and 5,000 |
| Hit points of steel | 10,000 | Guides agree |
| Jump height | 1 block | Not confirmed |
| Fall that makes a zombie attack what is near it | About 9 to 11 blocks | Players do not agree. No page checked |
| Time that it attacks before it looks for a route again | About 15 seconds | One player's guess. No page checked |

The hit points are for the horde damage. The route uses the costs.

The fall matters most for a base with a fall of 14 blocks or more. Players say that a zombie that falls far can attack the blocks near it for a time, and then look for a route again. So the planner must show what is near each landing place.

## How we make it better

The owner builds a small test base in a creative world and watches the zombies. We save that base with the route that they took. It becomes a test of the engine. Each test base makes the estimate more true, and shows when a change makes it worse.

First test bases:

1. An open ramp to a platform, with a fall of 14 blocks.
2. The same base with a door at the top of the ramp.
3. The same base with a gap in the ramp.
4. A closed box with one weak wall.

## Not in the estimate

- Zombies that push each other, and hits that throw a zombie off the route.
- Special zombies: spiders, cops, demolishers and vultures.
- Hills and uneven ground.
- Zombies that dig from below. This can come when the plot below ground works.

## Sources

Read on 2026-12-25. Both pages are from fans, not from the developer.

- [Base defense and AI pathing](https://wiki.7d2d.net/basics/base-defense-and-ai-pathing.html): distance and broken blocks as one cost, the table of costs, and one set of hit points.
- [Base building guide](https://xgamingserver.com/blog/7-days-to-die-base-building-guide/): the other set of hit points, the mass and the cost of blocks.

The numbers about falls come from summaries of player discussions in a web search. We did not find the page that holds them, so test these first.
