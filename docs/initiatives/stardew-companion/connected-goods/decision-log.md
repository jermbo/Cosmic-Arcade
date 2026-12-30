---
name: Connected goods decisions
description: "The decision log of the connected goods: pages for animals, ore and bars, geodes, fish and wild food, and the eight skills that raise a price."
altitude: initiative
tags:
  - stardew-companion
parent: README.md
---

[Wiki](../../../README.md) / [Connected goods](README.md) / Decisions

# Decision log: connected goods

The owner tried the crop pages and said: "Do that for all the goods. Animals and ores now." This page records each decision about how the app does that, and the reason for it.

## The state before this work

| Fact | Value |
| --- | --- |
| Animals in the data | 0. Milk names "Cow" as its source, and that is only text |
| Fish with a link to a machine | 0 of 77 |
| Ore | The page of a bar names its ore. The page of the ore shows no price for the bar |
| Skills | 2: Tiller and Artisan. The game has 8 that raise a price |

## Decisions

1. **Every good gets the links of a crop.** The owner asked for all the goods, with animals and ores named first. Fish, mushrooms and wild food are in the same work, because the same machines take them.

## Choices that are not confirmed

### Animals

2. **An animal has a page of its own.** An animal gives more than one thing, such as an egg and a feather. So it cannot share a page with its product, as a seed does. An option that was rejected: only a line of text on the page of Milk. Then the search for "cow" finds nothing.
3. **A better egg or milk shows what it really makes.** Large Milk gives Cheese of gold quality, which sells for 345g and not for 230g. A Golden Egg makes 3 jars, and an Ostrich Egg makes 10. The price is for all of them together.

### Ore and geodes

4. **Coal does not count as a cost.** Five Copper Ore and one Coal make a bar of 60g, so one ore counts as 12g. The line names the Coal. It is fuel, and most players have a lot of it.
5. **A geode lists what can be inside, the most gold first.** The app shows no chances, because each mineral of a geode has about the same one.

### Fish and wild food

6. **Roe is a line of its own, under the list.** The fish stays in the Fish Pond, as the flower stays next to the Bee House.
7. **Targeted Bait is not a way to sell a fish.** It sells for a tenth of the fish. Nobody makes it for gold.
8. **Wild food makes Juice, as the page of Juice says.** The Keg table of the wiki does not list wild food.

### Skills

9. **A page shows only the skills that change its prices.** All eight on each page is noise. Milk shows Rancher and Artisan, and Copper Ore shows Blacksmith.
10. **The app keeps the rules of the game.** Rancher turns off Tiller and Artisan, and Blacksmith turns off Gemologist, because the game makes you choose. Artisan turns on Tiller, and Angler turns on Fisher.
11. **A bonus follows the prices in the wiki, not the name of the group.** Rancher raises Mayonnaise, Cheese and Cloth too, but not Truffles or Dinosaur Eggs.
12. **The plan of a farm keeps a list of skills.** A plan from 0.5.0 loses its two switches and nothing else. The app is not released, and it is two taps to set them again.

### The web

13. **The names in "Where to get it" are links when the app has a page for them.** So a mineral leads to its geode.
14. **The version is 0.6.0.** Version 0.5.0 is committed.
