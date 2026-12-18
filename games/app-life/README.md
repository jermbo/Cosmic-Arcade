# @arcade/app-life

What every game needs to be kind to a phone's battery. [Performance](../../docs/standards/performance.md) tells the why.

| File             | Job                                                                 |
| ---------------- | ------------------------------------------------------------------- |
| `life.js`        | The game goes to the background (sleep) and comes back (wake).      |
| `idle.js`        | The player stops touching the game; Battery saver.                  |
| `frame-loop.js`  | A frame loop that runs only while something moves.                  |
| `quiet-audio.js` | The sound engine rests after a quiet spell.                         |
| `meter.js`       | A dev meter: open a game with `?perf` in the address.               |

`index.js` gathers them. Import from `@arcade/app-life`.

## Sleep and wake

A phone keeps a home-screen app's sound alive until the app is closed. So every game with sound or timers uses this.

```ts
import { onLife, every, suspendContext, resumeContext } from '@arcade/app-life';

onLife((asleep) => {
	if (asleep) {
		suspendContext(ctx); // stop sound now
		stopMusicTimer();
		pauseRun();
		save();
	} else {
		resumeContext(ctx); // only if sound was on
		startMusicTimer();
		lastFrame = performance.now(); // no time jump
	}
});

// A timer that stops in the background (update checks, clocks).
every(30 * 60 * 1000, checkForUpdate, { catchUp: true });
```

## Draw only while something moves

```ts
import { frameLoop } from '@arcade/app-life';

const loop = frameLoop((dt) => {
	update(dt);
	draw();
	if (somethingMoves()) return Infinity; // every frame
	if (somethingPulses()) return 20; // a slow pulse: 20 frames a second
	return 0; // rest until a touch, a key, or loop.wake()
});

// A change that no touch caused (a timer, a network answer):
loop.wake();
```

The loop wakes by itself on any touch, click or key, and stops in the background. A mouse that only hovers does not wake it: if hover changes your screen, call `loop.wake()` from your own `pointermove`.

To see on the `?perf` meter why the loop runs, pass a short reason with `perfNote('drag')`. It does nothing without `?perf`.

## Idle and Battery saver

After 12 seconds with no touch (4 with Battery saver), the game is idle. Every endless CSS animation pauses, and `<html>` gets `data-idle`. The next touch plays them on from the same spot. The pause is done in CSS, so a game can still pause its own loops with `animation-play-state` (for example behind a dialog). Do not pause or play a CSS animation from script for this: once a script does, the browser ignores `animation-play-state` for it.

```ts
import { onIdle, batterySaver, setBatterySaver } from '@arcade/app-life';

onIdle((idle) => (idle ? stopAmbientFrames() : loop.wake()));
setBatterySaver(true); // one setting for every game in the arcade
```

With Battery saver on, `<html>` has `data-battery-saver`. Use it in CSS to drop decoration the game can live without:

```css
[data-battery-saver] .title__mascot {
	animation: none;
}
```

## Let the sound engine rest

```ts
import { restWhenQuiet } from '@arcade/app-life';

const quiet = restWhenQuiet(ctx); // rests after 20 seconds of silence
function playTone(length: number) {
	quiet.heard(length); // wakes it if it rests
	// ...schedule the sound as usual. It plays once the engine runs.
}
```

Call `quiet.heard()` from the first-tap unlock too, so a tap wakes the engine before its sound.

## Rules

- Stop the `AudioContext` on sleep. Cut it, don't fade: the phone can freeze the page before a fade timer runs.
- Start sound again only through `resumeContext` or `quiet.heard()`. They do nothing while the game is in the background.
- Stop music schedulers and `setInterval` timers on sleep. Use `every` for timers that should come back on wake.
- Reset the frame clock on wake, so the game doesn't jump forward. `frameLoop` does this for you.
- Pause a running level and save on sleep.
- A screen where nothing moves shows `fps 0` on the `?perf` meter.
