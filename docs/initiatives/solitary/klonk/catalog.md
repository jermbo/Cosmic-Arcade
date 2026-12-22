---
name: Klonk catalog
description: "Every Charm, Trick, card upgrade and boss twist in Klonk: what it does, its id, and the play it is there to push. The yardstick for new content."
altitude: initiative
tags:
  - solitary
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Klonk](README.md) / Catalog

# Klonk catalog

This page lists all the content of Klonk, and why each piece is there. Use it to check that new content serves the game, and to see where the set has gaps. The [spec](spec.md) holds the rules and the numbers. The [decision log](decision-log.md) holds the choices.

The data files are the source of truth: `games/solitary/src/klonk/data/`. When a data file changes, change this page in the same change. The **id** is the key in the data file, and the name the [play-test commands](play-test-commands.md) use (`klonk.charm("pennyJar")`).

## The vision in one line

Klonk is the Klondike you know, with one new question on every move: **send this card home now, or save it for a bigger pass?** Content is good when it makes that question more interesting. Content is bad when it makes the player stop playing Klondike.

### Tests for new content

1. **It changes a choice, not only a number.** "+3 points" is fine as a common. A rare must change how you play a table.
2. **You can see it work.** The player can point at the moment it paid: a pop, a sound, a flag on the streak.
3. **It reads in one line.** If the effect needs two sentences, it is two effects.
4. **It plays well with Klondike.** It does not undo the rules of the table. Kingmaker bends one rule, and that is the limit.
5. **It feeds a build.** Each piece belongs to at least one build below, so a run can grow toward something.

## Builds

A build is a plan a run can grow into. Each Charm, Trick and upgrade feeds one or more builds. Each boss pushes against one.

| Build | The plan | Feeds it | Pushes against it |
| --- | --- | --- | --- |
| **Long streak** | Save cards for one huge pass | Long Haul, Second Wind, Hold, Penny Jar, Spare Pocket, Extra Pass | Tight Fist, Threes |
| **Suits** | Send one suit or color home in a row | Red Letter, Black Book, Suit Run | Cold Hearts |
| **Digger** | Turn up cards and empty columns | Deep Dig, Clean Sweep, Kingmaker, Lift | Buried, Locked Doors, Dull Clears |
| **Ranks** | Score big on low cards or face cards | Low Road, Court Favor | None yet |
| **Coins** | Cash out early and buy more | Gold, Penny Jar, Spare Pocket | Taxman |
| **Upgrades** | Stack upgrades on the deck | Glass, Lucky, Stone, Wild | Blindfold |

Muzzle pushes against any build that leans on one Charm.

## Charms

A Charm stays for the whole run. You can have 5. You can sell one for half its price.

| Charm | Id | Rarity | Effect | Build | Why it is here |
| --- | --- | --- | --- | --- | --- |
| Red Letter | `redLetter` | Common | Hearts and Diamonds add +3 points each | Suits | A first step to a color build. It makes you watch which color to save |
| Black Book | `blackBook` | Common | Spades and Clubs add +3 points each | Suits | The twin of Red Letter |
| Low Road | `lowRoad` | Common | Cards 2 to 5 add double points | Ranks | Low cards go home early and score little. This makes the early cards worth saving |
| Court Favor | `courtFavor` | Common | Jacks, Queens and Kings add +2 mult each | Ranks | Face cards go home late. It pays you to keep a long streak alive until the end |
| Deep Dig | `deepDig` | Common | Each face-down card turned up adds +1 mult | Digger | It pays for the work Klondike already asks of you |
| Spare Pocket | `sparePocket` | Uncommon | +1 pass each table | Long streak, Coins | More room to set up a big pass, or one more unused pass to sell at cash out |
| Penny Jar | `pennyJar` | Uncommon | +1 Coin each time a streak of 4 or more cashes in | Coins, Long streak | It turns good streaks into a stronger shop |
| Clean Sweep | `cleanSweep` | Uncommon | A column clear adds +10 mult, not +5 | Digger | It makes a column clear the high point of a pass |
| Suit Run | `suitRun` | Uncommon | 3 cards of one suit in a row in a streak: +4 mult | Suits | It asks for order inside a streak, not only length |
| Second Wind | `secondWind` | Uncommon | Your first turnover each table keeps the streak going | Long streak | One streak can run across two passes |
| Kingmaker | `kingmaker` | Rare | Any card can go in an empty column | Digger | It bends one Klondike rule, and opens tables that were stuck |
| Long Haul | `longHaul` | Rare | A streak of 6 or more cards scores ×1.5 | Long streak | The payoff for a patient player |

