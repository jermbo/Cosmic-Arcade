---
name: Compare each Speed-Gro
description: "A crop page shows how fast the plant grows with each Speed-Gro, and if that pays for it."
tags:
  - stardew-companion
persona: the player
depends-on: []
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / Compare each Speed-Gro

# Compare each Speed-Gro

As the player, I want to compare each Speed-Gro for one plant, so that I only buy it when it pays.

## Requirements

1. The page of each crop shows the plant with no Speed-Gro, and with each of the three kinds
2. Each line shows the days to grow, the harvests, the price and the gold more or less than with no Speed-Gro
3. The player sets the day of planting. It is the day of the planting plan
4. One sentence names the best one to buy, or says that none of them pays
5. Agriculturist counts, and the page says that it does not go with Artisan
6. A plant that grows all year shows only the days
7. The planting plan has [its own story](../v0.8.0/speed-gro-plan.md)

## Acceptance criteria

1. GIVEN summer 1 and no skills WHEN the player opens Blueberry THEN Speed-Gro shows 11 days, 5 harvests and 51g more
2. GIVEN spring 1 and no skills WHEN the player opens Potato THEN the page says that no Speed-Gro from a shop pays for itself
3. GIVEN Artisan WHEN the player turns on Agriculturist THEN Artisan is off and every line has fewer days
4. GIVEN summer 28 WHEN the player opens Starfruit THEN the page says that it is too late to plant
5. GIVEN the page of Tea Leaves THEN there is no Speed-Gro, because tea grows on a bush

## Depends on

- None

## Architecture

- [Speed-Gro on the feature page](../README.md#speed-gro)
