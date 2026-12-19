---
title: Performance
summary: "How a game stays kind to a phone's battery: the main rule, the budgets, the cheap and costly tools, how to measure, and a checklist for each new game."
updated: 2026-12-18
---

# Performance

The arcade's games are played on phones, often for a long time. In December 2026 seven games drained a phone's battery fast. Most of the drain came from work that ran while nothing on the screen changed. This page keeps the lessons, so a new game starts right.

The shared code for every rule here is in `@arcade/app-life` (`games/app-life`). Its [README](../../games/app-life/README.md) shows how to use it.

## The main rule: when nothing moves, nothing runs

A phone saves power by sleeping between jobs. Each frame, timer or sound wakes the processor. A game that draws 60 frames a second on a still screen never lets the phone sleep.

So a still screen does no work. 0 frames, no timers, a resting sound engine. Motion is for when the player is looking and something really moves.

This is a habit of design, not a trick for the end. A "draw every frame" loop is the easy first version, and it stays that way unless the plan says otherwise.

## Budgets

| Moment                                   | Frames each second  | Timers each second | Endless CSS loops |
| ---------------------------------------- | ------------------- | ------------------ | ----------------- |
| Still screen (menu, puzzle while thinking) | 0                 | 0 to 1             | Paused when idle  |
| Slow ambient motion (a blink, a glow)    | 20 at most          | 0 to 1             | —                 |
| Play with motion (a drag, a fall)        | 60                  | A few              | —                 |
| Background (screen locked, app switched) | 0                   | 0                  | 0                 |

Other numbers:

- Canvas pixel ratio: 2 at most. A 3× phone screen at 3× draws 2.25 times the pixels of 2×, and the eye cannot tell at phone size.
- A clock or a countdown on the screen: update it a few times a second, not each frame.
- Music scheduler: wake every 200 to 250 ms, and plan about half a second ahead.