## Tricks

A Trick is used once, at any time on a table. You can have 2.

| Trick | Id | Rarity | Effect | Build | Why it is here |
| --- | --- | --- | --- | --- | --- |
| Peek | `peek` | Common | See the next 3 stock cards | Any | It helps you choose whether to save a card |
| Extra Pass | `extraPass` | Common | +1 pass this table | Long streak | A way out of a bad table |
| Lift | `lift` | Common | Turn up a face-down card in the column that hides the most | Digger | It gets a stuck table moving |
| Any Color | `anyColor` | Uncommon | The next card you place on a column ignores color | Any | One rule bent, one time |
| Hold | `hold` | Uncommon | Your next turnover keeps the streak going | Long streak | Second Wind for one table |
| Rewind | `rewind` | Rare | Undo your last 3 moves. It stops at a turnover | Any | The only undo in Klonk. It is rare on purpose |

## Card upgrades

An upgrade goes on one of the 52 cards and stays for the run. A card has one upgrade at a time. A new one replaces the old one. The Deck button shows all of them.

| Upgrade | Id | Rarity | Effect | Why it is here |
| --- | --- | --- | --- | --- |
| Gold | `gold` | Common | +3 Coins when the card goes home | Money you can see on the table |
| Stone | `stone` | Common | +20 points when the card goes home, but it never goes on a column | Big points, with a cost you must plan around |
| Wild | `wild` | Uncommon | It goes on either color, and either color goes on it | It makes that card easy to play |
| Lucky | `lucky` | Uncommon | 1 in 5 times it adds +10 mult when it goes home | A small gamble on every pass |
| Glass | `glass` | Rare | ×2 mult when the card goes home. 1 in 4 times it breaks and becomes a plain card | The biggest hit, and it can go away |

## Boss twists

Every 3rd table is a boss. The twist is shown before the deal and in the shop the table before. Twists that hit your build start in set 2.

| Twist | Id | From | Effect | What it tests |
| --- | --- | --- | --- | --- |
| Threes | `threes` | Set 1 | The stock deals 3 cards at a time. Only the top one plays | Can you plan with less control over the stock? |
| Buried | `buried` | Set 1 | Each column starts with one more face-down card | Can you dig? |
| Cold Hearts | `coldHearts` | Set 1 | Hearts add no points | Can you score without a quarter of the deck? |
| Locked Doors | `lockedDoors` | Set 1 | Empty columns stay empty | Can you play with no free spaces? |
| Tight Fist | `tightFist` | Set 1 | One pass fewer | Can you score with less room? |
| Dull Clears | `dullClears` | Set 1 | A column clear adds no mult | Can you score without clears? |
| Muzzle | `muzzle` | Set 2 | One random Charm is turned off for this table | Does your run lean on one Charm? |
| Blindfold | `blindfold` | Set 2 | Upgraded cards show no mark on the table | Do you know your deck? |
| Taxman | `taxman` | Set 2 | The pot pays nothing this table | Can you cash out on time? |

## Gaps and open questions

These are notes for later play-tests. None of them is built.

- The Ranks build has no boss against it.
- The Upgrades build has few ways to grow: no Charm pays more for upgraded cards.
- The Long streak build may be the strongest, because passes give it room. Watch it in play-tests.
- The Deck sheet shows upgrades during Blindfold. Is that fair, or should Blindfold hide the sheet too?
- No content uses the waste or the foundations in a new way yet.
