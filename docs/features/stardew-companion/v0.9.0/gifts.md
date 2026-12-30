---
name: Who gets which gift?
description: "The player sees the birthdays of the season, each with the loved gift that is the least work."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / Who gets which gift?

# Who gets which gift?

As the player, I want to know which gift to bring on a birthday, so that I can get it in time.

## Requirements

1. The birthdays of the season are in order of the day
2. Each shows the loved gift that is the least work, with its picture and how to get it
3. A second loved gift shows when it is easy too, and the names of the others are below
4. A crop shows the last day to plant it for the birthday
5. When no loved gift is easy, an easy gift that the villager likes comes with it, and it says "Only liked, but easy"
6. A villager that a new player cannot meet yet has a note
7. The page of a villager has all the loved gifts in the same order

## Acceptance criteria

1. GIVEN spring WHEN the player looks at Shane THEN it says Beer, "Buy it at the Saloon"
2. GIVEN spring WHEN the player looks at Pam THEN Parsnip says "Grow it: plant by day 14"
3. GIVEN fall WHEN the player looks at Abigail on day 13 THEN Amethyst comes first, and Pumpkin does not, because it needs 13 days

## Architecture

- [Who gets which gift? on the feature page](../README.md#who-gets-which-gift)
