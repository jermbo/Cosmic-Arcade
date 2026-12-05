---
name: Today's Specials v1 spec
description: "The scope of Today's Specials 1.0.0: the rulebook on the arcade and a table helper with a sketchbook, a Menu, a chalkboard and printable pages."
altitude: initiative
tags:
  - todays-specials
parent: README.md
status: agreed
---

[Wiki](../../../README.md) / [Today's Specials v1](README.md) / Spec

# Today's Specials v1 spec

Version: Today's Specials 1.0.0. Stories go in `docs/features/todays-specials/v1.0.0/`.

## The problem

Today's Specials lives in a different project, and its rules are spread over many small pages. At the table, players must find one of 16 card tables for each flip. A finished dish leaves no record.

## The solution

The arcade gets a game page, a rulebook and a table helper. The helper runs on one shared device.

Example: a crew of three opens the helper. They flip the four job cards and get a client who is sure this will not work. The urgency card gives them 7 exploration flips. They find 4 ingredients, so they get 4 cooking cards. They take turns with a 30 second timer. They name the dish, flip the client reaction and add the dish to their Menu. A new line shows up on the chalkboard.

## In scope

1. The rulebook
   - a. The game entry `todays-specials`, of kind `tabletop`
   - b. Eight chapters in the game project, shown in the app and at `/games/todays-specials/rules/<chapter>/`: Welcome, Session 0, Your crew, The job, Explore, Cook, Present, Extras (D11)
   - c. The words of the source stay. Changes: new links, no em-dashes, and the fixes in item 2
   - d. The source project does not change
2. Rule fixes
   - a. Cooking: one card for each ingredient, one player at a time (D4). The game loop diagram changes to match
   - b. Zero ingredients gives one cooking card
   - c. The play examples say that their urgency number is the card, and the flips follow from it
   - d. The empty pages, Example Playthrough and Credits, stay out until they have text
3. One copy of each card table
   - a. The 20 tables are one data file in the game project (D6)
   - b. A script writes them into the rulebook pages. The game build fails when a page and its data differ
4. Site changes
   - a. A `tabletop` entry can have a build, with its platforms and inputs
   - b. Its game page shows a button that opens the table helper
   - c. The architecture pages that say a tabletop game has no build change to match
5. Table helper: setup
   - a. One to six players. One player is solo play, with solo wording
   - b. Session 0: flip or type the restaurant name and tagline
   - c. Crew: three flips for class, personality and calling. One line of backstory. The crew is saved. It holds six cooks at most and keeps no empty card. With one cook or more, the main button goes on to the roll call
   - d. On a first visit the main button starts Session 0, with a "Skip and play now" link. The Menu, crew and chalkboard buttons show once there is something to keep
   - e. A device keeps up to eight restaurants (D12). Each has its own name, crew, deck, paused session, Menu and chalkboard. The settings are shared
   - f. With two restaurants or more, the first screen lists them with where each one stands. A restaurant that is opened and left empty goes away
   - g. The player can close a restaurant for good
6. Table helper: a session
   - j. Cards flip by themselves in each section, and each can be flipped again at no cost (D14): the four job cards, each exploration card, each cooking card, the client reaction, the dish name and a complication. The reaction waits for the crew to say that the pitch is done
   - k. Names arrive filled in and can be changed: restaurant, tagline, cooks, client, place, ingredients and dish. A new cook arrives with a name, class, personality and calling
   - l. With "my own deck" on, the player still flips the game cards. Names still arrive filled in
   - a. The helper deals from a shuffled deck of 52 cards and shuffles again when it is empty
   - b. A "my own deck" setting: the player taps the real card they flipped
   - c. Job: four flips make the job card, which stays one tap away
   - d. Explore: a count of flips that are left. Each card asks its own question. The crew answers "Got an ingredient" or "Nothing here" before the next flip. The helper flips a name for each ingredient, and the crew keeps it, flips again or writes one (D13). The names show while cooking and on the Menu, and can be fixed in the kitchen (D10)
   - e. Cook: the screen names the player, shows the prompt and runs 30 seconds, then says to pass the device
   - f. Present: the pitch, then one flip for the client reaction
   - g. A complication card is available at each step
   - h. A session in progress is saved
   - i. A flip can give a name to a cook, a client and a place (D8)
   - j. A flipped card is tossed onto the table. A flip that only gives words shows its card for a moment (D9)
   - k. Before the first exploration flip, the diner drops into a sketch of the location. There is one sketch for each location card
   - l. When time is up, tape and a note drop onto the page
   - m. At the presentation, a cloche lifts off the dish
   - n. "Calm motion" and the setting of the device for less motion stop all of it
7. Sketchbook
   - a. Before cooking, the crew picks the screen or paper (D3)
   - b. On the screen: one shared page, pencil, colour markers, eraser and undo
   - c. The drawing locks when the timer ends
8. The Menu
   - a. After a session the crew can add the dish, with a name that they type or flip
   - b. Each dish keeps its job, cards, client reaction, date and screen drawing
   - c. The player can save a backup file of every restaurant and load it again
9. Dish poster
   - a. An image with the restaurant name, dish name, job, reaction and drawing
   - b. A paper dish gets a poster with no drawing
   - c. The player can share it or save it
10. Living chalkboard
    - a. Each finished session adds one entry: a special, a name or a warning
    - b. Later entries use names, places and dishes from earlier sessions
    - c. The sender is never named or shown
    - d. The entries are data. The owner approves the text (not confirmed: the lines are a draft)
    - e. Some entries are in code. They become readable three sessions later
11. The printable book (D11)
    - a. One page of the build, `print.html`, made from the rulebook chapters and the card tables
    - b. Sheets that fit Letter and A4: a cover, contents, a map of a session, the chapters, cards to cut out and a sheet for the dish
    - c. A pocket guide that folds into eight small pages from one sheet
    - d. Print everything or one part, and a setting that saves ink
12. The game project
    - a. Svelte, TypeScript and Vite, like the other card and puzzle games (moved from React on 2026-12-05)
    - b. A PWA: it installs and plays offline
    - c. Phone and desktop, in any shape of window (D7). Escape and the back button of the phone stay in the game
    - d. A link goes back to the game page
    - e. All art is drawn in code. Fonts come from Fontsource

## Not in scope

- More than one device, accounts and a server (D2)
- Photos of paper drawings (D3)
- Coins and a shop
- Sound, until the owner picks from samples
- The design history of the source project

## Open questions

| Question | Now |
| -------- | --- |
| Are the chalkboard lines right? | A draft in `games/todays-specials/src/data/chalk.ts` that waits for the owner |
| Does the helper have sound? | No. Samples come before a choice |
