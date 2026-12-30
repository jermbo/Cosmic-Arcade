---
name: See what any good is worth
description: "Animal products, ore, fish, mushrooms and wild food list each way to sell them."
tags:
  - stardew-companion
persona: the player
depends-on: []
status: built
---

[Wiki](../../../README.md) / [Connected goods 0.6.0 stories](goods-stories.md) / See what any good is worth

# See what any good is worth

As the player, I want to see what I can make from any good and for how much, so that I sell it in the best way.

## Requirements

1. The page lists the good as it is and each thing that a machine makes from it, the most gold first
2. The gold counts the quality and the number that the machine gives
3. A line that needs Coal says so
4. A fish shows its Roe, and the Aged Roe or Caviar from it, in a line under the list
5. A good with one raw material shows the way: the material, the machine, the good
6. A good with more choices lists them, the most gold first

## Acceptance criteria

1. GIVEN no skills WHEN the player opens Large Egg THEN Mayonnaise shows 285g and gold quality
2. GIVEN no skills WHEN the player opens Golden Egg THEN Mayonnaise shows 855g for 3
3. GIVEN no skills WHEN the player opens Copper Ore THEN Copper Bar shows 12g, and "5 and 1 Coal make one for 60g"
4. GIVEN no skills WHEN the player opens Salmon THEN Smoked Fish shows 150g
5. GIVEN no skills WHEN the player opens Sturgeon THEN the line under the list shows Caviar at 500g
6. GIVEN no skills WHEN the player opens Morel THEN Pickles show 350g

## Depends on

- None

## Architecture

- [Spec](../../../initiatives/stardew-companion/connected-goods/spec.md)
