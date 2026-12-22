/** The first motion sets. A place (places.ts) brings its own motion. */
import type { ClearId, FallId, LightId, PaceId, ShakeId, SwapId } from './motion-styles.ts';

export interface MotionValues {
	swap: SwapId;
	clear: ClearId;
	fall: FallId;
	light: LightId;
	shake: ShakeId;
	pace: PaceId;
}

export interface MotionSet {
	id: string;
	name: string;
	text: string;
	values: MotionValues;
}

export const MOTION_SETS: MotionSet[] = [
	{ id: 'polished', name: 'Polished', text: 'Smooth and quiet, with a little light.', values: { swap: 'glide', clear: 'fade', fall: 'smooth', light: 'soft', shake: 'none', pace: 'normal' } },
	{ id: 'quarry', name: 'Quarry', text: 'Real weight. Stones crack apart and land with a thud.', values: { swap: 'lift', clear: 'crack', fall: 'heavy', light: 'none', shake: 'strong', pace: 'normal' } },
	{ id: 'moonwalk', name: 'Moonwalk', text: 'Low gravity. Stones turn to dust and drift.', values: { swap: 'slow', clear: 'dust', fall: 'float', light: 'none', shake: 'none', pace: 'slow' } },
	{ id: 'jeweler', name: 'Jeweler', text: 'Fast and exact. For quick hands.', values: { swap: 'quick', clear: 'sink', fall: 'snap', light: 'none', shake: 'none', pace: 'fast' } },
	{ id: 'stardust', name: 'Stardust', text: 'Every match glows and throws light.', values: { swap: 'lift', clear: 'shine', fall: 'smooth', light: 'bright', shake: 'soft', pace: 'normal' } },
	{ id: 'pebbles', name: 'Pebbles', text: 'Stones that bounce once when they land.', values: { swap: 'glide', clear: 'fade', fall: 'bounce', light: 'soft', shake: 'soft', pace: 'normal' } },
];
