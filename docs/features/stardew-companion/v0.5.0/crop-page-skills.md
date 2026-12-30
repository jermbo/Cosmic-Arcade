---
name: Count my skills
description: "The player sets Tiller and Artisan for a farm, and each price and the planting plan use them."
tags:
  - stardew-companion
persona: the player
depends-on: [crop-page-worth]
status: built
---

[Wiki](../../../README.md) / [Connected crops 0.5.0 stories](crop-page-stories.md) / Count my skills

# Count my skills

As the player, I want to set my skills one time, so that each price in the app is the price in my game.

## Requirements

1. The page of a crop has two buttons: Tiller and Artisan
   - a. Each farm has its own skills
   - b. Artisan turns Tiller on. Tiller off turns Artisan off
2. Tiller raises the price of a vegetable, a flower and a fruit that you grew by 10%
3. Artisan raises the price of an artisan good by 40%
   - a. Not Coffee and not Oil
   - b. Not Rice, Sugar and Wheat Flour, because they are not artisan goods
4. A part of 1g is cut off, as in the game
5. The planting plan has a Tiller button too, and counts it

## Acceptance criteria

1. GIVEN the page of Potato WHEN the player turns on Artisan THEN Tiller is on too
   - a. AND the list is Pickles 294g, Juice 252g, as it is 88g
2. GIVEN Artisan is on WHEN the player turns off Tiller THEN the list is Pickles 210g, Juice 180g, as it is 80g
3. GIVEN Artisan is on WHEN the player opens Coffee Bean THEN Coffee still sells for 150g
4. GIVEN 500g on spring 1, with 10 Parsnip and 6 Potato in the plan WHEN the player turns on Tiller THEN the end of spring goes from 950g to 1,040g
5. GIVEN Tiller is on for Moss Farm WHEN the player opens another farm THEN Tiller is off

## Depends on

- [See what a crop is worth](crop-page-worth.md): the skills change the prices of that list

## Architecture

- [Spec, scope 3](../../../initiatives/stardew-companion/connected-crops/spec.md)
