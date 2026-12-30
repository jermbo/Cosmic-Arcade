---
name: What should I buy?
description: "The player types the gold and sees which seeds to buy, how many, and what they bring in."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / What should I buy?

# What should I buy?

As the player, I want to know what to buy with my gold, so that I do not have to compare every seed.

## Requirements

1. The screen asks for the gold, the room for plants, the day of planting and the goal, and it remembers the last ones
2. The best buy says how many to buy, the cost, the first harvest day and the profit
3. The other seeds that pay are below it, the best first
4. A Speed-Gro is in the answer only when a shop has it that day and it brings in more
5. When there is nothing to buy, one sentence says why
6. "Mix seeds and see each harvest day" opens the planting plan. An empty plan starts with the best buy

## Acceptance criteria

1. GIVEN spring 1 and 500g WHEN the player opens the app THEN it says "Buy 8 Green Bean" with 1,440g profit
2. GIVEN the same WHEN the player taps "Gold back fast" THEN it says "Buy 25 Parsnip", ready on spring 5
3. GIVEN spring 1 and 10g WHEN the player looks THEN it says that the cheapest seed costs 20g
4. GIVEN a plan with seeds WHEN the player opens it from Buy THEN the seeds are still the same

## Architecture

- [What should I buy? on the feature page](../README.md#what-should-i-buy)
