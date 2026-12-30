---
name: What can I catch?
description: "The player picks the time of the day and the weather, and sees which fish bite, by place."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / What can I catch?

# What can I catch?

As the player, I want to see which fish bite now, so that I know where to go with my rod.

## Requirements

1. The player picks morning, afternoon or night, and dry or rain
2. The fish are in groups by place, and the best price comes first
3. Each fish shows its hours, its price and what is special about it
4. Fish in places that are far away and legendary fish are in groups of their own
5. The fish of the season that do not bite now are in a closed list at the end
6. With a farm that does bundles, a filter shows only the fish that the bundles still need

## Acceptance criteria

1. GIVEN a dry morning in spring WHEN the player picks Rain THEN Catfish is in the River list
2. GIVEN a summer night WHEN the player looks at the Ocean THEN Tuna is not there, because it stops at 7pm
3. GIVEN any time WHEN a fish lives in the river and in the lake THEN it is in both groups

## Architecture

- [What can I catch? on the feature page](../README.md#what-can-i-catch)
