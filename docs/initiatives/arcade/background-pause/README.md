---
name: Background pause
description: "Every game stops its sound, music and timers when it goes to the background, through one shared package."
altitude: initiative
tags:
  - arcade
  - pwa
  - audio
---

[Wiki](../../../README.md) / Background pause

# Background pause

The owner plays the games as apps on the home screen of a phone. When they locked the phone or switched apps, the music kept playing. It stopped only when they closed the app. Hueway showed it first, but most games did the same. The [decision log](decision-log.md) records each choice and the reason for it.

## The problem

The games make their sound with Web Audio. Many play music with a timer that adds the next notes a little ahead of time. When the game goes to the background, nothing stopped the timer or the audio. A phone keeps the sound of a home-screen app alive, so the music played on and the battery ran down.

## Goals

1. **Quiet in the background.** No sound when the screen is locked, the app is switched, or the tab is hidden.
2. **No waste.** Music timers and update checks stop in the background.
3. **A clean return.** Sound comes back only if it was on. A running level is paused. The game does not jump forward.
4. **One way for every game.** New games get the same behavior from one package.

## What changed

- New package `games/app-life` (see its README). It tells a game when it goes to sleep (background) and when it wakes (back again).
- New rule "Background pause" in the [code rules](../../../standards/code-rules.md).
- Each game below uses the package:

| Game | Before | Now |
| --- | --- | --- |
| Hueway, Bobble, Flippity, Mozzi | Music played on in the background | Sound and music timer stop; music starts again on return |
| Wordkin, Solitary | Sound effects only, not stopped | Sound stops |
| Exit Zero | Sound played on | Sound stops; a run is paused |
| Tower Defense | The game paused, the music did not | Sound and music timer stop |
| Crash Report | Paused in a level only; menu music played on | Sound and music timer stop on every screen |
| Idle Miner | Sound stopped, but chords piled up and played at once on return | Music timer stops too |
| Kerplunk, Planet Hop, Cozy Fantasy Builder, Merge Conflict | Sound stopped, music timer ran on | Music timer stops too |
| Today's Specials | No sound | Update check stops |

- In 10 games the update check (every 30 minutes) stops in the background and runs once on return.
- Some long menu timers (date check, idle moods, title animations) stop in the background.
- Kerplunk copies the package to `src/kit/app-life.js`, as it does the cozy kit, and is now version 2.1.1.

## Not in this change

- **Requiver** lives on the branch `feature/stick-archer`, which is not merged yet. It gets the same change when that branch has this work.
- **Null Drift** has no sound and no timers.
- **Block Drop** was removed.
- **Today's Specials** keeps its cooking timer running in the background (see D5).

## How to test

On a phone, with the game installed on the home screen:

1. Start a game with music on.
2. Lock the screen. The sound stops.
3. Unlock. The music comes back. A level that was running is paused.
4. Switch to another app and back. The same is true.
