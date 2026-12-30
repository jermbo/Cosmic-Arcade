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
| Search | Find an item, an animal, a villager or a bundle. Small typing mistakes are fine |
| Item | See where to get it, its seasons, what it is worth, who loves it, which bundles need it and what it makes. A [crop](#the-page-of-a-crop) and [other goods](#the-other-goods) start with where they come from |
| Animal | See what a [farm animal](#the-page-of-an-animal) costs, what it gives and what that becomes |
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
| With Speed-Gro | How much faster does it grow, and [does that pay](#speed-gro)? |
| Bundles | Which bundle needs it? |
| Gifts | Who loves it, and who loves a thing that you make from it? |
| Used to make | Which dishes need it, and what do they sell for? |

A potato sells for 80g as it is, for 180g as Juice and for 210g as Pickles, and Harvey loves Pickles. A good that needs 5 fruits shows the gold for one. A flower shows the honey of a Bee House near it, because the player keeps the flower.

The page of a good with more choices lists what it can be made from. The best one for Pickles is Magma Cap at 850g, and the best plant is Pumpkin at 690g.

## Speed-Gro

The stories are [the crop page](v0.7.0/speed-gro.md) and [the planting plan](v0.8.0/speed-gro-plan.md). Every crop page compares four ways to grow one plant: no Speed-Gro, Speed-Gro, Deluxe Speed-Gro and Hyper Speed-Gro. The player sets the day of planting. Each line shows the days to grow, the number of harvests, a small calendar line and the gold more or less than with no Speed-Gro.

Speed-Gro only pays when it fits in one more harvest before the plant dies. For one plant on day 1:

| Crop | Speed-Gro | Deluxe Speed-Gro |
| ---- | --------- | ---------------- |
| Blueberry | 11 days in place of 13, 51g more | 9 days, 1g more |
| Starfruit | 11 days in place of 13, 100g less | 9 days, 270g more |
| Potato | 5 days in place of 6, 50g less | 4 days, 50g less |

How the app counts:

- A plant that gives one harvest is planted again the same day, with a new seed. The Speed-Gro stays in the soil, so it is paid once.
- For a plant that grows again, Speed-Gro only makes the first harvest faster.
- No shop sells Hyper Speed-Gro. Its line shows the gold before the cost of crafting.
- Deluxe Speed-Gro costs 150g at Pierre's from year 2. It costs 80g at the Oasis when "Desert" is on in the planting plan, or when the seed is from the Oasis too.
- The crop is sold as it is, with Tiller when the player has it.
- A plant that grows all year, such as Cactus Fruit, shows only the days.

The day is the same as in the planting plan.

In the planting plan, each seed that the player takes has the same four choices. The harvest days move on the calendar, and a small picture of the Speed-Gro marks them. The plan differs from the crop page in three ways:

- The plan has one planting. A plant that gives one harvest is not planted again, so the button shows only a cost.
- A Speed-Gro has a price only when a shop has it on the day of the plan: Speed-Gro at Pierre's from spring 15 in year 1, Deluxe at Pierre's from year 2, and Deluxe at the Oasis on Thursdays. Otherwise the button says "Not sold". The player can still pick it, and then its cost is not counted.
- A seed that is too late by itself stays in the list, when a Speed-Gro from a shop still makes it pay.

The app takes off the days in the same way as the game, also its rounding. For example, a Yam with 10% needs 8 days and not 9. The growth calendars of the wiki agree, but for four numbers of Yam and Taro Root. `DATA_GAPS.md` lists them.

## The page of an animal

Each of the 11 farm animals has a page. It shows the price at Marnie's or the egg that it hatches from, the building, when it is grown up and how often it gives something. Then it lists each thing that the animal gives, with its price, the best thing to make from it and who loves it. Some things only come from an animal that likes the player, and the page says so.

## The other goods

Animal products, ore, bars, gems, fish, mushrooms and wild food have the same links as a crop. Each page lists the ways to sell the good, the most gold first.

| Good | What its page adds |
| ---- | ------------------ |
| Animal product | It starts with the animal, and a tap opens it. Wool shows both the Rabbit and the Sheep |
| Good from one thing | The way to make it. For example: 5 Copper Ore and 1 Coal, then 30 minutes in the Furnace, then a Copper Bar |
| Ore | What one is worth as a bar. Copper Ore is worth 12g each, because five make a bar of 60g |
| Fish | Smoked Fish in the list. Under it, the Roe from a Fish Pond and the Aged Roe or Caviar from that |
| Geode | What can be inside, the most gold first. There are no chances |

The gold counts what the machine really gives. Large Milk makes Cheese of gold quality, so it shows 345g and not 230g. A Golden Egg makes 3 jars of Mayonnaise, which sell for 855g together. A line that needs Coal says so, but the price of the Coal is not taken off.

In "Where to get it", a name is a link when the app has a page for it. So a mineral leads to its geode.

## The skills

The player sets the skills for each farm. A page shows only the skills that change a number on it.

| Skill | What it raises | How much | In the game |
| ----- | -------------- | -------- | ----------- |
| Tiller | Crops | 10% | Not with Rancher |
| Rancher | Animal products | 20% | Not with Tiller or Artisan |
| Artisan | Artisan goods | 40% | Needs Tiller. Not with Agriculturist |
| Agriculturist | The growing speed of crops, and no price | 10% | Needs Tiller. Not with Artisan |
| Blacksmith | Metal bars | 50% | Not with Gemologist |
| Gemologist | Gems and minerals | 30% | Not with Blacksmith |
| Fisher | Fish | 25% | |
| Angler | Fish | 50%, in place of the 25% | Needs Fisher |
| Tapper | Syrup | 25% | |

A skill turns on the one that it needs, and turns off the one that the game does not allow next to it. With Tiller and Artisan, Pickles from a potato sell for 294g. Some things get no bonus, as in the game: Coffee, Oil, Sweet Gem Berry, wild fruit and Truffles.

The app cuts off a part of 1g, as the game does. All prices are for normal quality, unless the line names another one.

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

The plan counts Tiller, Agriculturist and [Speed-Gro](#speed-gro). It does not count crop quality, fertilizer for better quality, other skills, rice next to water, or new seeds that you buy with the harvest gold. Seeds that grow in all seasons, the greenhouse and Ginger Island are not in it.

The rules are in `src/core/crops.ts` and `src/core/plan.ts`. The gold per day agrees with the wiki page "Crops". The wiki leaves out small chances of an extra crop, and the app counts them.

## What the app keeps

The farms, with their skills and planting plans, and the settings are on the device only. There is no account. The player can export a file and import it again: "Add" keeps the farms that are here, and "Replace" removes them first.

When the app cannot read a save, it changes nothing. The player can download the damaged save, start again or import a backup.

## Where the data comes from

A script reads the [Stardew Valley Wiki](https://stardewvalleywiki.com) and writes the data files of the app. The app works offline after the first visit.

The data has the growing time of each crop and of each of its stages, the days until it grows again, how many items one harvest gives and the shop, the price and the year of its seed. The page of a crop shows these numbers. It also has the farm animals, what is in each geode, the group of each plant and fish, what each machine takes, and how to work out the price.

The [README of the app](../../../games/stardew-companion/README.md) tells how the code is organized and how to update the data.
