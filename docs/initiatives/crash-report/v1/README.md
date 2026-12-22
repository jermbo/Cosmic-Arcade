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

The parts were built in one go ([D2](decision-log.md#d2-build-everything-before-the-play-test)). The owner play-tests them together.

| Step | Part | Status |
| ---- | ---- | ------ |
| 1 | [Evening News](#1-evening-news) | Built, needs a play test |
| 2 | [Odd jobs](#2-odd-jobs) | Built, needs a play test |
| 3 | [Big surprises](#3-big-surprises) | Built, needs a play test |
| 4 | [Daily crash](#4-daily-crash) | Built, needs a play test |
| 5 | [Release checks](#5-release-checks) | Built, needs a play test |

## 1. Evening News

After a run, a short TV news show reports the crash.

- It shows up to three moments of the run: the first hit, the biggest blast and the last wreck.
- It uses slow motion, new camera angles and a "LIVE" banner.
- It writes a headline from what really happened, for example "Bus lands on tanker. Driver blames the sun."
- It lasts about 10 seconds. The player can skip it at any time.

**What we have:** the game records the inputs of each run, and `src/sim/replay.ts` plays them back. The sim already sends events for hits, wrecks and blasts.

**What is new:** code that picks the moments, the news cameras, the banner, and a data file of headlines. A replay can only run from the start, so the game must run the sim quickly, with no picture, to reach each moment.

**Decided:**

- The show plays by itself only after a good run. A button on the results shows it after any other run ([D3](decision-log.md#d3-the-news-plays-by-itself-only-after-a-good-run)).
- The news reader is Connie, a traffic cone in a tie ([D4](decision-log.md#d4-the-news-reader-is-a-traffic-cone)).

**Done when:** a run ends with a show that matches what happened, and a retry is still one tap away.

## 2. Odd jobs

Small, funny tasks for each junction. They give a reason to replay a junction and to try other cars.

- Examples: "Wreck 3 buses without the Crashbreaker", "Leave the red van alone", "Finish with the Hopper in a bus".
- Each job is data in the file of its junction, like the goals are now.

**What we have:** goals for money, chain, wrecks and bonus vehicles (`GoalDef` in `src/levels/types.ts`).

**What is new:** rules such as "without" and "with this car", a list of jobs for each junction, and a reward.

**Decided:**

- Each junction has three jobs, and all three show at once. Each pays money once, and all three together win a roof topper ([D5](decision-log.md#d5-three-jobs-for-each-junction-and-a-roof-topper)).

**Done when:** each junction has jobs, the results screen shows which ones are done, and the save keeps them.

## 3. Big surprises

Each junction gets one big thing that the player can set off. Each place then has a moment to wait for.

- Ideas: a train at a crossing, a crane that drops its load, a gas station that blows up.
- The player must cause it or time it. It must not wreck the junction without the player.

**What we have:** tankers, barrels and traffic that drives in after the first hit.

**What is new:** a new kind of object in the sim, with its model, sound and score. The Evening News gets a headline for each one, and some odd jobs can use them.

**Decided:**

- Sleepy Tee has a train, Four Corners a crane, Tanker Alley a gas station, Market Cross a fireworks stall, The Whirl a giant globe, and Gridlock Grand the news blimp ([D6](decision-log.md#d6-one-surprise-for-each-junction-set-off-by-the-player)).

**Done when:** all six junctions have a surprise, and in the bot test (`npm run bot`) the `idle` player still scores low.

## 4. Daily crash

Each day, all players get the same junction, the same traffic and the same car.

- The date picks the junction, the traffic seed and the car. No server is needed.
- The player can share the headline and the score as text.

**What we have:** traffic that comes from a seed.

**What is new:** the pick from the date, a screen for today, a best score for the day, and the share button.

**Decided:**

- The player can try as often as they like, and the best run counts. Days in a row make a streak ([D7](decision-log.md#d7-the-daily-crash-has-no-limit-of-tries)).

**Done when:** two devices on the same date and the same version get the same junction, traffic and car.

## 5. Release checks

- Done: `garage.testMode` is `false` in `src/config.ts`. An old save keeps its own value ([D8](decision-log.md#d8-test-mode-is-off-and-hidden)).
- Check the goals and the prices of the cars in the play test. The bot now scores higher when it uses the surprise: in the middle run about $255K in Sleepy Tee, $890K in Four Corners, $1.1M in Tanker Alley, $2M in Market Cross and $1M in The Whirl. The goals and prices did not change.

## Not in this version

- More cars. Four is enough until there is more to do with them.
