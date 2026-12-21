---
name: Klonk spec
description: "The agreed scope of Klonk: streak scoring, passes through the stock, the cash out, the run, the shop of packs, bosses, saves, and the starter numbers. The content is in the catalog."
altitude: initiative
tags:
  - solitary
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Klonk](README.md) / Spec

# Klonk spec

Version: Solitary 1.2.0. Stories go in `docs/features/solitary/v1.2.0/`.

## The problem

Classic Klondike is long, and it has no stakes. A deal takes many minutes, and a deal that cannot be won is a lost deal with nothing to show. There is no build, no risk, and no reason for one more game.

## The solution

Klonk: a short run of Klondike tables. Each table has a score target and 3 passes through the stock. Drawing is free. Cards sent home in one pass make a streak, and turning the stock over cashes it in. The player only needs to reach the target, not finish the deal. Between tables, a shop sells packs of Charms, Tricks and card upgrades. Every 3rd table is a boss with a twist.

Example: table 3 is a boss with a target of 700. In pass 1 the player sends 9 cards home and clears a column: 45 points × mult 14 = 630. They turn the stock over, and the *klonk* sounds. Pass 2 takes them past the target. They cash out with 1 pass unused: base pay, 2 Coins for the pass, and the pot. In the shop they buy a Small Charm pack and take Red Letter.

## In scope

1. The mode (D1, D2)
   - a. A Klonk entry on the title screen
   - b. Each table is a Klondike deal with the classic table rules, Draw 1
   - c. No hidden cheats, no hints, no undo (D12)
2. Scoring (D3, D21)
   - a. A streak is the cards sent home in one pass through the stock
   - b. Each card home adds its rank as points (Ace 1 to King 13) and +1 mult
   - c. A face-down card turned face up adds +2 points to the streak
   - d. A column cleared in a streak adds +5 mult (D26)
   - e. Turning the stock over cashes in the streak: points × mult goes to the score. Cash out and the end of a table also cash in the streak
   - f. Moves between columns do not end a streak
   - g. A card scores once a table, even if it comes back down from a foundation
   - h. Each column counts a clear once a table: the first time it is empty
   - i. The HUD shows the live streak: points × mult
3. Passes (D25)
   - a. Drawing is free. Each table gives 3 passes through the stock
   - b. Tapping the empty stock turns the waste over. That ends the pass and cashes in the streak
   - c. After the last pass, the empty stock shows "Last pass" and does not turn over
   - d. The HUD shows the pass: "Pass 2/3". The empty stock shows "Turn over", the pass it ends, and what the streak will cash in for
   - e. Each card home shows its points and the mult over the foundation
   - f. A new table says once: reach the target, you do not need to finish the deal
4. The end of a table (D6, D7)
   - a. When the score reaches the target, a Cash out button shows
   - b. Cash out pays: base pay + 2 Coins for each unused pass + the pot
   - c. The pot is 1 Coin for each 10% of the target that the score is past it
   - d. No move, no card to draw and no turnover left ends the table. The player sees a "No moves left" sheet first, and can use a Trick
   - e. If the table ends this way after the target, the pay is the base pay only
   - f. If the table ends this way before the target, the run is over
   - g. All 52 cards home ends the table with a cash out and a bonus
   - h. When a table ends in any way, each card that can go straight home goes home first, one at a time, and scores. That is a column top or the waste top. It does not draw or move cards between columns (D27)
5. The run (D8)
   - a. 3 sets. Each set is 2 tables and a boss table
   - b. Win the 9th table to win the run. Then the player can go on in endless mode
   - c. In endless, the target grows each table and every 3rd table is a boss
   - d. A run-over sheet shows the tables cleared, the best streak and the Coins earned
6. Charms (D9, D13)
   - a. Passive effects that change scores or rules
   - b. 5 slots. A Charm sells for half its price, rounded down
   - c. With 5 slots full, the player must sell a Charm to take a new one, or skip it
   - d. Each Charm has a rarity: common, uncommon or rare
7. Tricks (D14)
   - a. One-use effects
   - b. 2 slots. Use one at any time in a table. Tricks keep across tables
   - c. With 2 slots full, the player must use or drop a Trick to take a new one, or skip it
