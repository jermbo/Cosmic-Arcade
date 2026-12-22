---
name: Solitary hidden cheats spec
description: "The agreed scope of the hidden cheats in Klondike: Tuck, Wild and Reshuffle, their gestures, limits, nudge and effect on bests."
altitude: initiative
tags:
  - solitary
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Solitary hidden cheats](README.md) / Spec

# Solitary hidden cheats spec

Version: Solitary 1.1.0. Stories go in `docs/features/solitary/v1.1.0/`.

## The problem

Klondike often deals a game that cannot be won. Many deals in a row end with the player stuck and the only choice a new deal. The owner hit this many times: often the next stock card was the one they needed, but they could not reach it.

## The solution

Three hidden cheats in Klondike. Each one is found by a gesture a player may try on their own. When the player is stuck, the game gives a quiet nudge toward a cheat they have not found.

Example: in Draw 3, the player is stuck. The stock gives a small wiggle. They long-press it, and a toast says "You found Reshuffle". The stock and waste get a new order, and a 7 they needed comes up. They win. The win counts, but the win sheet says it sets no best.

## In scope

1. Tuck (D3, D4)
   - a. The gesture: drag a lone card onto the stock. A tap on the stock while a lone card is held does the same
   - b. A lone card is the only card in a tableau column, or the top card of the waste
   - c. The card goes face down under the stock. Then one card is dealt from the top of the stock to the waste
   - d. In Draw 3 the fan moves one card, so the next buried card shows
   - e. The stock does not show the stock as a drop target. The drop works, but nothing gives it away
2. Wild (D5)
   - a. The gesture: long-press a face-up card that is not on a foundation
   - b. The wild card keeps its rank and suit. It goes on a card one rank higher of either color
   - c. A card one rank lower of either color goes on it
   - d. It stays wild until it reaches a foundation. Then it is a plain card again
   - e. One wild card a game at most
3. Reshuffle (D6)
   - a. The gesture: long-press the stock
   - b. The stock and waste are shuffled together and go face down to the stock. The tableau does not change
4. Limits (D7)
   - a. The uses of each cheat live in `CHEATS` in `src/rules/cheats.ts`
   - b. Each starts at 1 use a game (not confirmed: tune after play-tests)
   - c. Undo takes back a cheat and gives back its use
5. Finding a cheat (D2)
   - a. The game never lists the cheats
   - b. The first time a player uses a cheat, a toast names it. The game remembers which cheats the player has found
6. The nudge (D8)
   - a. The player is stuck when no useful move is on the table and no card in a full turn of the stock can be played
   - b. When the player is stuck, one cheat they have not found, with a use left, gives a small wiggle. No text
   - c. Tuck wiggles a lone card. Wild wiggles a card that would have a move if it were wild. Reshuffle wiggles the stock
   - d. Once a player has found all three, there is no nudge
7. Bests (D9)
   - a. A win with a cheat counts as a win
   - b. Only a win with no hints and no cheats sets a best
   - c. The win sheet and the pause sheet say when cheats were used
8. Undo and save
   - a. Each cheat is one step of undo
   - b. A saved game keeps the wild card and the uses

## Out of scope

- Cheats in Spider and FreeCell.
- Keyboard gestures for Wild and Reshuffle.
- The Balatro-style run mode (a later initiative).

## Done when

- [ ] Each cheat works by its gesture on a phone and with a mouse, in Draw 1 and Draw 3
- [ ] Each cheat can be used only as many times as `CHEATS` says
- [ ] A cheated win counts, but sets no best
- [ ] A stuck player sees a wiggle for a cheat they have not found
- [ ] `npm test` passes, and checks that each cheat loses no card
