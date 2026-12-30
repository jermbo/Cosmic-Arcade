---
name: See what an animal gives
description: "The page of an animal shows its price, what it gives and what that becomes."
tags:
  - stardew-companion
persona: the player
depends-on: []
status: built
---

[Wiki](../../../README.md) / [Connected goods 0.6.0 stories](goods-stories.md) / See what an animal gives

# See what an animal gives

As the player, I want to see what an animal costs and what it gives, so that I know which one to buy.

## Requirements

1. Each of the 11 farm animals has a page, and the search finds it by name
2. The page shows the price at Marnie's or the egg that it hatches from, the building, when it is grown up, and how often it gives something
3. The page lists each thing that the animal gives, with its price, the best thing to make from it and who loves it
   - a. A thing that needs friendship says so
4. The page of an animal product starts with the animal, and a tap opens it

## Acceptance criteria

1. GIVEN the search WHEN the player types "cow" THEN the first result is Cow
2. GIVEN the page of Cow THEN it shows 1,500g, Barn, Milk and Large Milk
3. GIVEN the page of Void Chicken THEN it shows the Void Egg that it hatches from, and no price
4. GIVEN the page of Wool THEN it shows both the Rabbit and the Sheep

## Depends on

- None

## Architecture

- [Spec](../../../initiatives/stardew-companion/connected-goods/spec.md)
