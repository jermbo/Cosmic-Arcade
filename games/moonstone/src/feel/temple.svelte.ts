/** How awake the temple is. The moon sets it; the walls (Temple.svelte) and the sound follow. */
import { audio } from '../app/audio.ts';

/** The carved moons over the door. They light one by one as the moon fills. */
export const SIGN_COUNT = 9;

export const temple = $state({
	/** 0 is asleep, 1 is a full moon. */
	light: 0,
	/** Goes up with each full moon: the door floods with light. */
	floods: 0,
	/** Goes up with each big blast: dust falls and the walls catch the light. */
	tremors: 0,
});

/** How many carved moons are lit. A tiny bit extra, so that 9 of 9 is not lost in rounding. */
export const signsLit = (light: number) => Math.floor(light * SIGN_COUNT + 0.001);

let litBefore = 0;

/** Follows the moon. Each carved moon that lights up rings once, unless `silent`. */
export function setMoonlight(light: number, silent = false) {
	const lit = signsLit(light);
	if (!silent && lit > litBefore && lit < SIGN_COUNT) audio.ringSign(lit - 1);
	litBefore = lit;
	temple.light = light;
	audio.setMoonlight(light);
}

export function flood() {
	temple.floods++;
}

export function tremble() {
	temple.tremors++;
}
