---
name: Background pause decisions
description: "The decision log of the background pause: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - arcade
parent: README.md
---

[Wiki](../../../README.md) / [Background pause](README.md) / Decisions

# Background pause decisions

## D1. One shared package

**Date:** 2026-12-03

**Question:** Does each game get its own background code, or do all games share one?

**Options:** A copy in each game; a shared package in `games/`.

**Choice:** A shared package, `games/app-life`, like `games/cozy-kit`.

**Reason:** The owner wants the fix across the board. Five games already had their own code for it, and each one missed a different case. One package gives every game the same events (`visibilitychange`, `pagehide`, `freeze`, and the matching wake events) and the same guards.

## D2. Cut the sound, do not fade it

**Date:** 2026-12-03

**Question:** On sleep, does the sound fade out or stop at once?

**Options:** A short fade, then suspend; suspend at once.

**Choice:** Suspend at once.

**Reason:** A fade needs a timer. A phone can freeze the page before that timer runs, and then the sound plays on. That is the bug this change fixes.

## D3. Stop timers, and start them again on wake

**Date:** 2026-12-03

**Question:** What happens to `setInterval` timers in the background?

**Options:** Leave them (the browser slows them down); stop them and start them again on wake.

**Choice:** Stop music timers and long menu timers on sleep. The update check runs once on wake if it missed a turn. Short game clocks that already skip hidden time stay as they are.

**Reason:** A music timer that runs while the audio is stopped can pile up notes. Idle Miner did this. A stopped timer costs no battery.

## D4. Kerplunk keeps a copy

**Date:** 2026-12-03

**Question:** How does Kerplunk use the package with no bundler?

**Options:** Add a bundler; copy the file.

**Choice:** `npm run kit` copies the file to `src/kit/app-life.js`, next to the cozy kit. The version is now 2.1.1, so installed copies get the update.

**Reason:** Kerplunk is plain files on purpose. The cozy kit already works this way.

## D5. The Today's Specials cooking timer keeps running

**Date:** 2026-12-03

**Question:** Does the cooking timer of Today's Specials stop in the background?

**Options:** Stop it; keep it.

**Choice:** Keep it.

**Reason:** It is a real countdown for a party game at a table. The time passes for the players even when the phone is locked.
