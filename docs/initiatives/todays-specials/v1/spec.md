---
name: Today's Specials v1 spec
description: "The scope of Today's Specials 1.0.0: the rulebook on the arcade and a table helper with a sketchbook, a Menu, a chalkboard and printable pages."
altitude: initiative
tags:
  - todays-specials
parent: README.md
status: draft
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
   - b. Eight chapters at `/games/todays-specials/rules/<chapter>/`: Welcome, Session 0, Your crew, The job, Explore, Cook, Present, Extras
   - c. The words of the source stay. Changes: new links, no em-dashes, and the fixes in item 2
   - d. The source project does not change
2. Rule fixes
   - a. Cooking: one card for each ingredient, one player at a time (D4). The game loop diagram changes to match
   - b. Zero ingredients gives one cooking card (not confirmed)
   - c. The urgency numbers in the play examples change to match the urgency table
   - d. The empty pages, Example Playthrough and Credits, stay out until they have text
3. One copy of each card table
   - a. The 16 tables are data files in the game project
   - b. A script writes them into the rulebook pages. The game build fails when a page and its data differ
4. Site changes
   - a. A `tabletop` entry can have a build, with its platforms and inputs
   - b. Its game page shows a button that opens the table helper
   - c. The architecture pages that say a tabletop game has no build change to match
5. Table helper: setup
   - a. One to six players (not confirmed). One player is solo play, with solo wording
   - b. Session 0: flip or type the restaurant name and tagline
   - c. Crew: three flips for class, personality and calling. One line of backstory. The crew is saved
6. Table helper: a session
   - a. The helper deals from a shuffled deck of 52 cards and shuffles again when it is empty
   - b. A "my own deck" setting: the player taps the real card they flipped
   - c. Job: four flips make the job card, which stays one tap away
   - d. Explore: a count of flips that are left, and a button that adds an ingredient
   - e. Cook: the screen names the player, shows the prompt and runs 30 seconds, then says to pass the device
   - f. Present: the pitch, then one flip for the client reaction
   - g. A complication card is available at each step
   - h. A session in progress is saved
7. Sketchbook
   - a. Before cooking, the crew picks the screen or paper (D3)
   - b. On the screen: one shared page, pencil, colour markers, eraser and undo
   - c. The drawing locks when the timer ends
8. The Menu
   - a. After a session the crew can add the dish, with a name that they type or flip
   - b. Each dish keeps its job, cards, client reaction, date and screen drawing
   - c. The player can save a backup file and load it again
9. Dish poster
   - a. An image with the restaurant name, dish name, job, reaction and drawing
   - b. A paper dish gets a poster with no drawing
   - c. The player can share it or save it
10. Living chalkboard
    - a. Each finished session adds one entry: a special, a name or a warning
    - b. Later entries use names, places and dishes from earlier sessions
    - c. The sender is never named or shown
    - d. The entries are data. The owner approves the text
11. Printable pages: the rulebook, and blank cards for the restaurant, the crew and the job
12. The game project
    - a. React, TypeScript and Vite, like the other card and puzzle games
    - b. A PWA: it installs and plays offline
    - c. Phone first, in portrait. The back button of the phone stays in the game
    - d. A link goes back to the game page
    - e. All art is drawn in code. Fonts come from Fontsource

## Not in scope

- More than one device, accounts and a server (D2)
- Photos of paper drawings (D3)
- Coins and a shop
- Sound, until the owner picks from samples (not confirmed)
- The design history of the source project

## Open questions

| Question | Default in this spec |
| -------- | -------------------- |
| What happens with zero ingredients? | One cooking card |
| Who writes the chalkboard entries? | A draft from AI that the owner edits and approves |
| Does the helper have sound? | Not at first. Samples come before a choice |
| What is the largest crew? | Six players |
