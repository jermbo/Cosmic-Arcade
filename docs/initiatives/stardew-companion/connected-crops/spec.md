---
name: Connected crops spec
description: "The scope of the connected crop pages: one page for a seed and its crop, the prices of each good, the skills of a farm, gifts one step further and a button to the plan."
altitude: initiative
tags:
  - stardew-companion
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Connected crops](README.md) / Spec

# Connected crops spec

Project: `stardew-companion`. The words are in the [glossary](glossary.md). Each line names its decision in the [decision log](decision-log.md).

## The problem

A player has 20 potatoes and the phone next to the game. The player wants to know what to do with them: sell them, put them in a jar, or give one away. Today the app has a page for the seed and a page for the potato, and neither one answers that.

## The solution

One page tells the whole story of the crop. For example, a player searches "potato" and sees: the seed costs 50g at Pierre's, it is ready after 6 days, Pickles bring the most gold with 210g, Harvey loves Pickles, and the Spring Crops bundle needs one.

## In scope

1. A seed and its crop open the same page, for the 47 crops (decisions 1, 2)
   - a. The page shows the way from the seed to the harvest: the price and the shop, the growing time, and one harvest (1)
   - b. The search shows one result for both, and the name of each one finds it (12, not confirmed)
2. The page lists each way to sell the crop, the most gold first (decision 3)
   - a. Each line has the price, the machine and the time (3 a)
   - b. A good that needs more than one shows the gold for one (8, not confirmed)
   - c. A flower shows its honey in a line under the list (9, not confirmed)
   - d. Fruit from a tree has the list too (14, not confirmed)
3. The player sets Tiller and Artisan for each farm (decision 4)
   - a. Each price of a crop and of an artisan good uses them (4)
   - b. The planting plan uses Tiller (4 a)
   - c. Artisan turns Tiller on, and Tiller off turns Artisan off (10, not confirmed)
4. The page shows who loves and likes the crop, and who loves a next step (decision 5)
5. The page shows the bundles that need the crop (decision 6)
6. A button puts the seed in the planting plan and opens it (decision 6)
   - a. When you cannot buy the seed that day, the page tells why
7. The page of an artisan good lists what you can make it from (13, not confirmed)
8. The dishes that use the crop are a list of their own, with their price (7, not confirmed)

## Out of scope

1. Animals, fish and mining (decision 2)
2. Prices for silver, gold and iridium quality, and fertilizer (11, not confirmed)
3. Other professions, such as Rancher and Agriculturist (decision 4)
4. Wine and cheese that age in a Cask (decision 3)
5. A link from the page of a villager to the crop behind a gift (decision 5)

## What changes in the system

| Page | The change |
| --- | --- |
| [Stardew Companion](../../../features/stardew-companion/README.md) | New: the crop page and the skills. The planting plan counts Tiller |

| Data | The change | One-way door? |
| --- | --- | --- |
| Item data | New: the group of a plant, the skill that raises a price, what a good can be made from, and its price as numbers | No. A script writes it from the wiki |
| Saved plan of a farm | New: Tiller and Artisan. A save without them reads as "no" | No |

## How you test it

### What the owner sees

| Scope | What the owner sees |
| --- | --- |
| 1 | The search "potato" shows one Potato. Its page and the address of Potato Seeds show the same thing |
| 2 | Potato: Pickles 210g, Juice 180g, as it is 80g |
| 3 | With Artisan on: Pickles 294g, Juice 252g, as it is 88g. The plan shows more gold too |
| 4 | Potato shows that Harvey loves Pickles |
| 5 | Potato shows the Spring Crops bundle |
| 6 | The button on Potato opens the Plan tab in spring with one more potato seed |
| 7 | Pickles starts with Pumpkin, at 690g |
| 8 | Potato shows Hashbrowns, at 120g |

### Rules worth an automatic test

- A crop and the skills go in. The goods with their gold come out, in their order.
- The goods agree with the honey table of the wiki, and with the exceptions: no Juice from hops, no Dried Fruit from grapes, nothing from a Sweet Gem Berry.
- A search goes in. A crop comes out one time, and never its seed.
- An old save goes in. The skills are off, and nothing else changes.
