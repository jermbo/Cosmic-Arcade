---
name: Klonk play-test commands
description: "The console commands for Klonk play-tests: add Coins, Charms, Tricks and upgrades, jump to a table or a boss, and open the shop."
altitude: initiative
tags:
  - solitary
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Klonk](README.md) / Play-test commands

# Klonk play-test commands

These commands help you test a build without playing a whole run to get it. They are for play-tests only. They are not part of the game, and players do not see them. The hidden cheats of the classic games are a different thing (see the [cheats initiative](../cheats/README.md)).

The code is `games/solitary/src/klonk/dev.ts`. When a command changes, change this page in the same change.

## Turn them on

- **Dev server:** they are on.
- **A deployed build:** add `?dev` to the end of the game's address.

Open the browser console. A line says the commands are on. Type `klonk.help()` for the list.

Start or continue a Klonk run first. Most commands need a run.

## Commands

The ids are the keys in the data files. The [catalog](catalog.md) lists them all, and `klonk.list()` prints them.

| Command | What it does |
| --- | --- |
| `klonk.help()` | Shows the list of commands |
| `klonk.list()` | Prints every id: Charms, Tricks, upgrades, bosses and packs |
| `klonk.coins(50)` | Adds Coins. A negative number takes them away |
| `klonk.charm("pennyJar")` | Adds a Charm. With no id, it lists them |
| `klonk.trick("hold")` | Adds a Trick. With no id, it lists them |
| `klonk.drop("pennyJar")` | Removes a Charm or a Trick |
| `klonk.upgrade("AH", "gold")` | Puts an upgrade on a card. A card is `"AH"`, `"10S"`, `"qd"` or a number from 0 to 51 |
| `klonk.upgrade("random", "glass", 5)` | Puts an upgrade on 5 random plain cards |
| `klonk.passes(1)` | Adds passes to this table |
| `klonk.score()` | Sets the score to the target, so Cash out shows |
| `klonk.score(200)` | Adds 200 points to the score |
| `klonk.table(7)` | Deals table 7 now. Past 9 is endless |
| `klonk.boss("muzzle")` | Deals the next boss table with this twist. With no id, it lists them |
| `klonk.shop()` | Goes to the shop with fresh packs |
| `klonk.pack("foilCharm")` | Puts this pack first in the shop. It opens the shop first if you are on a table |
| `klonk.run()` | Returns the run state, to look at |

## Things to know

- A change shows at once, and the run saves.
- Charm slots (5) and Trick slots (2) still apply. Drop one to make room.
- Spare Pocket and Second Wind start on the next table, because a table sets its passes when it is dealt.
- A run changed with commands still counts for the bests on the title screen.
- The commands work in the tutorial too, but the tutorial never saves.

## Recipes

| To test | Type |
| --- | --- |
| A Long streak build | `klonk.charm("longHaul")`, `klonk.charm("secondWind")`, `klonk.trick("hold")` |
| Glass breaking | `klonk.upgrade("random", "glass", 10)` |
| A boss with your build | `klonk.charm("courtFavor")`, then `klonk.boss("muzzle")` |
| The shop and packs | `klonk.coins(100)`, `klonk.shop()` |
| The cash out and the pot | `klonk.score()`, then play on a little, then Cash out |
| The end of a run | `klonk.table(9)`, then `klonk.score()` and Cash out |
