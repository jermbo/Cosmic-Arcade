/** The choices that shape a motion set. The lab shows each list as buttons. */

/**
 * How stones fall. `curve` is a CSS timing; `landsAt` is the part of the time when
 * they touch down. `stackMs` makes each stone start this much later than the one under it, so they land one by one.
 */
export const FALLS = {
	stack: { label: 'Stack', curve: 'cubic-bezier(0.55, 0, 0.95, 0.7)', landsAt: 1, stackMs: 34 },
	smooth: { label: 'Smooth', curve: 'cubic-bezier(0.5, 0.02, 0.4, 1)', landsAt: 0.76, stackMs: 0 },
	heavy: { label: 'Heavy', curve: 'cubic-bezier(0.6, 0, 0.95, 0.7)', landsAt: 1, stackMs: 0 },
	float: { label: 'Float', curve: 'cubic-bezier(0.4, 0, 0.2, 1)', landsAt: 0.8, stackMs: 0 },
	snap: { label: 'Snap', curve: 'cubic-bezier(0.3, 0, 0.1, 1)', landsAt: 0.6, stackMs: 0 },
	bounce: { label: 'Bounce', curve: 'linear(0, 0.031 10%, 0.123 20%, 0.277 30%, 0.492 40%, 0.77 50%, 1 57%, 0.957 64%, 0.942 71%, 0.957 78%, 1 87%, 0.99 93%, 1)', landsAt: 0.57, stackMs: 0 },
} satisfies Record<string, { label: string; curve: string; landsAt: number; stackMs: number }>;

/** How a cleared stone leaves. style.css draws the stone (.leave-*), sparks.ts draws the bits. */
export const CLEARS = {
	crumble: { label: 'Crumble' },
	fade: { label: 'Fade' },
	crack: { label: 'Crack' },
	dust: { label: 'Dust' },
	sink: { label: 'Sink' },
	shine: { label: 'Shine' },
} satisfies Record<string, { label: string }>;

/** How much light flies from a cleared stone: twinkles for each one. */
export const LIGHTS = {
	none: { label: 'None', twinkles: 0 },
	soft: { label: 'Soft', twinkles: 3 },
	bright: { label: 'Bright', twinkles: 7 },
} satisfies Record<string, { label: string; twinkles: number }>;

/** How a swap moves. `lift` is how big the picked stone gets on the way. */
export const SWAPS = {
	heavy: { label: 'Heavy', ms: 230, lift: 1.06 },
	glide: { label: 'Glide', ms: 190, lift: 1 },
	lift: { label: 'Lift', ms: 240, lift: 1.22 },
	quick: { label: 'Quick', ms: 120, lift: 1 },
	slow: { label: 'Slow', ms: 320, lift: 1.1 },
} satisfies Record<string, { label: string; ms: number; lift: number }>;

/** How hard the board shakes, in pixels, when stones land and when a special goes off. `holdMs` is a held breath before it. */
export const SHAKES = {
	deep: { label: 'Deep', land: 1.5, blast: 9, holdMs: 170 },
	none: { label: 'None', land: 0, blast: 0, holdMs: 0 },
	soft: { label: 'Soft', land: 1, blast: 3, holdMs: 0 },
	strong: { label: 'Strong', land: 3, blast: 7, holdMs: 0 },
} satisfies Record<string, { label: string; land: number; blast: number; holdMs: number }>;

/** Every time in the motion, times this. */
export const PACES = {
	fast: { label: 'Fast', times: 0.75 },
	normal: { label: 'Normal', times: 1 },
	slow: { label: 'Slow', times: 1.35 },
} satisfies Record<string, { label: string; times: number }>;

export type FallId = keyof typeof FALLS;
export type ClearId = keyof typeof CLEARS;
export type LightId = keyof typeof LIGHTS;
export type SwapId = keyof typeof SWAPS;
export type ShakeId = keyof typeof SHAKES;
export type PaceId = keyof typeof PACES;
