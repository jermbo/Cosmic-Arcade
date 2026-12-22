---
name: Merge Conflict v1 decisions
description: "The decision log of Merge Conflict v1: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - merge-conflict
parent: README.md
---

[Wiki](../../../README.md) / [Merge Conflict v1](README.md) / Decisions

# Merge Conflict v1 decisions

The owner gave the brief on 2026-11-30. D1 comes from the brief. The builder made the other choices to fill the brief, and the owner changes them after a play test.

## D1. Build the full loop

**Date:** 2026-11-30

**Question:** How big is version 1?

**Options:** A small prototype, one full loop to the first IPO, several loops with new content.

**Choice:** One full loop, with the first IPO after about one hour of play.

**Reason:** The owner's brief.

## D2. Two currencies

**Date:** 2026-11-30

**Question:** How does code turn into money?

**Options:** Code flows into products by itself, or code is a second currency that you spend.

**Choice:** Code is a currency. It launches products and ships features. Money pays for people and upgrades.

**Reason:** "Hire with money, ship with code" is one line to learn, and each tap has a visible use.

## D3. Rounds are goals that you claim

**Date:** 2026-11-30

**Question:** When does a funding round start?

**Options:** By itself at a money mark, or when the player claims a finished goal list.

**Choice:** The player claims it. Each round has two or three goals, a cash gift and a list of unlocks.

**Reason:** The claim is a moment to enjoy, and the list says what to do next.

## D4. Each product has one job

**Date:** 2026-11-30

**Question:** How do six products differ?

**Options:** Only price and income, or one special rule each.

**Choice:** One rule each: steady income, big invoices, fewer bugs, faster typing for the team, a price that swings, and a boost to the other products.

**Reason:** A new product changes how you play.

## D5. Managers are chores

**Date:** 2026-11-30

**Question:** What do managers do?

**Options:** One manager for each product, or one for each chore.

**Choice:** Four chores: ship features, hire cheap people, squash bugs and type. Each manager has a switch.

**Reason:** The player picks what to stop doing by hand.

## D6. Bugs cost speed, not progress

**Date:** 2026-11-30

**Question:** What does a bug do?

**Options:** Take money away, or slow income while it lives.

**Choice:** Each bug slows income, with a limit. Nothing that you own is lost.

**Reason:** A player who looks away is never punished hard.

## D7. A conflict is two lines of a diff

**Date:** 2026-11-30

**Question:** How does a merge conflict look and act?

**Options:** A pop-up that stops the game, or a card that waits at the side.

**Choice:** A card with both lines and both outcomes. It waits for a set time and then settles itself.

**Reason:** Messages never stop play for long.

## D8. Away time pays part of the rate

**Date:** 2026-11-30

**Question:** How much does the company earn while the player is away?

**Options:** The full rate, or a part of it with a limit of hours.

**Choice:** Half the rate for at most 8 hours. An upgrade raises the part. The numbers are in the balance file. (Changed by D12.)

**Reason:** A return feels good, and play still beats waiting.

## D9. KettleOS

**Date:** 2026-11-30

**Question:** What does the computer look like?

**Options:** A copy of a known old system, or an invented one.

**Choice:** KettleOS: windows with a folder tab, a taskbar shelf and thick ink lines. The first machine is amber on brown. Each round adds colour and a newer case.

**Reason:** The brief asks for an original system, and the change shows progress at a glance. Bugs stay hot pink on each machine, so you always see them.

## D10. Electric piano sound

**Date:** 2026-11-30

**Question:** What does the game sound like?

**Options:** Chip beeps, soft electric piano, or sampled sounds.

**Choice:** A soft electric piano that the browser makes, with taps and effects in one key.

**Reason:** The owner liked this kind of sound on Bobble. No file is downloaded.

## D11. One config folder, split by what you want to change

**Date:** 2026-11-30

**Question:** Where do the numbers, words and looks live?

**Options:** One file for each thing with its numbers and words together, or separate folders for numbers, words and looks.

**Choice:** `config/` at the top of the game project, with `progression/`, `words/` and `look/`. One list of ids connects them. Rounds have names in the files, not numbers. A line that says a number takes it from the numbers.

**Reason:** The owner asked for an obvious place to edit text and pace. A tuner sees all the numbers side by side, and a writer reads the words with no numbers in the way. The type checker names each file that a new thing still needs.

## D12. The away limit grows with each IPO, and developers fix bugs

**Date:** 2026-12-01

**Question:** How long does away time count, and who keeps the bugs down before testers come?

**Options:** A fixed 8 hours, or a short limit that grows with each IPO. Testers earlier, or developers that fix bugs on the side.

**Choice:** Away time counts for 1 hour at first. Each IPO adds 30 minutes for good, up to 5 hours. Each developer fixes a bug now and then for a quarter of the bounty. Developers take only the bugs that testers and the Bug Inspector left. The numbers are in `AWAY`, `BUGS.fixBounty` and the developer's `fixes`.

**Reason:** A run to IPO takes about an hour, so 8 hours from the start skips too much. A longer limit gives the IPO one more reward. Before Series A only the player squashed bugs, which was too much work.

