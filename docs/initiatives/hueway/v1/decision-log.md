---
name: Hueway v1 decisions
description: "The decision log of Hueway v1: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - hueway
parent: README.md
---

[Wiki](../../../README.md) / [Hueway v1](README.md) / Decisions

# Hueway v1 decisions

## D1. The name is Hueway

**Date:** 2026-11-27

**Question:** What is the game called?

**Options:** Threadline, Hueway, Linkly, Pipe Dream, Kinship, Strand.

**Choice:** Hueway.

**Reason:** The owner liked it the most.

## D2. Build the main game first

**Date:** 2026-11-27

**Question:** Which twists go into 1.0?

**Options:** Bridges, color mixing, ink limits, one-way squares, a moving grid, lamps, three-dot colors, or none yet.

**Choice:** None yet. Build the main game first. The planned twist is an endless run.

**Reason:** The owner wants to see how the game is made first. The form of the endless run is not decided yet.

## D3. Modes like Mozzi and Wordkin

**Date:** 2026-11-27

**Question:** Which modes does 1.0 have?

**Options:** Daily only, or daily plus practice.

**Choice:** Today (it grows from 5×5 on Monday to 9×9 on Sunday), This week, and Practice at any size.

**Reason:** The owner asked for daily puzzles that start easy and get harder through the week, plus the option to play any puzzle.

## D4. A shop in 1.0, and a PWA

**Date:** 2026-11-27

**Question:** Does 1.0 have coins and a shop?

**Options:** Shop later, or shop in 1.0.

**Choice:** Shop in 1.0, with themes, line styles, dot styles and sound packs. It also installs and plays offline.

**Reason:** The owner asked for both.

## D5. The look is soft and cozy

**Date:** 2026-11-27

**Question:** Which look should Hueway have?

**Options:** Soft and cozy (clay, rounded, like Mozzi), or neo-brutalist (bold outlines, flat color, hard shadows).

**Choice:** Soft and cozy.

**Reason:** A calm look suits a relaxing puzzle.

## D6. Lines never touch themselves

**Date:** 2026-11-27

**Question:** What does "one answer" mean?

**Options:** Count every way to fill the board, or count only answers where no line runs alongside itself.

**Choice:** Only answers where no line touches itself. The game still accepts any full board as a win.

**Reason:** It makes the solver fast enough to check every puzzle on the device, and it matches how these puzzles are usually made. A player who finds another full answer still wins.

## D7. Endless is two modes: Clock run and Road trip

**Date:** 2026-11-27

**Question:** What should the Endless mode look like?

**Options:** A prototype in the game showed four playable versions:

- A, Clock run: a clock counts down, each solved board adds time, and the boards grow. The score is the number of boards solved.
- B, Road trip: one red line is the road. It comes in on the left edge and leaves on the right, and the next board starts where it left. A map shows the whole road. No clock.
- C, Rising river: one tall board drifts up, and a piece that reaches the top line before it is solved ends the run.
- D, Roguelite run: hearts and hints last the whole run, each board has a move limit, and you pick a power after each board.

The owner was then asked how A and B should fit: one mode with both ideas, two modes, or a road trip with a clock you can turn on.

**Choice:** A and B, as two separate modes under Endless.

**Reason:** The owner liked the Clock run and the Road trip. The Rising river was too slow to play well. The Roguelite run did not click. The owner wants a fast mode and a calm mode, kept apart.

## D8. Today's clock

**Date:** 2026-12-04

**Question:** The daily puzzle is one board a day, and in practice it is "meh". How do we make the daily modes worth coming back for?

**Options:** A daily Clock run with the same boards for everyone, a different rule for each weekday (blocked squares, bridges and so on), or both.

**Choice:** Today's clock: a Clock run seeded by the date. It can be replayed; the day's best run counts. It keeps the daily streak too. Weekday rules are left for later.

**Reason:** The owner plays the Clock run the most. A daily version gives a score to beat each day, using the mode they enjoy. Replays earn only the boards past the day's best, so learning the day's boards does not farm coins.

## D9. Show the answer when time runs out

**Date:** 2026-12-04

**Question:** When the clock runs out, should the player see how the last board goes?

**Choice:** Yes. The answer draws itself in over the player's lines, one square at a time, with each line's tune. Lines that were already right stay. A tap or Back skips it. The results show how close the player was ("4 of 6 lines").

**Reason:** The owner asked for it. Seeing the move you missed is the lesson, and it plays by itself, with no button to find.

## D10. Road trips have an end

**Date:** 2026-12-04

**Question:** The owner had a 150-stop road trip and asked what the end goal was. Boards stopped growing at stop 10, and only the coins changed.

**Options:** Destinations with postcards, forks that pick a calm or a hard leg, and special stops with extra rules.

**Choice:** Destinations and postcards first. Each trip follows a route of six places, 25 stops apart. Each place gives a postcard, and the last place ends the trip. The next trip takes a new route. Board sizes grow on each leg and reset a little after each place. A trip from before this change gets the postcards it has already earned when it is opened. Forks and special stops are left for later.

**Reason:** It gives the calm mode a goal and a thing to collect, and keeps it calm. The red road runs through every postcard, so the cards belong to this game.
