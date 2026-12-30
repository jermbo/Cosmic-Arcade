---
name: Speed-Gro in the planting plan
description: "The player picks a Speed-Gro for each seed in the plan, and sees the new harvest days, the cost and what it brings in."
tags:
  - stardew-companion
persona: the player
depends-on:
  - speed-gro
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / Speed-Gro in the planting plan

# Speed-Gro in the planting plan

As the player, I want to pick a Speed-Gro for a seed in my plan, so that I see the new harvest days on the calendar.

## Requirements

1. A seed in the plan has four buttons: None, Speed-Gro, Deluxe and Hyper
2. Each button shows what one plant earns more or less with it. "Not sold" means that no shop has it that day
3. One sentence tells how many days sooner the crop is ready, and how many harvests come on top
4. The calendar moves the harvests, and marks each day that has a crop with Speed-Gro
5. The cost, the gold that is left, and Max count one Speed-Gro for each seed
6. Below the calendar, the plan tells how many of each kind to get, and if all of it together pays
7. When a seed is too late without Speed-Gro, it stays in the list if a kind from a shop still makes it pay
8. A seed keeps its place in the list when the player picks a Speed-Gro
9. Each season keeps its own choices, and a saved plan keeps them too

## Acceptance criteria

1. GIVEN summer 1 and 10 Blueberry seeds WHEN the player picks Speed-Gro THEN the harvests are on day 12, 16, 20, 24 and 28, and the plan brings in 510g more than the Speed-Gro costs
2. GIVEN year 1 WHEN the player looks at Deluxe and Hyper THEN both show "Not sold"
3. GIVEN summer 17 WHEN the player looks at Melon THEN it says "Only in time with Speed-Gro"
4. GIVEN a Speed-Gro on a seed WHEN the player takes out the last seed THEN the choice is gone too

## Depends on

- [Compare each Speed-Gro](../v0.7.0/speed-gro.md)

## Architecture

- [Speed-Gro on the feature page](../README.md#speed-gro)
