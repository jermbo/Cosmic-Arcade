---
name: Count every skill
description: "Eight skills raise the prices, and each page shows the ones that matter there."
tags:
  - stardew-companion
persona: the player
depends-on: [goods-worth]
status: built
---

[Wiki](../../../README.md) / [Connected goods 0.6.0 stories](goods-stories.md) / Count every skill

# Count every skill

As the player, I want the prices to count every skill that I have, so that they are the prices in my game.

## Requirements

1. The app knows Tiller, Rancher, Artisan, Blacksmith, Gemologist, Fisher, Angler and Tapper
2. A page shows only the skills that change a price on it
3. A skill turns on the skill that it needs, and turns off the skill that you cannot have next to it
   - a. The page says which two do not go together
4. The planting plan still shows Tiller only

## Acceptance criteria

1. GIVEN Rancher WHEN the player opens Milk THEN Cheese shows 276g, and Milk shows 150g
2. GIVEN Rancher WHEN the player opens Truffle THEN it shows 625g
3. GIVEN Artisan WHEN the player turns on Rancher THEN Artisan and Tiller are off
4. GIVEN Angler WHEN the player opens Salmon THEN it shows 112g
5. GIVEN Blacksmith WHEN the player opens Copper Bar THEN it shows 90g

## Depends on

- [See what any good is worth](goods-worth.md)

## Architecture

- [Spec](../../../initiatives/stardew-companion/connected-goods/spec.md)
