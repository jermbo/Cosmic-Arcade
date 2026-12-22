// The game sounds as they are built in ("Today" in the labs). The other sets, power-sound-sets.js and
// small-sound-sets.js, can each replace a part of them.
// Each sound gets the sound player and uses its tone(), noise(), bell() and pop().

import { tuning } from '../feel/tuning.js';
import { scaleNotes } from '../feel/sound-styles.js';
import { BODIES } from './instrument-bodies.js';
import { planClear } from './clear-chime.js';
import { midiToHz, clampedAt } from './notes.js';

const sound = tuning.sound;

export const BUILT_IN_SOUNDS = {
	// ---- small sounds ----

	ui(player) {
		player.tone({ freq: 880, type: 'triangle', decay: 0.07, gain: 0.12 });
	},

	pick(player) {
		player.tone({ freq: 660, decay: 0.08, gain: 0.14, slide: 1.5 });
	},

	move(player) {
		player.tone({ freq: 1250, type: 'triangle', decay: 0.03, gain: 0.05 });
	},

	deny(player) {
		player.tone({ freq: 160, type: 'square', decay: 0.14, gain: 0.07, slide: 0.7 });
	},

	tick(player, urgent) {
		player.tone({ freq: urgent ? 1320 : 990, type: 'square', decay: 0.03, gain: 0.05 });
	},

	// ---- a move ----

	/** A piece lands: a soft wooden thud and a plunk. More blocks land harder. */
	land(player, blockCount = 1) {
		const gain = Math.min(0.34, 0.18 + blockCount * 0.04);
		const thud = gain * (player.usesBody ? BODIES[sound.body].thud : 1);
		player.tone({ freq: sound.thudPitch, decay: sound.thudLength, gain: thud, slide: 0.55 });
		player.noise({ decay: 0.05, gain: thud * sound.thudNoise, freq: 700, q: 0.8, type: 'lowpass' });
		player.pop(sound.landPlunkPitch, { gain: gain * sound.landPlunk });
	},

	/** The chime for a cleared match. It climbs the scale with each chain step (see clear-chime.js). */
	clear(player, chain, size) {
		const { under, notes, echo } = planClear(chain, size);
		if (under) player.pop(midiToHz(under.note), { gain: under.gain });
		for (const { note, at, gain } of notes) player.bell(midiToHz(note), { at: 0.03 + at * sound.clearSpread, gain, echo });
	},

	/** A logo tile: one wooden note of the scale. */
	tile(player, index) {
		const scale = scaleNotes(sound.scale);
		const freq = midiToHz(72 + scale[index % scale.length]);
		player.pop(freq, { gain: 0.14 });
		player.bell(freq, { at: 0.02, gain: 0.14, decay: 0.35 });
	},

	// ---- power-ups ----

	/** Three plunks up and a bell on top. */
	powerUpEarned(player) {
		const root = 79;
		[0, 4, 7].forEach((step, i) => player.pop(midiToHz(root - 12 + step), { at: i * 0.06, gain: 0.16 }));
		player.bell(midiToHz(root + 12), { at: 0.18, gain: 0.12, decay: 0.4 });
	},

	/** A low boom with a rush of noise. */
	blast(player) {
		player.tone({ freq: 90, decay: 0.45, gain: 0.45, slide: 0.4 });
		player.noise({ decay: 0.45, gain: 0.32, freq: 2200, q: 0.6, type: 'lowpass', sweep: 0.15 });
		player.pop(midiToHz(67), { at: 0.02, gain: 0.2, decay: 0.16 });
	},

	/** A rising whine while the board charges. */
	remixCharge(player) {
		player.tone({ freq: 90, type: 'sawtooth', attack: 0.15, decay: 0.9, gain: 0.16, slide: 9 });
		player.tone({ freq: 180, type: 'triangle', attack: 0.15, decay: 0.9, gain: 0.14, slide: 9 });
		player.noise({ decay: 0.95, gain: 0.18, freq: 300, q: 3, sweep: 14 });
	},

	/** Blocks rattling: a run of short clicks for this many seconds. */
	remixRattle(player, seconds) {
		for (let at = 0; at < seconds; at += 0.04) {
			player.noise({ at, decay: 0.04, gain: 0.16, freq: 1800 + Math.random() * 2600, q: 1.5 });
			if (Math.random() < 0.3) player.tone({ freq: 700 + Math.random() * 500, type: 'triangle', at, decay: 0.03, gain: 0.05 });
		}
	},

	/** The boom when the blocks fly. */
	remixBoom(player) {
		player.tone({ freq: 70, decay: 0.8, gain: 0.55, slide: 0.35 });
		player.noise({ decay: 0.7, gain: 0.45, freq: 4000, q: 0.5, type: 'lowpass', sweep: 0.06 });
		bellRun(player, 67, [0, 4, 7, 12, 16, 19, 24], { gap: 0.04, gain: 0.12, decay: 0.9 });
	},

	/** A note as blocks land. The notes climb the scale as more blocks land. */
	remixTick(player, landed) {
		player.bell(midiToHz(79 + clampedAt(scaleNotes(sound.scale), landed)), { gain: 0.09, decay: 0.4 });
	},

	// ---- big moments ----

	allClear(player) {
		bellRun(player, 72, [0, 4, 7, 11, 14, 19], { gap: 0.09, gain: 0.16, decay: 1.2 });
	},

	gameOver(player) {
		bellRun(player, 67, [7, 4, 0, -5], { gap: 0.18, gain: 0.16, decay: 1.1 });
	},

	best(player) {
		bellRun(player, 79, [0, 4, 7, 12, 16], { start: 0.5, gap: 0.08, gain: 0.14, decay: 1 });
	},
};

/** Bells up a list of semitones above a MIDI note, one every `gap` seconds. */
function bellRun(player, root, steps, { gap, gain, decay, start = 0 }) {
	steps.forEach((step, i) => player.bell(midiToHz(root + step), { at: start + i * gap, gain, decay }));
}
