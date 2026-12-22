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
	floor: 1,
	room: 0,
	/** Of the moon, from 0. You go a bit deeper into the room with each one. */
	phase: 0,
	/** 0 is asleep, 1 is a full moon. */
	light: 0,
	/** Goes up with each full moon: the door floods with light. */
	floods: 0,
	/** Goes up with each big blast: dust falls and the walls catch the light. */
	tremors: 0,
});

/** The last step to a next phase. */
export const steps = $state<{ last: { id: number; x: number; y: number } | null }>({ last: null });

/** The flight on now, or null. */
export const flight = $state<{ trip: Trip | null }>({ trip: null });

/** Follows the moon. */
export function setMoonlight(light: number) {
	temple.light = light;
}

/** The moon reaches its next phase: a ring of light goes out from it. The place is in pixels of the page. */
export function stepTo(phase: number, moon: { x: number; y: number }) {
	temple.phase = phase;
	audio.setPhase(phase);
	audio.step(phase);
	steps.last = { id: (steps.last?.id ?? 0) + 1, ...moon };
}

export function flood() {
	temple.floods++;
}

export function tremble() {
	temple.tremors++;
}

function setRoom({ floor, room }: Spot, phase = 0) {
	temple.floor = floor;
	temple.room = room;
	temple.phase = phase;
	audio.setRoom(ROOMS[room].score, phase);
}

/** Be in a room at once. A flight that is on stops. */
export function enterRoom(spot: Spot, phase = 0) {
	const { trip } = flight;
	flight.trip = null;
	trip?.onEnd();
	setRoom(spot, phase);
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
