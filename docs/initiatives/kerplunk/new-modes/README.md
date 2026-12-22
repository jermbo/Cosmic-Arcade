---
name: Kerplunk new modes
description: "The plan for the new Kerplunk games, Kerblam (Lines) and Kerfloat (Rise): the rules, the modes, the power-ups and how often they come, and the open questions."
altitude: initiative
tags:
  - kerplunk
---

[Wiki](../../../README.md) / Kerplunk new modes

# Kerplunk new modes

Players asked for two more ways to play Kerplunk. This initiative adds them, and turns Kerplunk into one app with three games. [The story](story.md) tells how the ideas grew. The [decision log](decision-log.md) records each choice and the reason for it.

| Game | Name in this plan and in the code | Modes |
| --- | --- | --- |
| **Kersplat** | The color game | Endless, Timed |
| **Kerblam** | Lines | Endless, Timed, Puzzle |
| **Kerfloat** | Rise | Endless, Timed |

| Mode | Like | How you play | Turning a piece | State |
| --- | --- | --- | --- | --- |
| **Lines** | Block Blast | Drag a piece to any open spot. Fill a row or a column to clear it. | Not allowed | In play-test |
| **Rise** | Tetris | Steer a piece as it floats up to the ceiling. Fill a row to clear it. | Free, at any time | In play-test |

We never use the names, the exact look or the piece colors of the games that inspired them.

## What the modes share

- Shared with Endless and Timed: Plunks, themes, block styles, sounds and animation styles.
- Own to each mode: the rules, the shapes, the power-ups, the best score and a short how-to at the first play.
- The title screen has a color bar for each game. A tap opens the modes of that game.
- Each mode keeps its own best score.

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

The points are starting values, to tune in play-tests.

## Lines: the combo

The combo makes a run of clears exciting.

- Each piece that clears a line raises the combo by 1. The points of the lines are multiplied by it: ×1, ×2, ×3, up to ×8.
- The combo ends after 3 pieces in a row that clear nothing. The combo box shows how many tries are left.
- The board glows more as the combo grows, and the notes climb.

## Lines: gems

Some pieces carry a gem in one block. When that block clears, the player gets 2 Plunks. About 1 piece in 6 has a gem. Puzzle has no gems, because a retry is free.

## Lines: kinder pieces

When half of the board or more is full, at least one piece of a new tray always fits, if any shape can fit at all.

## Lines: the Plunks

Big clears pay Plunks at once, during the game.

| What the player does | Plunks |
| --- | --- |
| Clears 1 line | 0 |
| Clears 2 or more lines with one piece | The number of lines − 1 (so 2 lines pay 1, and 3 lines pay 2) |
| Empties the whole board | 10 more |
| Clears a gem | 2 more |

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
- brings the combo to 3, 6, 9 and so on.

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
4. Pieces float faster at every level (see the levels below).
5. The card beside the well shows the next piece.
6. The game ends when a new piece has no room at the bottom.

Starting values: a well of 9 by 16. Rise has its own shapes: the lines of 3 and 4, the small corner, the square, and the bent fours.

**Controls.** Touch comes first, because most players are on a phone. A finger can start anywhere on the well:

| Touch | What it does |
| --- | --- |
| Drag sideways | The piece follows the finger |
| Drag up | The piece rises with the finger |
| Tap | Turn |
| Flick up | Send up |
| Flick down, or a tap on the Hold card | Hold |

The four buttons under the well do the same: left, right, turn and send up. The player can hide them in Settings. With a keyboard: the left and right arrows move, the up arrow turns, Space sends the piece up, and C holds.

**Hold.** The player can keep one piece for later. The held piece comes back in at the bottom. One hold for each piece.

**Score and Plunks.** The same tables as Lines, counted in rows. The level multiplies the points of the rows.

**Levels.** There are 15. Each level takes 0.84 of the time of the one before.

| Level | Rows to get there | Seconds to float up an empty well | Points |
| --- | --- | --- | --- |
| 1 | 0 | 12 | ×1 |
| 5 | 20 | 6 | ×1.4 |
| 10 | 60 | 2.5 | ×1.9 |
| 15 | 110 | 1 | ×2.4 |

The player picks the starting speed: Calm (level 1), Quick (level 5) or Wild (level 10). All of them share one best score.

## Rise: the power-ups

| Power-up | What it does | Strength | Starting weight |
| --- | --- | --- | --- |
| **Bomb** | The piece becomes a bomb that clears the 5 by 5 cells around where it stops | Medium | 4 |
| **Slow** | Pieces float slowly for 10 seconds | Medium | 3 |
| **Clear** | Clears the 2 fullest rows | High | 2 |

Rows fill a meter. One piece that clears 1, 2, 3 or 4 rows adds 1, 3, 5 or 8 points. A full meter earns a power-up. The first one needs 10 points, and each one after it needs 2 more, up to 20. With a full bag, the meter waits until there is room.

In simulated games, this gives about 7 power-ups for 100 rows. The first rules gave about 29.

**What Plunks buy.** Start with a power-up, a new next piece, and Keep going (clears the 6 rows closest to the bottom, once per game). No ban and no warm-up.

## Timed, in Lines and Rise

The clock starts at 60 seconds. Each clear adds time. The power-ups wait in the bag, as in Endless.

| Lines cleared with one piece | Seconds in Lines | Seconds in Rise |
| --- | --- | --- |
| 1 | 3 | 5 |
| 2 | 7 | 12 |
| 3 | 12 | 20 |
| 4 or more | 18 | 30 |

When the time is up, the player can buy 15 more seconds, once per game.

## Puzzle, in Lines

1. The board starts with blocks on it, and the player gets a set list of pieces. Nothing is random.
2. The goal is to clear the whole board.
3. The player sees the pieces that come next.
4. A retry is free, at any time.
5. A solved puzzle gives 1 to 3 stars. The combo and big clears raise the score. 3 stars is the best score that is possible.
6. Each new star pays 3 Plunks.

There are 30 puzzles, from 1 piece to 6 pieces. The next 3 unsolved puzzles are always open, so one hard puzzle never stops the player. A tool makes the puzzles, and a test plays the solution of each one.

## Build order

1. Lines and Rise, built together. Done.
2. The three games, the combo, Timed and Puzzle. Done, in play-test.
3. A play-test on a phone. Tune the weights, the shapes, the speed and the amounts.

## Open questions

- Is one power-up for about 10 rows right in Rise?
- Does Kersplat need the same meter?
- Are the puzzles too easy or too hard?
