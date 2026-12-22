// Types for app-life (index.js and the files it gathers), for the TypeScript games.

/** True while the game is in the background. */
export function isAsleep(): boolean;
/** Runs `fn` each time the game goes to the background. Returns a function that stops it. */
export function onSleep(fn: () => void): () => void;
/** Runs `fn` each time the game comes back. Returns a function that stops it. */
export function onWake(fn: () => void): () => void;
/** Both at once: `fn(true)` on sleep, `fn(false)` on wake. Returns a function that stops both. */
export function onLife(fn: (asleep: boolean) => void): () => void;
/** Like setInterval, but stops while the game is in the background. Returns a function that stops it for good. */
export function every(ms: number, fn: () => void, options?: { catchUp?: boolean }): () => void;
/** Stops an AudioContext right away. */
export function suspendContext(ctx: BaseAudioContext | null | undefined): void;
/** Starts an AudioContext again, unless the game is in the background. */
export function resumeContext(ctx: BaseAudioContext | null | undefined): void;

/** True when the player has not touched the game for a while. */
export function isIdle(): boolean;
/** Runs `fn(true)` when the player goes idle and `fn(false)` at the next touch. Returns a function that stops it. */
export function onIdle(fn: (idle: boolean) => void): () => void;
/** True when Battery saver is on. It is one setting for every game in the arcade. */
export function batterySaver(): boolean;
/** Turns Battery saver on or off, and saves it. */
export function setBatterySaver(on: boolean): void;
/** Runs `fn(on)` each time Battery saver changes. Returns a function that stops it. */
export function onBatterySaver(fn: (on: boolean) => void): () => void;

/** A frame loop handle. */
export interface FrameLoop {
	/** Starts the loop again after a change. */
	wake(): void;
	/** Ends the loop for good. */
	stop(): void;
}
/**
 * Starts a frame loop that runs only while something moves. `frame(dt, now)` draws one frame and
 * returns how many frames a second it wants next: Infinity for every frame, a small number for a
 * slow pulse, 0 to stop until wake().
 */
export function frameLoop(frame: (dt: number, now: number) => number, options?: { wakeOnInput?: boolean }): FrameLoop;

/** Suspends an AudioContext after a quiet spell. Call heard(seconds) each time a sound starts. */
export function restWhenQuiet(ctx: BaseAudioContext, options?: { afterMs?: number }): { heard(seconds?: number): void; readonly resting: boolean };

/** True when the fps / timers / loops overlay is on. */
export function perfOverlay(): boolean;
/** Turns the overlay on or off for every game. Reloads by default. */
export function setPerfOverlay(on: boolean, options?: { reload?: boolean }): void;
/** Runs when the overlay flag changes. Returns a stop function. */
export function onPerfOverlay(fn: (on: boolean) => void): () => void;

/** Taps in a row before a title-screen dev door opens. */
export const DOOR_TAPS: number;
/** Milliseconds after the last tap before the knock count resets. */
export const DOOR_WINDOW_MS: number;
/** Counts quick taps, then calls `open`. */
export function secretKnock(open: () => void): () => void;

/** Title-screen version text, including "· perf" when the overlay is on. */
export function versionLabel(version: string): string;
/** Wires an element for the version line and perf toggle. Returns cleanup. */
export function bindVersionDoor(el: HTMLElement, version: string): () => void;
/** Svelte `use:` action — `use:versionDoorAction={APP_VERSION}`. */
export function versionDoorAction(version: string): (node: HTMLElement) => { destroy(): void };

/** A short note for the perf meter: why the game wants frames now. Costs nothing without the overlay. */
export function perfNote(text: string): void;
