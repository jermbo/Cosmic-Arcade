// The sound player: every sound of the game, made with the Web Audio API. Nothing is loaded from files.
// The numbers live in the tuning, so the Feel Lab can change them while it plays.
//
// sound-engine.js has the audio context and the volumes. This file has the building blocks (tone, noise, voice,
// bell, pop) and plays the game sounds. What each game sound is made of is in built-in-sounds.js and the two sets.

import { tuning } from '../feel/tuning.js';
import { BODIES, playBody } from './instrument-bodies.js';
import { SoundEngine } from './sound-engine.js';
import { BUILT_IN_SOUNDS } from './built-in-sounds.js';
import { POWER_SOUND_SETS } from './power-sound-sets.js';
import { SMALL_SOUND_SETS } from './small-sound-sets.js';
import { Music } from './music.js';

const sound = tuning.sound;
const SILENT = 0.0001; // Web Audio cannot ramp to 0, so fades end here
const BODY_SECONDS = 2; // about how long a note of an instrument body rings
const NORMAL_SCOPE = { volume: 1, pitch: 1, length: 1 };

// Two sounds have older names in the tuning, so feels saved before the rename still load.
const TUNING_KEYS = { powerUpEarned: 'forge', blast: 'flare' };

class SoundPlayer extends SoundEngine {
	constructor() {
		super();
		this.scope = NORMAL_SCOPE; // the volume, pitch and length of the sound that plays now
		this.musicWanted = false;
		this.backgroundMusic = new Music(this);
	}

	// ---- game sounds ----

	ui() {
		this.play('ui');
	}

	pick() {
		this.play('pick');
	}

	move() {
		this.play('move');
	}

	deny() {
		this.play('deny');
	}

	/** The clock near its end. urgent is true for the last seconds. */
	tick(urgent) {
		this.play('tick', urgent);
	}

	land(blockCount) {
		this.play('land', blockCount);
	}

	/** chain is the step of the chain, and size is the biggest group. */
	clear(chain, size) {
		this.play('clear', chain, size);
	}

	/** index is the place of the tile in the logo. */
	tile(index) {
		this.play('tile', index);
	}

	powerUpEarned() {
		this.play('powerUpEarned');
	}

	blast() {
		this.play('blast');
	}

	remixCharge() {
		this.play('remixCharge');
	}

	remixRattle(seconds) {
		this.play('remixRattle', seconds);
	}

	remixBoom() {
		this.play('remixBoom');
	}

	/** landed is how many blocks have landed, in steps. */
	remixTick(landed) {
		this.play('remixTick', landed);
	}

	allClear() {
		this.play('allClear');
	}

	gameOver() {
		this.play('gameOver');
	}

	best() {
		this.play('best');
	}

	/** Plays a game sound from the set in use, with its own volume, pitch and length from the tuning (tuning.sound.each). */
	play(name, ...args) {
		const playSound = POWER_SOUND_SETS[sound.powerStyle]?.[name] ?? SMALL_SOUND_SETS[sound.smallStyle]?.[name] ?? BUILT_IN_SOUNDS[name];
		const own = sound.each[TUNING_KEYS[name] ?? name] ?? { volume: 1, pitch: 0, length: 1 };
		const before = this.scope;
		this.scope = { volume: own.volume, pitch: Math.pow(2, own.pitch / 12), length: own.length };
		try {
			playSound(this, ...args);
		} finally {
			this.scope = before;
		}
	}

	// ---- music ----

	unlock() {
		const isReady = super.unlock();
		if (isReady && this.musicWanted) this.startMusic();
		return isReady;
	}

	startMusic() {
		this.musicWanted = true;
		this.backgroundMusic.start();
	}

	/** With the music off, its planning timer stops too: it would only wake the phone for nothing. */
	setMusic(on) {
		super.setMusic(on);
		if (!on) this.backgroundMusic.stop();
		else if (this.musicWanted) this.backgroundMusic.start();
	}

	suspend() {
		this.backgroundMusic.stop();
		super.suspend();
	}

	resume() {
		super.resume();
		if (this.ctx && this.musicWanted) this.backgroundMusic.start();
	}

	// ---- building blocks ----

	/** True when a body from instrument-bodies.js plays the notes, not the built-in wooden bar. */
	get usesBody() {
		return sound.body !== 'classic' && Boolean(BODIES[sound.body]);
	}

