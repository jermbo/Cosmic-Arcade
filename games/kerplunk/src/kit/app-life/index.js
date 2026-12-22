// @arcade/app-life: what every game needs to be kind to a phone's battery.
//
//   life.js         the game goes to the background and comes back (sleep and wake)
//   idle.js         the player stops touching the game for a while, and Battery saver
//   frame-loop.js   a frame loop that runs only while something moves
//   quiet-audio.js  the sound engine rests when nothing plays
//   perf.js         the performance overlay flag (shared with every game)
//   doors.js        secret knock for title-screen dev doors
//   version-door.js the version line and perf toggle
//   meter.js        the fps / timers / loops overlay
//
// docs/standards/performance.md tells the why behind each one.

export { isAsleep, onSleep, onWake, onLife, every, suspendContext, resumeContext } from './life.js';
export { isIdle, onIdle, batterySaver, setBatterySaver, onBatterySaver } from './idle.js';
export { frameLoop } from './frame-loop.js';
export { restWhenQuiet } from './quiet-audio.js';
export { perfOverlay, setPerfOverlay, onPerfOverlay } from './perf.js';
export { DOOR_TAPS, DOOR_WINDOW_MS, secretKnock } from './doors.js';
export { versionLabel, bindVersionDoor, versionDoorAction } from './version-door.js';
export { perfNote } from './meter.js';