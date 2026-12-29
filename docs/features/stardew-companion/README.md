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
| Item | See where to get it, its seasons, who loves it, which bundles need it and what it makes |
| Calendar | Pick a season, then see its fish, birthdays, festivals, plants and open bundles |
| Villagers | See the birthday, the home and the gifts of each villager |
| Bundles | Check off items, and filter by season or by what is still needed |
| Farms | Keep more than one farm. Each has standard bundles, remixed bundles or Joja projects |
| Settings | Pick the look and the sound, save a backup, and turn on Battery saver |

A remixed farm first asks which bundles and items it has. Only the items that the farm shows count as done. For example, a player checks Red Mushroom and later picks Beet in its place. Then the check of Red Mushroom does not count.

## What the app keeps

The farms and the settings are on the device only. There is no account. The player can export a file and import it again: "Add" keeps the farms that are here, and "Replace" removes them first.

When the app cannot read a save, it changes nothing. The player can download the damaged save, start again or import a backup.

## Where the data comes from

A script reads the [Stardew Valley Wiki](https://stardewvalleywiki.com) and writes the data files of the app. The app works offline after the first visit.

The data has the growing time of each crop, the days until it grows again, how many items one harvest gives and the shop price of its seed. The screens do not show the harvest numbers yet. They are for the crop calculator.

Two numbers need care. A Tea Bush gives leaves each day, but only in the last week of a season. Unmilled Rice gives more at farming level 10, and the data has the number for level 0.

The [README of the app](../../../games/stardew-companion/README.md) tells how the code is organized and how to update the data.
