---
name: See what a crop is worth
description: "The page of a crop lists each way to sell it, the most gold first, with the machine and the time."
tags:
  - stardew-companion
persona: the player
depends-on: [crop-page-one-page]
status: built
---

[Wiki](../../../README.md) / [Connected crops 0.5.0 stories](crop-page-stories.md) / See what a crop is worth

# See what a crop is worth

As the player, I want to see each thing that I can make from a crop with its price and its time, so that I know what to do with my harvest.

## Requirements

1. The page lists the crop as it is and each artisan good from it, the most gold first
   - a. Each line has the gold, the machine and the time
   - b. The line with the most gold has the mark "Most gold". Two lines with the same gold both have it
   - c. A tap on a good opens its page
2. A good that needs more than one shows the gold for one, and the price of the good
3. A flower shows its honey in a line under the list
4. Fruit from a tree has the list too
5. The dishes that use the crop are a list of their own, with their price
6. The page of an artisan good lists the plants that you can make it from, the most gold first

## Acceptance criteria

1. GIVEN no skills WHEN the player opens Potato THEN the list is Pickles 210g, Juice 180g, as it is 80g
2. GIVEN no skills WHEN the player opens Blueberry THEN Jelly and Wine show 150g, and both have the mark "Most gold"
   - a. AND Dried Fruit shows 80g for one, and 400g for 5
3. GIVEN no skills WHEN the player opens Hops THEN the list has Pale Ale at 300g, and no Juice
4. GIVEN no skills WHEN the player opens Poppy THEN the honey line shows 380g
5. GIVEN the page of Sweet Gem Berry THEN it shows 3,000g and no artisan good
6. GIVEN the page of Pickles THEN its list starts with Pumpkin at 690g

## Depends on

- [See a crop and its seed on one page](crop-page-one-page.md): the list is a part of that page

## Architecture

- [Spec, scope 2, 7 and 8](../../../initiatives/stardew-companion/connected-crops/spec.md)
