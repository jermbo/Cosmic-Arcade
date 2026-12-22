/**
 * Ambient motion: the title and the moon move a little when nobody touches anything.
 *
 * It costs a timer and some frames, so it runs only while the player is active
 * and Battery saver is off. Both come from app-life; this file makes them
 * reactive, so a component's $effect starts and stops with them.
 */
import { batterySaver, isIdle, onBatterySaver, onIdle } from '@arcade/app-life';

let idle = $state(isIdle());
let saver = $state(batterySaver());

onIdle((value) => (idle = value));
onBatterySaver((value) => (saver = value));

export const ambient = {
	/** True when Battery saver is on (one setting for the whole arcade). */
	get saver() {
		return saver;
	},
	/** True when ambient motion may play: the player is active and Battery saver is off. */
	get on() {
		return !idle && !saver;
	},
};
