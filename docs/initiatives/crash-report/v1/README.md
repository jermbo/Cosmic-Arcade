---
name: Crash Report v1
description: "The plan for Crash Report 1.0: a TV news replay, odd jobs, one big surprise per junction, and a daily crash, built in that order."
altitude: initiative
tags:
  - crash-report
---

[Wiki](../../../README.md) / Crash Report v1

# Crash Report v1

Crash Report (`games/crash-report`) is a chain-reaction game: launch one car into a busy junction and cause the biggest pile-up. The main mechanics are close to done. Version 1 adds four parts that give each run a good ending and give players a reason to come back. The [decision log](decision-log.md) records each choice and the reason for it.

## Build order

Build one part, play-test it, then start the next.

| Step | Part | Status |
| ---- | ---- | ------ |
| 1 | [Evening News](#1-evening-news) | Not started |
| 2 | [Odd jobs](#2-odd-jobs) | Not started |
| 3 | [Big surprises](#3-big-surprises) | Not started |
| 4 | [Daily crash](#4-daily-crash) | Not started |
| 5 | [Release checks](#5-release-checks) | Not started |

## 1. Evening News

After a run, a short TV news show reports the crash.

- It shows up to three moments of the run: the first hit, the biggest blast and the last wreck.
- It uses slow motion, new camera angles and a "LIVE" banner.
- It writes a headline from what really happened, for example "Bus lands on tanker. Driver blames the sun."
- It lasts about 10 seconds. The player can skip it at any time.

**What we have:** the game records the inputs of each run, and `src/sim/replay.ts` plays them back. The sim already sends events for hits, wrecks and blasts.

**What is new:** code that picks the moments, the news cameras, the banner, and a data file of headlines. A replay can only run from the start, so the game must run the sim quickly, with no picture, to reach each moment.

**To decide:**

- Does the show play after each run, or only after a good one?
- Does it have a news reader on the screen, or only a voice-like sound and text?

**Done when:** a run ends with a show that matches what happened, and a retry is still one tap away.

## 2. Odd jobs

Small, funny tasks for each junction. They give a reason to replay a junction and to try other cars.

- Examples: "Wreck 3 buses without the Crashbreaker", "Leave the red van alone", "Finish with the Hopper in a bus".
- Each job is data in the file of its junction, like the goals are now.

**What we have:** goals for money, chain, wrecks and bonus vehicles (`GoalDef` in `src/levels/types.ts`).

**What is new:** rules such as "without" and "with this car", a list of jobs for each junction, and a reward.

**To decide:**

- How many jobs does each junction have, and how many show at once?
- Is the reward money, or something that money can't buy?

**Done when:** each junction has jobs, the results screen shows which ones are done, and the save keeps them.

## 3. Big surprises

Each junction gets one big thing that the player can set off. Each place then has a moment to wait for.

- Ideas: a train at a crossing, a crane that drops its load, a gas station that blows up.
- The player must cause it or time it. It must not wreck the junction without the player.

**What we have:** tankers, barrels and traffic that drives in after the first hit.

**What is new:** a new kind of object in the sim, with its model, sound and score. The Evening News gets a headline for each one, and some odd jobs can use them.

**To decide:**

- Which surprise goes in which junction? Build one first, play-test it, then pick the others.

**Done when:** all six junctions have a surprise, and in the bot test (`npm run bot`) the `idle` player still scores low.

## 4. Daily crash

Each day, all players get the same junction, the same traffic and the same car.

- The date picks the junction, the traffic seed and the car. No server is needed.
- The player can share the headline and the score as text.

**What we have:** traffic that comes from a seed.

**What is new:** the pick from the date, a screen for today, a best score for the day, and the share button.

**To decide:**

- Does the player get one try each day, or many tries with the best one kept?
- Is there a streak?

**Done when:** two devices on the same date and the same version get the same junction, traffic and car.

## 5. Release checks

- Set `garage.testMode` to `false` in `src/config.ts`. While it is on, each car is free and money has no use.
- Check the goals and the prices of the cars again, because the new parts change how much money a player earns.

## Not in this version

- More cars. Four is enough until there is more to do with them.
