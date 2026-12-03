---
name: Merge Conflict v1 spec
description: "The scope of Merge Conflict 1.0.0: one full loop of an idle game, from a garage startup to the first IPO."
altitude: initiative
tags:
  - merge-conflict
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Merge Conflict v1](README.md) / Spec

# Merge Conflict v1 spec

Version: Merge Conflict 1.0.0. Stories are in `docs/features/merge-conflict/v1.0.0/`.

## The problem

A player with five spare minutes on a phone wants to make progress and laugh a little. Many idle games are walls of numbers, and nothing on the screen looks like the thing that grows.

## The solution

The player runs a software startup on an old computer. The office is always in view. For example, you tap 12 times, launch a to-do app that postpones your tasks, and hire an intern with its first money. An hour later you ring the bell for your IPO.

## In scope

1. The core loop (D2)
   - a. A tap on the key writes code. Fast taps build a flow bonus
   - b. Code launches products and ships their features
   - c. Products earn money. Money hires people and buys upgrades
2. Team
   - a. Six kinds of worker: intern, developer, wizard, QA tester, designer and code bot
   - b. Each kind doubles its work at set team sizes
   - c. Four managers, each automates one chore and has an on and off switch (D5)
3. Products
   - a. Six products, each with its own job, upgrades, reviews and icon (D4)
   - b. A product doubles its income at set feature counts
4. Bugs (D6)
   - a. Bugs crawl over the office once the team writes the code
   - b. Each live bug slows income. A tap squashes it and pays a bounty
   - c. A big bug needs more taps. A gold bug pays much more and runs away
5. Merge conflicts (D7)
   - a. Now and then two teammates clash
   - b. "Keep mine" and "Keep theirs" each give a different short bonus or side effect
   - c. A conflict that is left alone settles itself. Play goes on the full time
6. Growth (D3)
   - a. Seed, Series A, Series B, Series C and the IPO
   - b. Each round shows its goals and what it unlocks
   - c. The IPO restarts the company bigger, with a permanent bonus
   - d. A results screen shows the run and the rank on a list of invented giants
7. Away time (D8)
   - a. The company earns while the player is away
   - b. A "While you were gone" report shows on return
8. Story
   - a. Emails, chat messages and pop-ups from an invented cast
   - b. No message stops play
9. The computer
   - a. An invented operating system with windows, icons, a taskbar and pop-ups (D9)
   - b. The machine, its colours and the office change at each round
10. Screens
    - a. Title, new company, first-play tutorial, settings, best records, away report, round reveal and IPO results
    - b. Settings has volume, mute, music, screen effects, calm motion and a reset
11. Input and layout
    - a. Mouse, keyboard and touch
    - b. The phone comes first. A wide screen shows more windows at once
    - c. Escape and the back button of the phone stay in the game
    - d. A link goes back to the game page
12. Sound
    - a. Soft sounds and a quiet music loop, all made in the browser (D10)
13. The project
    - a. Svelte, TypeScript and Vite
    - b. A PWA: it installs and plays offline
    - c. Progress saves on the device. A new save format starts fresh
    - d. Workers, products, costs, upgrades, rounds, events and text are data files
    - e. A script plays the game by itself and reports the pace

## Out of scope

1. Accounts, a server and a shared score list
2. Payments and ads
3. Real companies, real brands and the design of a real operating system
4. Loading an older save format

## What changes in the system

A new game project, `games/merge-conflict/`, and a new game entry, `merge-conflict`. No architecture page changes.

## How you test it

The owner plays to the first IPO. `npm test -w merge-conflict` checks the rules that are worth a test. `npm run sim -w merge-conflict` prints the pace.
