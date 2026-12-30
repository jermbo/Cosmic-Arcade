---
name: What do animals give?
description: "The player sees what each farm animal costs, what it gives and the gold for a day."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / What do animals give?

# What do animals give?

As the player, I want to compare the farm animals, so that I know which one to get next.

## Requirements

1. All 11 farm animals are on one page, in a list for the Coop and one for the Barn
2. Each shows its price or its egg, its building and how often it gives something
3. Each product shows its price and the best thing to make from it, with the skills of the farm
4. Each animal shows the gold for a day
5. A product that only comes from an animal that likes the player says so
6. A tap opens the page of the animal, and from there the page of its building

## Acceptance criteria

1. GIVEN no skills WHEN the player looks at the Cow THEN it says "Milk 125g → Cheese 230g" and "230g a day"
2. GIVEN no skills WHEN the player looks at the Goat THEN it says "200g a day", because it gives milk every 2 days
3. GIVEN the search WHEN the player types "cheese" THEN only the Cow and the Goat are there

## Architecture

- [What do animals give? on the feature page](../README.md#what-do-animals-give)
