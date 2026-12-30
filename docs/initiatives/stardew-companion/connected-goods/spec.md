---
name: Connected goods spec
description: "The scope of the connected goods: animal pages, from ore to bar, what is in a geode, fish and wild food, and eight skills."
altitude: initiative
tags:
  - stardew-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Connected goods](README.md) / Spec

# Connected goods spec

Project: `stardew-companion`. The words are in the [glossary](glossary.md). Each line names its decision in the [decision log](decision-log.md).

## The problem

A player has a cow, a chest of ore and a bag of fish. The app tells what to do with a potato, and not with any of these.

## The solution

Each good has the links that a crop has. For example, a player searches "cow" and sees: it costs 1,500g at Marnie's, it gives Milk every day, and Milk becomes Cheese for 230g. The page of Milk leads back to the cow.

## In scope

1. Each of the 11 farm animals has a page (decision 2, not confirmed)
   - a. It shows the price or the egg, the building, when it is grown up, and how often it gives something
   - b. It lists what the animal gives, with the price and the best thing to make from it
   - c. The search finds it
2. The page of an animal product starts with the animal (decision 1)
3. The page of each good lists each way to sell it, the most gold first (decision 1)
   - a. It counts the quality and the number that the machine gives (3, not confirmed)
   - b. A line that needs Coal names it (4, not confirmed)
4. The page of a good from one thing shows the way: the thing, the machine and the time, the good (decision 1)
5. A geode lists what can be inside (5, not confirmed)
6. A fish shows Smoked Fish in its list, and Roe in a line under it (6, 7, not confirmed)
7. Mushrooms and wild food have the list too (decision 1, and 8, not confirmed)
8. The player sets eight skills for each farm, and each page shows the ones that matter there (9 to 12, not confirmed)
9. The names in "Where to get it" are links (13, not confirmed)

## Out of scope

1. Prices for the star of a good that the player holds
2. Wine and cheese that age in a Cask
3. The other things that a Fish Pond gives
4. The chances in a geode, and the ore and artifacts of a Mystery Box
5. Skills that change how much you get and not the price, such as Miner and Botanist

## What changes in the system

| Page | The change |
| --- | --- |
| [Stardew Companion](../../../features/stardew-companion/README.md) | New: the animal page and the pages of the other goods. The skills go from two to eight |

| Data | The change | One-way door? |
| --- | --- | --- |
| Animals | New file. A script writes it from the wiki | No |
| Item data | The skills that raise a price are a list. New: what a machine gives for each choice, and what is in a geode | No |
| Saved plan of a farm | A list of skills in place of two switches | No |

## How you test it

### What the owner sees

| Scope | What the owner sees |
| --- | --- |
| 1 | The search "cow" shows Cow. Its page shows 1,500g, Milk and Large Milk |
| 2 | Milk starts with the Cow, and a tap opens it |
| 3 | Large Milk: Cheese 345g, as it is 190g. Copper Ore: Copper Bar, 12g for each ore |
| 4 | Copper Bar shows 5 Copper Ore, the Furnace with 30 minutes, and the bar |
| 5 | Geode lists its minerals |
| 6 | Salmon shows Smoked Fish at 150g, and Roe under it |
| 7 | Morel shows Dried Mushrooms and Pickles |
| 8 | With Rancher on, Cheese from Milk is 276g, and Tiller is off |

### Rules worth an automatic test

- The prices agree with the wiki table of animal products, with no skill, with Rancher and with Artisan.
- The prices of Pickles from wild food and of Aged Roe agree with the wiki table of the Preserves Jar.
- A skill goes on. The skills that the game does not allow next to it go off.
