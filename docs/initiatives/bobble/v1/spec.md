---
name: Bobble v1 spec
description: "The agreed scope of Bobble 1.0.0: Battleship against three levels of computer rival, with sonar ripples, charms, Coins and a shop."
altitude: initiative
tags:
  - bobble
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Bobble v1](README.md) / Spec

# Bobble v1 spec

Version: Bobble 1.0.0. Stories go in `docs/features/bobble/v1.0.0/`.

## The problem

The arcade has no hidden-information game. Players who want a short game of guessing and deduction against the computer have nothing to pick.

## The solution

Bobble is Battleship with the cozy kit look. The player hides five toy boats and then takes turns with the computer, casting lanterns at each other's harbor. A miss sends out a ripple that counts the boat cells around it. Each sink earns a charm. Wins earn Coins, and Coins buy themes and paint sets.

Example: a player picks Medium. They drag their boats into place and tap Start. Their third shot misses and shows a ripple of 2. They aim next to it and hit. Two shots later the rival's Tug sinks, and they find a Flare. They win in 48 shots (+20 for the win, +10 for five sinks). They buy the Lighthouse paint set.

## In scope

1. The rules of Battleship (D1)
   - a. A 10×10 harbor for each side. Five boats: Ferry 5, Trawler 4, Sailboat 3, Tug 3, Dinghy 2
   - b. Boats lie across or up and down. They may touch but not overlap
   - c. The player shoots first. A hit lets the same side shoot again; a miss passes the turn
   - d. A boat sinks when all its cells are hit. The sunk boat shows on the board
   - e. The first side to sink the whole fleet wins
2. Sonar ripples (D1, D5)
   - a. A miss shows how many boat cells are in the 8 cells around it
   - b. A setting, on by default, shades the cells that a ripple of 0 proves empty
3. Charms (D5, D6)
   - a. Each sink gives the side that sank it one random charm
   - b. Flare: shoots a 3×3 area. It always ends the turn, even when it hits
   - c. Spyglass: sees a cell and the 4 cells beside it (a plus), and marks each one boat or water. It does not use the turn
   - d. Gull: tells how many boat cells are in one row. It does not use the turn. The row stays tinted, with a gull perched at its right end on a count of the boat cells still to find. At 0 it shows a check, the tint fades and the gull flies off
   - e. The computer uses its charms too
4. Three levels (D4)
   - a. Easy shoots at random and sometimes follows up a hit
   - b. Medium hunts on a checkerboard, follows up every hit, and uses ripples of 0
   - c. Hard plays the odds over every boat that's left and reads every ripple and Gull count
   - d. The computer never sees the player's boats
5. Placement (D8)
   - a. Drag a boat from the tray onto the harbor. The dragged boat floats above the finger
   - b. Tap a boat on the harbor to turn it. Tap a boat in the tray to drop it in a free spot
   - c. Shuffle places every boat at random. Clear sends them back to the tray
   - d. Start works when all five boats are placed. Every new game starts with an empty tray
6. Play screen (D9)
   - a. The rival's harbor is on top, and the player taps it to shoot
   - b. The charm tray sits between the two harbors
   - c. The player's harbor is below, smaller, with both fleet lists beside it
7. Coins (D7)
   - a. A win earns 10 (Easy), 20 (Medium) or 40 (Hard)
   - b. Each boat the player sinks earns 2, win or lose
   - c. A win in 45 shots or fewer earns 5 more, and in 35 or fewer, 10 more
   - d. All numbers live in `EARN` in `src/app/shop.ts` (not confirmed: tune after play-tests)
8. The shop (D7)
   - a. The cozy kit themes. Oat and Plum are free
   - b. Paint sets: Harbor (free), Lighthouse, Tidepool, Driftwood, Lantern
9. Stats: wins, losses and best win (fewest shots) for each level
10. The look (D2, D10)
    - a. The water is a soft blue tray in the colors of the theme
    - b. A hit lights a lantern. A miss leaves a ripple ring with its number. A sunk boat tips over with bubbles
    - c. Soft and Bold styles both work. Calm motion turns the motion off
11. The game in progress is saved. Continue on the title screen goes back to it
12. A PWA: it installs and plays offline

## Not in scope

- Tide shifts, shaped fleets, a daily harbor, and the solo logic mode (D1)
- Pass and play and online play (D3)
- Sound packs and gamepad controls