8. Card upgrades (D10)
   - a. An upgrade goes on one of the 52 cards and stays for the run
   - b. A card has one upgrade at most. A new upgrade replaces the old one
   - c. An Upgrade pack shows upgraded cards, for example "Glass Q♠". The player picks one
   - d. Upgraded cards land in random places each deal
9. The shop (D15, D16, D17)
   - a. A screen after each table, before the next
   - b. It offers 3 packs from the pack list. No rerolls
   - c. A pack has one kind (Charm, Trick or Upgrade) and one size (Small, Big or Foil)
   - d. Small: see 3, keep 1. Big: see 5, keep 1. Foil: see 3 from the uncommon and rare tiers, keep 1
   - e. The player can buy as many of the 3 as they can afford
   - f. The shop shows the next target, and the boss twist when the next table is a boss
   - g. Charms can be sold in the shop
10. Bosses (D11)
    - a. Every 3rd table is a boss with one twist from the boss list
    - b. The twist shows before the table starts
    - c. Twists that hit your build come only from set 2
    - d. The shop shows the next boss twist, so the player can plan for it
11. Save (D18)
    - a. The run saves after every move
    - b. One run at a time. A new run asks to end the old one
    - c. The back button opens the pause sheet and stays in the game
12. Look (D20)
    - a. Solitary's deck and themes, with a plain HUD: score, target, pass, streak, Coins, Charm and Trick slots
    - b. Upgraded cards show a simple mark on the card
    - c. The cash-in plays a *klonk* sound
13. Tutorial (D24)
    - a. A rigged practice table: A♥ over 2♥, 4♥ over 5♥, a stock of 4 cards with 3♥ second, 2 passes, target 100. Every other column shows a black card
    - b. A coach bubble gives one step at a time and waits until the player does it. It lights up the card to move, the stock, or the part of the HUD it talks about
    - c. The steps: the target, a card home, the streak, a column clear, drawing is free, a longer streak, turning the stock over to cash in, and the cash out
    - d. After the cash out, the shop shows a short note on packs. "Next table" ends the tutorial
    - e. A new player's first run offers the tutorial. The Klonk card and the How to play sheet have it too
    - f. The tutorial is never saved and sets no best. A real run in progress stays saved
14. Data (D22)
    - a. Charms, Tricks, upgrades, boss twists, packs and numbers are data files
    - b. The numbers below and the content in the [catalog](catalog.md) are a draft (not confirmed: tune after play-tests)

## Starter set

All of it is a draft for the owner to mark up.

### Numbers

| Number | Value |
| --- | --- |
| Passes a table | 3 (drawing is free) |
| Targets, set 1 | 300, 450, boss 700 |
| Targets, set 2 | 1000, 1500, boss 2200 |
| Targets, set 3 | 3000, 4500, boss 6500 |
| Column clear | +5 mult |
| Endless target | ×1.4 each table |
| Base pay | 4 Coins, boss 6 Coins |
| Unused pass | 2 Coins each |
| Pot | 1 Coin for each 10% past the target |
| All 52 home | +5 Coins |
| Coins at the start | 0 |
| Pack prices | Small 4, Big 6, Foil 8 |
| Charm slots | 5 |
| Trick slots | 2 |

### Charms, Tricks, upgrades and boss twists

The [catalog](catalog.md) lists each one, with its effect, its id, its build and why it is there.

## Out of scope

- Spider and FreeCell tables.
- New art for Klonk.
- Cards beyond the 52.
- The hidden cheats.
- Rerolls in the shop.
- Undo, other than the Rewind Trick.

## Done when

- [ ] A full run of 9 tables plays on a phone and with a mouse
- [ ] A streak scores points × mult, and turning the stock over cashes it in
- [ ] Cash out pays the base pay, the unused passes and the pot. Running out after the target pays the base pay only
- [ ] The shop sells 3 packs, and the player can buy as many as they can afford
- [ ] Each Charm, Trick, upgrade and boss twist in the [catalog](catalog.md) works
- [ ] Changing a number in the data files changes the game, with no other code change
- [ ] A run picks up after the app closes, at the same move
- [ ] The tutorial plays through on a phone, and a new player can explain a streak after it
- [ ] `npm test` passes, and checks that a run loses no card
