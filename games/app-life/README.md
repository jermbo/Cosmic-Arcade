# @arcade/app-life

Tells a game when it goes to the background (screen locked, app switched, tab hidden) and when it comes back.

A phone keeps a home-screen app's sound alive until the app is closed. So every game with sound or timers uses this.

## Use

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

## Rules

- Stop the `AudioContext` on sleep. Cut it, don't fade: the phone can freeze the page before a fade timer runs.
- Start sound again only through `resumeContext`. It does nothing while the game is in the background.
- Stop music schedulers and `setInterval` timers on sleep. Use `every` for timers that should come back on wake.
- Reset the frame clock on wake, so the game doesn't jump forward.
- Pause a running level and save on sleep.