	/**
	 * One tone. slide: the pitch glides to freq × slide over the decay. out: where it plays (the sound
	 * effects unless given; the music passes its own channel). echo: how much goes into the echo.
	 */
	tone({ freq, type = 'sine', at = 0, attack = 0.005, decay = 0.3, gain = 0.3, slide = 0, out, echo = 0 }) {
		if (!this.ready || (!out && !this.sfxOn)) return;
		if (!out) {
			// A sound effect, so it gets the volume, pitch and length of the sound that plays now.
			const scope = this.scope;
			freq *= scope.pitch;
			gain *= scope.volume;
			at *= scope.length;
			attack *= scope.length;
			decay *= scope.length;
			echo *= sound.echoSend;
		}
		if (gain <= SILENT) return;
		this.noteSound(at + attack + decay);
		const ctx = this.ctx;
		const time = ctx.currentTime + at;
		const oscillator = ctx.createOscillator();
		const fade = ctx.createGain();
		oscillator.type = type;
		oscillator.frequency.setValueAtTime(freq, time);
		if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), time + decay);
		fade.gain.setValueAtTime(SILENT, time);
		fade.gain.exponentialRampToValueAtTime(gain, time + attack);
		fade.gain.exponentialRampToValueAtTime(SILENT, time + attack + decay);
		oscillator.connect(fade);
		fade.connect(out || this.sfx);
		if (echo) this.sendToEcho(fade, echo);
		oscillator.start(time);
		oscillator.stop(time + attack + decay + 0.05);
	}

	/** A burst of filtered noise. sweep: the filter glides to freq × sweep over the decay. */
	noise({ at = 0, decay = 0.2, gain = 0.3, freq = 1200, q = 1, type = 'bandpass', sweep = 0 }) {
		if (!this.ready || !this.sfxOn) return;
		const scope = this.scope;
		freq *= scope.pitch;
		gain *= scope.volume;
		at *= scope.length;
		decay *= scope.length;
		if (gain <= SILENT) return;
		this.noteSound(at + decay);
		const ctx = this.ctx;
		const time = ctx.currentTime + at;
		const source = ctx.createBufferSource();
		source.buffer = this.noiseBuffer;
		const filter = ctx.createBiquadFilter();
		filter.type = type;
		filter.frequency.setValueAtTime(freq, time);
		if (sweep) filter.frequency.exponentialRampToValueAtTime(freq * sweep, time + decay);
		filter.Q.value = q;
		const fade = ctx.createGain();
		fade.gain.setValueAtTime(gain, time);
		fade.gain.exponentialRampToValueAtTime(SILENT, time + decay);
		source.connect(filter);
		filter.connect(fade);
		fade.connect(this.sfx);
		source.start(time, Math.random() * 0.5);
		source.stop(time + decay + 0.05);
	}

	/** One note of an instrument body (the one in use unless given), with the scope's volume, pitch and length. */
	voice(freq, { at = 0, gain = 0.2, echo = 0.15, body = sound.body } = {}) {
		if (!this.ready || !this.sfxOn) return;
		const scope = this.scope;
		this.noteSound(at * scope.length + BODY_SECONDS * scope.length);
		const ctx = this.ctx;
		const out = ctx.createGain();
		out.connect(this.sfx);
		if (echo && sound.echoSend) this.sendToEcho(out, echo * sound.echoSend);
		playBody(body, ctx, out, freq * scope.pitch, ctx.currentTime + at * scope.length, gain * scope.volume, scope.length);
	}

	sendToEcho(node, amount) {
		const send = this.ctx.createGain();
		send.gain.value = amount;
		node.connect(send);
		send.connect(this.echoIn);
	}

	/** A wooden bar, like a marimba: a warm note, a short knock above it, and a tiny click. */
	bell(freq, { at = 0, gain = 0.22, decay = 0.9, echo = 0.15 } = {}) {
		if (this.usesBody) return this.voice(freq, { at, gain, echo });
		const ring = Math.min(decay, sound.barLength);
		this.tone({ freq, type: sound.barWave, at, gain, decay: ring, echo });
		this.tone({ freq: freq * sound.knockPitch, at, gain: gain * sound.knock, decay: ring * 0.18 });
		this.tone({ freq: freq * 10, type: 'triangle', at, attack: 0.002, gain: gain * sound.click, decay: 0.012 });
	}

	/** A "plunk": a round blip whose pitch jumps up, like a block that drops into water. */
	pop(freq, { at = 0, gain = 0.2, decay = sound.popLength } = {}) {
		if (this.usesBody) return this.voice(freq, { at, gain: gain * 0.9, echo: 0 });
		this.tone({ freq: freq * sound.popFrom, at, gain, decay, slide: sound.popSlide });
	}
}

export const audio = new SoundPlayer();

/**
 * Plays sounds into a buffer instead of the speakers, for a picture of them. play(player) gets a copy
 * of the sound player that uses the same tuning. Returns a promise of the AudioBuffer, or null with no offline audio.
 */
export function renderSound(play, seconds = 1.2, sampleRate = 22050) {
	const OfflineContextClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
	if (!OfflineContextClass) return Promise.resolve(null);
	const copy = new SoundPlayer();
	copy.useOfflineContext(new OfflineContextClass(1, Math.round(sampleRate * seconds), sampleRate));
	play(copy);
	return copy.ctx.startRendering();
}
