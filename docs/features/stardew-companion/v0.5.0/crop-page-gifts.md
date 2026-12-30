---
name: Find the gift behind a crop
description: "The page of a crop shows who loves it, and who loves a good or a dish that you make from it."
tags:
  - stardew-companion
persona: the player
depends-on: [crop-page-worth]
status: built
---

[Wiki](../../../README.md) / [Connected crops 0.5.0 stories](crop-page-stories.md) / Find the gift behind a crop

# Find the gift behind a crop

As the player, I want to see who loves the things that I can make from a crop, so that one potato becomes the right gift.

## Requirements

1. The page shows who loves and who likes the crop
2. The page lists each good that somebody loves, with the villagers who love it
   - a. A tap on a villager opens the page of the villager
3. A dish in the list of dishes shows who loves it

## Acceptance criteria

1. GIVEN the page of Potato THEN it shows "Almost everyone likes it", and not Abigail, Haley, Jas, Sam and Vincent
   - a. AND it shows that Harvey loves Pickles
2. GIVEN the page of Blueberry THEN it shows that Harvey and Leah love Wine
3. GIVEN the page of Coffee Bean THEN it shows that Harvey loves Coffee

## Depends on

- [See what a crop is worth](crop-page-worth.md): it gives the goods of a crop

## Architecture

- [Spec, scope 4](../../../initiatives/stardew-companion/connected-crops/spec.md)
