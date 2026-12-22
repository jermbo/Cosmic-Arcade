// The sound engine: it makes the audio context, builds the sound graph, and sets it from the tuning.
// Phones block audio until the first tap, so unlock() runs on every tap and key.
// After a quiet spell the engine rests (see restWhenQuiet), and the next sound wakes it.
//
// The sound graph:  sound effects → brightness filter → compressor → speakers
//                   music ───────────────────────────→ compressor
//                   chimes and music can also send some sound into a shared echo.

import { tuning } from '../feel/tuning.js';
import { resumeContext, suspendContext, restWhenQuiet } from '../../kit/app-life/index.js';

const sound = tuning.sound;

export class SoundEngine {
	constructor() {
		this.ctx = null;
		this.sfxOn = true;
		this.musicOn = true;
		this.primed = false;
		this.offline = false;
		this.quiet = null; // lets the engine rest in silence (not for an offline copy)
	}

	/** Uses a context that plays into a buffer, not the speakers. */
	useOfflineContext(ctx) {
		this.offline = true;
		this.ctx = ctx;
		this.build();
	}

	/** Creates or wakes the audio context. Call from a user gesture. Returns false when this browser has no sound. */
	unlock() {
		const AudioContextClass = window.AudioContext || window.webkitAudioContext;
		if (!AudioContextClass) return false;
		if (!this.ctx && !this.createContext(AudioContextClass)) return false;
		// A browser can refuse to wake the sound before a tap. The next tap tries again.
		resumeContext(this.ctx);
		// A tap often makes a sound: wake a resting engine now, so that sound is not late.
		this.noteSound();
		if (!this.primed) this.primeIos();
		return true;
	}

	createContext(AudioContextClass) {
		try {
			this.ctx = new AudioContextClass();
		} catch {
			// The browser refuses to make a sound engine: the game stays silent.
			return false;
		}
		this.build();
		this.quiet = restWhenQuiet(this.ctx);
		return true;
	}

	/** A sound starts and lasts about `seconds`: a resting engine wakes, and rests again after a quiet spell. */
	noteSound(seconds = 0) {
		if (this.quiet) this.quiet.heard(seconds);
	}

	/** A silent sound wakes iOS Safari. */
	primeIos() {
		const source = this.ctx.createBufferSource();
		source.buffer = this.ctx.createBuffer(1, 1, 22050);
		source.connect(this.ctx.destination);
		source.start(0);
		this.primed = true;
	}

	/** Builds the sound graph: the compressor, the effects and music channels, and the echo. */
	build() {
		const ctx = this.ctx;
		this.master = ctx.createDynamicsCompressor();
		this.master.threshold.value = -14;
		this.master.ratio.value = 4;
		this.master.connect(ctx.destination);

		// The Sound Path and the Feel Lab draw the sound from here.
		this.analyser = ctx.createAnalyser();
		this.analyser.fftSize = 2048;
		this.analyser.smoothingTimeConstant = 0.6;
		this.master.connect(this.analyser);

		// Sound effects go through a filter: the Feel Lab's "brightness".
		this.bright = ctx.createBiquadFilter();
		this.bright.type = 'lowpass';
		this.bright.connect(this.master);
		this.sfx = ctx.createGain();
		this.sfx.connect(this.bright);

		this.music = ctx.createGain();
		this.music.connect(this.master);

		this.buildEcho();
		this.applyTuning(true);
		this.noiseBuffer = makeNoise(ctx);
	}

	/** A soft echo that the music and chimes share: a delay that feeds back into itself through a soft filter. */
	buildEcho() {
		const ctx = this.ctx;
		this.echo = ctx.createDelay(2);
		this.feedback = ctx.createGain();
		const soften = ctx.createBiquadFilter();
		soften.type = 'lowpass';
		soften.frequency.value = 2400;
		this.echoIn = ctx.createGain();
		this.echoIn.gain.value = 0.5;
		this.echoIn.connect(this.echo);
		this.echo.connect(soften);
		soften.connect(this.feedback);
		this.feedback.connect(this.echo);
		soften.connect(this.master);
	}

	/** Sets the volumes, the brightness and the echo from the tuning. `now` skips the short glide. */
	applyTuning(now = false) {
		if (!this.ctx) return;
		const time = this.ctx.currentTime;
		const set = (param, value, glide) => (now ? (param.value = value) : param.setTargetAtTime(value, time, glide));
		set(this.sfx.gain, this.sfxOn ? sound.volume : 0, 0.02);
		set(this.music.gain, this.musicOn ? sound.music : 0, 0.1);
		set(this.bright.frequency, Math.min(sound.bright, this.ctx.sampleRate / 2 - 100), 0.02);
		set(this.echo.delayTime, sound.echoTime, 0.05);
		set(this.feedback.gain, Math.min(0.9, sound.echoFeedback), 0.02);
	}

	/**
	 * True when sound can play now. An offline copy (see renderSound) is always ready: it plays into a buffer.
	 * A resting engine is ready too: the sound waits in the plan and plays as soon as the engine wakes.
	 */
	get ready() {
		if (this.offline) return true;
		if (!this.ctx) return false;
		return this.ctx.state === 'running' || Boolean(this.quiet?.resting);
	}

	setSfx(on) {
		this.sfxOn = on;
		if (this.sfx) this.sfx.gain.setTargetAtTime(on ? sound.volume : 0, this.ctx.currentTime, 0.02);
	}

	setMusic(on) {
		this.musicOn = on;
		if (this.music) this.music.gain.setTargetAtTime(on ? sound.music : 0, this.ctx.currentTime, 0.2);
	}

	/** The app went to the background. */
	suspend() {
		suspendContext(this.ctx);
	}

	/** The app came back. A browser can refuse to wake the sound before a tap; the next tap tries again. */
	resume() {
		resumeContext(this.ctx);
		this.noteSound();
	}
}

function makeNoise(ctx) {
	const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	return buffer;
}
