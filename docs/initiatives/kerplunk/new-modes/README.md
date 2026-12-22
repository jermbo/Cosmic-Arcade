---
name: Kerplunk new modes
description: "The plan for two new Kerplunk modes, Lines and Rise: how Lines plays, its power-ups and how often they come, and the open questions."
altitude: initiative
tags:
  - kerplunk
---

[Wiki](../../../README.md) / Kerplunk new modes

# Kerplunk new modes

Players asked for two more ways to play Kerplunk. This initiative adds them as modes, built together and tuned by play-tests. The [decision log](decision-log.md) records each choice and the reason for it.

| Mode | Like | How you play | Turning a piece | State |
| --- | --- | --- | --- | --- |
| **Lines** | Block Blast | Drag a piece to any open spot. Fill a row or a column to clear it. | Not allowed | In play-test |
| **Rise** | Tetris | Steer a piece as it floats up to the ceiling. Fill a row to clear it. | Free, at any time | In play-test |

"Lines" and "Rise" are working names. We never use the names, the exact look or the piece colors of the games that inspired them.

## What the modes share

- Shared with Endless and Timed: Plunks, themes, block styles, sounds and animation styles.
- Own to each mode: the rules, the shapes, the power-ups, the best score and a short how-to at the first play.
- Each mode gets a color bar on the title screen when it can be played ([v2 decision D13](../v2/decision-log.md)).

## Lines: the rules

1. The player drags a piece from the tray to any open spot. The piece stays where it lands: it does not rise.
2. A full row or a full column clears. One piece can clear many lines at once.
3. Color does not matter for a clear. The blocks keep their colors for the look.
4. Blocks do not move after a clear.
5. Pieces never turn. The fit is the puzzle.
6. The tray refills only when every piece in it is used.

Starting values, to tune in play-tests: a board of 8 by 8, and 3 pieces in the tray.

## Lines: the shapes

Lines has its own shapes, picked for filling rows and columns. Pieces never turn, so each direction is its own shape. This is a first list, to tune in play-tests. A higher weight comes more often.

| Group | Shapes | Weight of each |
| --- | --- | --- |
| Short lines | 2 or 3 blocks, flat and tall | 2 for the twos, 3 for the threes |
| Small corners | 3 blocks, 4 directions | 2 |
| Square | 2 by 2 | 4 |
| Long lines | 4 or 5 blocks, flat and tall | 3 for the fours, 2 for the fives |
| Bent fours | T, S, Z, L and J, in every direction | 1 |
| Big corners | 5 blocks (3 by 3 with one corner), 4 directions | 1 |
| Big blocks | 2 by 3, 3 by 2, and 3 by 3 | 2 |

- The big pieces are the challenge: the player must keep space open for them.
- No piece has only 1 block. That is what the Single power-up gives, so it stays special.

## Lines: the score

Big clears pay the most. Each extra line that one piece clears is worth more than the line before it.

| Lines cleared with one piece | Points |
| --- | --- |
| 1 | 100 |
| 2 | 300 |
| 3 | 600 |
| 4 | 1,000 |
| 5 | 1,500 |
| 6 (the most possible) | 2,100 |

- Each block of a placed piece gives 10 points, so every turn moves the score a little.
- A streak gives no extra points. It only helps to earn a power-up.

The points are starting values, to tune in play-tests.

## Lines: the Plunks

Big clears pay Plunks at once, during the game.

| What the player does | Plunks |
| --- | --- |
| Clears 1 line | 0 |
| Clears 2 or more lines with one piece | The number of lines − 1 (so 2 lines pay 1, and 3 lines pay 2) |
| Empties the whole board | 10 more |

The amounts are starting values. After a play-test, compare the Plunks of a game of Lines with a game of Endless of the same length. The two must be close, so that no mode is the fast way to collect Plunks.

## Lines: the power-ups

Each power-up fixes a different way to get stuck.

| Power-up | What it does | When the player wants it | Strength |
| --- | --- | --- | --- |
| **Turn** | Turns one piece in the tray. Each tap turns it once more, until the player places it. | The piece would fit if it faced another way | Low |
| **Blast** | Clears an area of 3 by 3 | The board is messy | Medium |
| **Single** | Swaps one piece in the tray for one block | One hole stops a line | High |

### How often each one comes

**The stronger a power-up is, the less often it comes.** To balance the mode, change how often a power-up comes before you change what it does.

Each power-up has a weight. A higher weight comes more often. The weights are data in one place, so a change needs no new code. The same power-up never comes twice in a row, and that rule makes a rare one come a little more often than its weight says.

| Power-up | Starting weight | Share of the power-ups earned |
| --- | --- | --- |
| Turn | 5 | About 44% |
| Blast | 3 | About 39% |
| Single | 1 | About 17% |

The weights are a first guess. What to change after a play-test:

- Too easy, games never end: lower the weight of Single first, then Blast.
- Too hard, games end before a power-up helps: raise the weight of Blast.
- Turn feels like a wasted reward: lower the weight of Turn.

### How the player earns one

A turn earns one power-up when the player does one of these:

- clears 2 or more lines with one piece, or
- clears a line on 3 turns in a row. The count then starts again at 0.

The bag holds 3, and more with the bag upgrade of the shop, as in Endless.

## Lines: the end of a game

The game ends when no piece in the tray fits, and no power-up in the bag can help.

- Blast and Single can always help.
- Turn helps only when a turned piece fits.

## Lines: what Plunks buy

| Item | In Lines | What it does |
| --- | --- | --- |
| Start with a power-up | Yes | Turn, Blast or Single, for the next game |
| New pieces (the reroll) | Yes | Swaps the pieces in the tray |
| Keep going | Yes, once per game | Clears an area of 4 by 4 in the middle. If still no piece fits, the tray gets new pieces for free. |
| Ban a shape | No | Everyone would ban the 3 by 3 square, the main challenge |
| Warm-up | No | It would skip the fun of filling an empty board |

## Rise: the rules

These are the first choices, to change after play-tests.

1. One piece at a time floats up from the bottom. It sticks to the ceiling or to the blocks above it.
2. The player moves it left and right, turns it, or sends it straight up.
3. A full row clears. The rows below it move up to close the gap.
4. Pieces float faster after every 8 rows.
5. The card beside the well shows the next piece.
6. The game ends when a new piece has no room at the bottom.

Starting values: a well of 9 by 16. Rise has its own shapes: the lines of 3 and 4, the small corner, the square, and the bent fours.

**Controls.** Four buttons under the well: left, right, turn and send up. On the well, a sideways drag moves the piece and a tap turns it. With a keyboard: the left and right arrows move, the up arrow turns, and Space sends the piece up.

**Score and Plunks.** The same tables as Lines, counted in rows.

## Rise: the power-ups

| Power-up | What it does | Strength | Starting weight |
| --- | --- | --- | --- |
| **Swap** | Swaps the floating piece with the next one | Low | 5 |
| **Slow** | Pieces float slowly for 10 seconds | Medium | 3 |
| **Clear** | Clears the 2 fullest rows | High | 1 |

A piece that clears 2 or more rows earns one. So does every 5th row.

**What Plunks buy.** Start with a power-up, a new next piece, and Keep going (clears the 6 rows closest to the bottom, once per game). No ban and no warm-up.

## Build order

1. Lines and Rise, built together.
2. A play-test on a phone. Tune the weights, the shapes, the speed and the amounts.

## Open questions

- The final names of the two modes.
- Does a piece in Rise need a "hold" slot?
