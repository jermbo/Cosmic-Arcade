// Types for index.js, for the TypeScript games.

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