Open a game with `?perf` at the end of its address to see these numbers live (see [How to measure](#how-to-measure)).

## Drawing

- **Draw on change.** Use `frameLoop` from app-life. The frame function returns how many frames it wants: `Infinity` while something moves, a small number (such as 20) for a slow pulse, `0` when all is still. A touch or a key wakes it by itself. Call `loop.wake()` for a change that no touch caused.
- **Know what moves.** Each moving thing has an "is it done?" test: a block reached its cell, a pop reached its full size, a flash faded. When every test says done, the loop returns 0.
- **Snap at the end.** A spring that eases toward 1 never reaches 1. Snap it when it is close (for example, within 0.002), so "done" comes true.
- **Draw still parts once.** Draw a background or a board frame into its own canvas one time, then copy it each frame with `drawImage`. Draw it again only when the size or the theme changes.
- **Ambient motion is a choice.** A blink or a glow on a still screen costs a slow loop. Give it a low frame rate, and stop it when the player is idle (`onIdle`). Run it only while its screen is in front: a glow behind a score screen or a menu is wasted work.
- **A state class ends with its state.** A class such as `is-low` that starts an endless animation comes off when the game ends. If it stays, the loop runs behind the next screen.
- **Every loop has an end.** A preview, a demo or a tutorial picture stops when it is hidden, not only when it leaves the page. A hidden element is still "connected". Use an `IntersectionObserver` to start and stop it.

## CSS

The browser can move some things on the graphics chip without a new paint. Others make it paint the pixels again, each frame of the animation.

| Cheap to animate               | Costly to animate                                                   |
| ------------------------------ | ------------------------------------------------------------------- |
| `transform` (move, scale, turn) | `box-shadow`, `filter` (blur, drop-shadow), `backdrop-filter`      |
| `opacity`                      | `width`, `height`, `top`, `left`, `margin` (these also move layout) |
|                                | `background` and gradients, `color`, `border`                       |

How to get a costly look cheaply:

- **A shadow that grows:** put the shadow on a pseudo-element (`::after`) and animate its `opacity` or `transform`.
- **A glow:** a blurred shape drawn once, behind the element, with only its `opacity` animated.
- **A color pulse:** two layers in the two colors; fade the top one with `opacity`.
- **Frosted glass (`backdrop-filter`):** a plain see-through color. Blur behind a moving layer is among the most costly effects on a phone.

Other CSS rules:

- **Endless loops (`infinite`) are rare.** Each one runs as long as its element is on the page. app-life pauses them when the player is idle. Ask whether the loop could play two or three times and stop.
- **Hidden means `display: none`** (or the `hidden` attribute). An element with `opacity: 0` or `visibility: hidden` keeps its animations running.
- **Static shadows and filters are fine.** The cost is in animating them, or animating things under them.
- **Follow `[data-battery-saver]`.** Turn off decorative loops under it.
- **Pause loops in CSS, not from script.** Use `animation-play-state` or `animation: none` in a rule (for example, behind a dialog). Once a script calls `pause()` or `play()` on a CSS animation, the browser ignores `animation-play-state` for it from then on.

## Timers and time

- **Use `every` from app-life** for a `setInterval`. It stops in the background.
- **Count time from timestamps, not from ticks.** Keep `startedAt = Date.now()` and work out the time left when you need it. A ticking counter needs a timer to keep it true; a timestamp does not. It is also right after the phone sleeps.
- **One clock, not many.** Five components with their own intervals wake the phone five times. One shared clock wakes it once.
- **Slow ticks for slow games.** An idle game that ticks 10 times a second to add coins can tick once a second, and the numbers on the screen can update a few times a second.

## The page (DOM)

- **Write only on change.** Setting `textContent` to the same text still makes the browser do work. Keep the last value and compare.
- **Read, then write.** Reading a size (`getBoundingClientRect`, `offsetWidth`) after a write makes the browser lay out the page at once. Do all reads first, then all writes.
- **One move event a frame.** `pointermove` can fire more often than the screen draws. Keep the last point, and use it in the next frame.
- **Passive listeners** (`{ passive: true }`) for touch and wheel events that do not call `preventDefault`.
- **Paint the saved look first.** When the theme comes from JavaScript, the page shows the default CSS until the code loads, then repaints. Save the theme's CSS variables in `localStorage`, and apply them from a small inline script in `<head>`, before the stylesheets. The first paint is then the right one (Kerplunk does this in `index.html`).

## Sound

- **The sound engine rests in silence.** A running `AudioContext` keeps the sound hardware awake, and runs every node (compressor, echo, filters), even when silent. Use `restWhenQuiet`. Call `heard()` from each sound and from the first-tap unlock.
- **Stop the music scheduler when music is off.** A scheduler that wakes 10 times a second to do nothing still wakes the phone.
- **Pre-render what repeats.** A sound effect or a music loop can be made once with an `OfflineAudioContext` and played from a buffer. A buffer costs less than live oscillators. Audition it first: it must sound the same.

## The screen

The screen often uses more power than the code. Most phones have OLED screens, where dark pixels use less power than bright ones. A dark theme that follows the phone's dark mode saves battery with no code change. Keep this in mind when a game picks its themes.

## Choosing an engine

| The game                                                        | Fits                         | Why                                                                 |
| --------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------- |
| Cards, grids, words, menus; turn by turn                        | HTML, CSS and Svelte         | Svelte changes only what changed. A still screen costs nothing.     |
| A board with some moving pieces                                 | A 2D canvas with `frameLoop` | Full control of when to draw.                                       |
| Many things moving all the time (a shooter, a physics toy)      | An engine (PixiJS, Phaser)   | They draw fast with the graphics chip, but they draw every frame by default. Turn that off on still screens, or pause the engine. |
| 3D                                                              | Three.js, Godot              | Render on demand (`renderer.setAnimationLoop(null)`) when the camera and the scene are still. |

An engine is not faster for a still screen. Most engines draw every frame, so a still menu costs as much as play. The "draw on change" habit is what saves the battery, in any engine.

## How to measure

### The meter

Turn on the **performance overlay** in any of these ways:

- Tap the **version line** on the title screen seven times quickly (`v2.2.0` becomes `v2.2.0 · perf` while it is on).
- **Settings → Performance overlay** (one setting for the whole arcade, like Battery saver).
- Add `?perf` to the address, for example `/games/kerplunk/play/?perf`. Use `?perf=0` to turn it off from a desktop browser.

A small box in the corner shows, each second:

- `fps`: the frames the page drew;
- `timers`: the timer runs;
- `loops`: the endless CSS animations running now;
- `idle`: shown when the player is idle.

**Turn it off:** tap the overlay once (it says `tap to hide`), tap the version line seven times again, or switch off **Performance overlay** in Settings.

Check each screen: the title, a menu, play, a pause, the end of a game. Put the phone down for 15 seconds. A still screen shows `fps 0`, `timers` 0 or 1, and `loops 0` once idle.

### Title-screen dev doors

Every playable game follows the same split:

| Target | What it is | Gesture | Opens |
| ------ | ---------- | ------- | ----- |
| **Version line** | `vX.Y.Z` on the title (and often in Settings) | Seven quick taps | The performance overlay |
| **Word mark** | The game **name** as type or logo art (`h1.logo`, letter tiles, and so on) | Seven quick taps | That game's lab or playground (when one exists) |

**Not** the word mark: mascots, heroes, scene art, or other characters (for example Mozzi on the Mozzi title, Flippity's hero, Kip on Wordkin). Those stay normal easter eggs.

Shared helpers live in `@arcade/app-life`: `bindVersionDoor`, `secretKnock`, `perfOverlay`, `setPerfOverlay`.

### Safari on an iPhone

1. On the iPhone: Settings → Apps → Safari → Advanced → turn on Web Inspector.
2. Connect the iPhone to the Mac with a cable.
3. On the Mac: Safari → Settings → Advanced → turn on "Show features for web developers".
4. Open the game on the iPhone. On the Mac: Develop menu → your iPhone → the game's page.
5. In the Web Inspector, open Timelines and record for 20 seconds while the phone sits still. Look at CPU (it should be close to 0%), Rendering Frames (no frames on a still screen) and Energy Impact (low).

### Chrome on a computer

DevTools → Performance → record 10 seconds without touching the page. Look for frames and long purple (style and layout) or green (paint) blocks while nothing moves. DevTools → More tools → Rendering → "Paint flashing" shows in green each part of the page that paints.

## A checklist for each new game

- [ ] The main loop uses `frameLoop`, and returns 0 when nothing moves.
- [ ] Every preview, demo and picture loop stops when it is hidden.
- [ ] The canvas pixel ratio is 2 at most.
- [ ] Endless CSS animations use only `transform` and `opacity`, and are few.
- [ ] No animated `box-shadow`, `filter` or `backdrop-filter`.
- [ ] Hidden screens use `display: none` or `hidden`.
- [ ] Timers use `every`. Clocks count from timestamps.
- [ ] The page is written only when a value changes.
- [ ] The sound uses `restWhenQuiet`. The music scheduler stops when music is off.
- [ ] Sleep and wake work (see [Background pause](../initiatives/arcade/background-pause/README.md)).
- [ ] `[data-battery-saver]` turns off decoration.
- [ ] Each screen passes the perf overlay check above.
- [ ] The title screen shows `vX.Y.Z` and wires the version door; Settings offers **Performance overlay**.
