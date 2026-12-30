---
name: Stardew Companion
description: "What Stardew Companion does: search, the season guide, gifts, bundles, farms and what the app keeps."
altitude: overview
tags:
  - stardew-companion
parent: ../../README.md
---

[Wiki](../../README.md) / Stardew Companion

# Stardew Companion

Stardew Companion is a phone app to use next to Stardew Valley 1.6. The player types a name and sees who loves the item, which bundle needs it and where to get it. The app is a helper made by a fan, not a game.

## The parts

| Part | What the player can do |
| ---- | ---------------------- |
| Search | Find an item, a villager or a bundle. Small typing mistakes are fine |
| Item | See where to get it, its seasons, who loves it, which bundles need it and what it makes. A crop has [more](#the-page-of-a-crop) |
| Calendar | Pick a season, then see its fish, birthdays, festivals, open bundles and a planting plan |
| Villagers | See the birthday, the home and the gifts of each villager |
| Bundles | Check off items, and filter by season or by what is still needed |
| Farms | Keep more than one farm. Each has standard bundles, remixed bundles or Joja projects |
| Settings | Pick the look and the sound, save a backup, and turn on Battery saver |

A remixed farm first asks which bundles and items it has. Only the items that the farm shows count as done. For example, a player checks Red Mushroom and later picks Beet in its place. Then the check of Red Mushroom does not count.

## The page of a crop

A seed and its crop share one page, because the player thinks of one plant. For example, "Potato Seeds" and "Potato" both open Potato, and the search shows it one time.

| Part | What it answers |
| ---- | --------------- |
| From seed to harvest | What does the seed cost, how long does it grow, and what does it give? A button puts it in the planting plan |
| What one is worth | What do I do with it? Each way to sell it, the most gold first, with the machine and the time |
| Bundles | Which bundle needs it? |
| Gifts | Who loves it, and who loves a thing that you make from it? |
| Used to make | Which dishes need it, and what do they sell for? |

A potato sells for 80g as it is, for 180g as Juice and for 210g as Pickles, and Harvey loves Pickles. A good that needs 5 fruits shows the gold for one. A flower shows the honey of a Bee House near it, because the player keeps the flower.

The page of a good that takes any fruit, vegetable or flower lists the plants that it can be made from. The best one for Pickles is Pumpkin, at 690g.

## The skills

The player sets Tiller and Artisan for each farm. Tiller raises the price of a crop by 10%, and Artisan raises an artisan good by 40%. With both, Pickles from a potato sell for 294g. Some things get no bonus, as in the game: Coffee, Oil, Sweet Gem Berry and wild fruit.

Artisan turns Tiller on, because only a Tiller can become an Artisan. The app cuts off a part of 1g, as the game does. All prices are for normal quality.

## The planting plan

The Plan tab of the calendar answers one question: "I have this much gold today, so what do I plant?"

1. The player sets the day and the gold.
2. The player picks seeds with + and −, types a number, or taps "Max" to buy as many as the gold allows.
3. The app shows the gold at the end of the season, and a calendar with each harvest day and what it sells for.

For example, a player has 500g on spring 1 and picks 10 Parsnip and 6 Potato. The seeds cost 500g. The harvests on spring 5 and spring 7 sell for 950g, so the player ends spring with about 950g.

On a phone, the result stays in sight at the bottom while the player picks. On a wide screen it stands next to the seeds. A day in the calendar shows two pictures at most, but its gold counts every crop.

The list has only the seeds that the player can buy that day and that still have time to grow. The others are in "Not on sale today", with the reason:

| Reason | Example |
| ------ | ------- |
| Too late to plant | Parsnip on spring 25 |
| Sold on spring 13 | Strawberry, from the Egg Festival |
| From year 2 | Garlic. The "Year 2+" button turns these on |
| Sold in the desert | Rhubarb. The "Desert" button turns these on |
| Not sold in a shop | Carrot |
| Gives nothing to sell | Grass Starter |

A crop that lives into the next season, such as corn, shows what it earns later in its own sentence.

The plan counts Tiller. It does not count crop quality, fertilizer, other skills, rice next to water, or new seeds that you buy with the harvest gold. Seeds that grow in all seasons, the greenhouse and Ginger Island are not in it.

The rules are in `src/core/crops.ts` and `src/core/plan.ts`. The gold per day agrees with the wiki page "Crops". The wiki leaves out small chances of an extra crop, and the app counts them.

## What the app keeps

The farms, with their skills and planting plans, and the settings are on the device only. There is no account. The player can export a file and import it again: "Add" keeps the farms that are here, and "Replace" removes them first.

When the app cannot read a save, it changes nothing. The player can download the damaged save, start again or import a backup.

## Where the data comes from

A script reads the [Stardew Valley Wiki](https://stardewvalleywiki.com) and writes the data files of the app. The app works offline after the first visit.

The data has the growing time of each crop, the days until it grows again, how many items one harvest gives and the shop, the price and the year of its seed. The page of a crop shows these numbers. It also has the group of each plant, what each machine takes, and how to work out the price.

The [README of the app](../../../games/stardew-companion/README.md) tells how the code is organized and how to update the data.
