/** The temple: which room you are in, how awake it is, and the flight to the next room. The walls and the sound follow. */
import { audio } from '../app/audio.ts';
import type { Spot } from '../core/rooms.ts';
import type { StoneLight } from '../fx/pull.ts';
import { ROOMS } from './rooms.ts';

/** A flight to another room. Portal.svelte flies it. */
export interface Trip {
	to: Spot;
	/** The moon on the screen, in pixels: the door opens there. */
	moon: { x: number; y: number };
	/** The stones that give the moon their light, and their size in pixels. */
	stones: StoneLight[];
	stoneSize: number;
	/** The old room is out of sight. */
	onInside: () => void;
	/** The new room is in sight. */
	onArrive: () => void;
	onEnd: () => void;
}

export const temple = $state({
	level: 1,
	room: 0,
	/** 0 is asleep, 1 is a full moon. */
	light: 0,
	/** Goes up with each full moon: the door floods with light. */
	floods: 0,
	/** Goes up with each big blast: dust falls and the walls catch the light. */
	tremors: 0,
});

/** The flight on now, or null. */
export const flight = $state<{ trip: Trip | null }>({ trip: null });

/** While the moon fills, a bell rings this many times, each one a step higher. */
const BELLS = 6;
let bellsBefore = 0;

/** Follows the moon. `silent` rings no bells. */
export function setMoonlight(light: number, silent = false) {
	const bells = Math.floor(light * BELLS + 0.001);
	if (!silent && bells > bellsBefore && bells < BELLS) audio.ringBell(bells - 1);
	bellsBefore = bells;
	temple.light = light;
	audio.setMoonlight(light);
}

export function flood() {
	temple.floods++;
}

export function tremble() {
	temple.tremors++;
}

function setRoom({ level, room }: Spot) {
	temple.level = level;
	temple.room = room;
	audio.setRoomShift(ROOMS[room].shift);
}

/** Be in a room at once. A flight that is on stops. */
export function enterRoom(spot: Spot) {
	const { trip } = flight;
	flight.trip = null;
	trip?.onEnd();
	setRoom(spot);
}

/** Fly to a room. Ends when the player can move again. */
export function flyTo(trip: Omit<Trip, 'onEnd'>): Promise<void> {
	return new Promise((done) => {
		flight.trip = {
			...trip,
			onInside: () => {
				setRoom(trip.to);
				trip.onInside();
			},
			onEnd: () => {
				flight.trip = null;
				done();
			},
		};
	});
}
