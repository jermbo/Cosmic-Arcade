---
name: What does it take?
description: "The player sees the gold and the materials for each building and each crafting recipe."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / What does it take?

# What does it take?

As the player, I want to know what a building or a recipe takes, so that I can collect it in time.

## Requirements

1. Each building shows what it is good for, its gold and its materials
2. The page of a building shows the days until it is ready, the building before it, the next one, and who can live in it
3. A building that is an upgrade also shows what the whole way costs
4. Each recipe shows its materials, how many it makes and how the player learns it
5. The page of a material lists the buildings that need it
6. The search looks at the names and at the materials, in both parts

## Acceptance criteria

1. GIVEN the page WHEN the player looks at the Coop THEN it says 4,000g, 300 Wood and 100 Stone
2. GIVEN the page of the Deluxe Coop WHEN the player looks at "From the start" THEN it says 34,000g, 1,200 Wood and 450 Stone
3. GIVEN the search WHEN the player types "hardwood" THEN the Stable is there, and the Silo is not

## Architecture

- [What does it take? on the feature page](../README.md#what-does-it-take)
