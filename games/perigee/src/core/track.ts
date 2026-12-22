/** Where a point of the track is in the 3D world. */
import { HALL_HEIGHT, TRACK } from './tuning.ts';
import type { Leg, Side, Turn } from './types.ts';

export interface TrackPoint {
	x: number;
	y: number;
	z: number;
	yaw: number;
	roll: number;
}

export function trackPoint(leg: Leg, at: number, across = 0, height = 0, side: Side = 0): TrackPoint {
	const along = at - leg.start;
	const sideways = side ? -across : across;
	const sin = Math.sin(leg.yaw);
	const cos = Math.cos(leg.yaw);
	return {
		x: leg.x - sin * along + cos * sideways,
		y: side ? HALL_HEIGHT - height : height,
		z: leg.z - cos * along - sin * sideways,
		yaw: leg.yaw,
		roll: side ? Math.PI : 0,
	};
}

export const turnAngle = (turn: Turn) => (turn === 'left' ? Math.PI / 2 : -Math.PI / 2);

/** The leg that starts at the corner where `leg` ends. */
export function legAfter(leg: Leg, corner: number, turn: Turn, id: number): Leg {
	const { x, z } = trackPoint(leg, corner);
	return { id, start: corner, end: Infinity, x, z, yaw: leg.yaw + turnAngle(turn) };
}

export const ZONES_PER_WORLD = 3;

/** The zone at a distance, the next one, and how far the colors have mixed (0 to 1). */
export function zoneAt(at: number) {
	const passed = Math.max(0, at) / TRACK.zoneMeters;
	const zone = Math.floor(passed) % ZONES_PER_WORLD;
	const metersLeft = (1 - (passed % 1)) * TRACK.zoneMeters;
	const mix = Math.max(0, 1 - metersLeft / TRACK.zoneBlend);
	return { zone, next: (zone + 1) % ZONES_PER_WORLD, mix, count: Math.floor(passed) };
}
