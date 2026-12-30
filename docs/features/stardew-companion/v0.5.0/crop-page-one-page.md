---
name: See a crop and its seed on one page
description: "A seed and its crop open one page, with the way from the seed to the harvest, the bundles and a button to the planting plan."
tags:
  - stardew-companion
persona: the player
depends-on: []
status: built
---

[Wiki](../../../README.md) / [Connected crops 0.5.0 stories](crop-page-stories.md) / See a crop and its seed on one page

# See a crop and its seed on one page

As the player, I want one page for a seed and its crop, so that I see the whole plant and can plan it, no matter which one I tapped.

## Requirements

1. The page of a seed is the page of its crop, for each of the 47 crops
   - a. A seed that gives no single crop, such as Spring Seeds, keeps its own page
2. The page shows three steps: the seed, the growing time and one harvest
   - a. The seed: its name, its price and its shop. Without a price, where to get it
   - b. The growing time: the days, and the last day to plant it in the season
   - c. The harvest: how many, and when it grows again
3. The page shows the bundles that need the crop
4. A button puts one seed in the planting plan and opens the Plan tab
   - a. The season is the season of the calendar. When the crop does not grow in it, it is the first season of the crop
   - b. When the seed is already in the plan, the button shows how many, and only opens the plan
   - c. When you cannot buy the seed on the day of the plan, the page tells why
5. The search shows one result for a seed and its crop
   - a. The name of the seed finds the crop, and the result tells what it grows from

## Acceptance criteria

1. GIVEN the search WHEN the player types "potato" THEN Potato is there one time, and Potato Seeds is not there
2. GIVEN the search WHEN the player types "rare seed" THEN the first result is Sweet Gem Berry
   - a. AND it tells "Grow from Rare Seed"
3. GIVEN the address of Potato Seeds WHEN the player opens it THEN the page has the title Potato
   - a. AND it shows "50g", "6 days" and the Spring Crops bundle
4. GIVEN spring 1 and an empty plan WHEN the player taps the button on Potato THEN the Plan tab shows 1 Potato
5. GIVEN spring 25 WHEN the player opens Potato THEN the page shows "Too late to plant"

## Architecture

- [Spec, scope 1, 5 and 6](../../../initiatives/stardew-companion/connected-crops/spec.md)
