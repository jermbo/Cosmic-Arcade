---
name: Connected crops decisions
description: "The decision log of the connected crop pages: one page for each crop, what it is worth, the skills of the player and the gifts one step further."
altitude: initiative
tags:
  - stardew-companion
parent: README.md
---

[Wiki](../../../README.md) / [Connected crops](README.md) / Decisions

# Decision log: connected crops

A player who opens Potato Seeds sees a price and a growing time, and nothing about the potato. This page records each decision about how the app joins these facts, and the reason for it.

## The state of today

| Fact | Value |
| --- | --- |
| Seeds in the data | 69. Of these, 59 have no link to a gift, a recipe or a bundle |
| Crops in the data | 47. Each one names its seed, but the page of the crop does not link to it |
| Crops with a link to a machine | 7 of 47. The recipe of Pickles is the text "Any vegetable or foraged item", so no crop is linked to it |
| Fish with a link to a machine | 0 of 77. The page of Milk does not link to Cheese |
| Price of an artisan good | Text, such as "2 × base price + 50" |
| Skills of the player | None. Each price is the base price |

## Decisions

### The page

1. **A seed and its crop open the same page.** The player thinks of one plant, not of two items. It does not matter if the player comes from the seed or from the crop. An option that was rejected: two pages with a link between them. It keeps the dead end and adds a tap.
2. **The work starts with the 47 crops.** The owner can try the idea on a real page before the same links go to animals, fish and mining. An option that was rejected: animals and fish in the same work. It is more to build before anybody knows if the page helps.

### What a crop is worth

3. **The page lists each way to sell the crop, the most gold first.** The question of the player is "what do I do with this potato?". For example: 80g as it is, 180g as Juice and 210g as Pickles.
   - a. The time in the machine is next to the price. More gold is not always better, because Wine keeps a Keg busy for about 7 days.
4. **The player sets the skills one time for each farm, and each price uses them.** Tiller raises a crop by 10%, and Artisan raises an artisan good by 40%. Without them, the prices in the app are not the prices in the game. An option that was rejected: a page with no skills in the first version. The owner named the effect of Tiller and Artisan as a part of the idea.
   - a. The planting plan uses them too. This changes the planting plan, which counted no professions.

### Gifts, bundles and the plan

5. **The page shows who loves the crop, and who loves a thing that you make from it.** The gift is often one step further: nobody has Potato as a favorite, but Harvey loves Pickles.
6. **The page shows the bundles that need the crop, and has a button to the planting plan.** The player can act on the page and does not only read it.

## Choices that are not confirmed

7. **A dish is not in the list of prices.** Hashbrowns sell for 120g, but they need oil too. A price that hides the other ingredients is not a fair answer. The dishes are in their own list, with their price. The sketch had Hashbrowns in the list of prices.
8. **A good that needs 5 fruits shows the gold for one fruit.** Dried Fruit from 5 blueberries sells for 400g, so it counts as 80g for each blueberry. Then the order of the list is fair.
9. **Honey is a line of its own, under the list.** A flower changes the honey of a Bee House near it, and the player keeps the flower. So the player does not choose between the two.
10. **Artisan turns Tiller on, and Tiller off turns Artisan off.** The game gives Artisan only to a player who has Tiller.
11. **Prices are for normal quality.** The app does not know the star of a crop, and a machine ignores it.
12. **The search shows one result for a seed and its crop.** The names of both find it. An address that leads to a seed still works.
13. **The page of an artisan good lists what you can make it from, the most gold first.** It is the same link, seen from the other side.
14. **Fruit from a tree gets the list of prices too.** The same rule makes Wine from an apple and from a blueberry.
15. **Milk and eggs link to Cheese and Mayonnaise already.** The wiki names them in a list of choices, and the reader for Oil from corn or sunflowers reads that list too. They have no list of prices yet.
16. **A crop shows its group in place of the word "Crop".** Blueberry is a fruit and Poppy is a flower, as in the game.
17. **The version is 0.5.0, together with the planting plan.** The plan is not released yet, and the page has a button to it.
