/** Plays the stone sounds. Each is drawn a few times, so no two hits in a row are the same. */
import type { StoneSound } from './stone-synth.ts';
import { drawStoneSound, STONE_SOUNDS } from './stone-synth.ts';

/** How loud each sound is in the mix. The ones heard most are the softest. */
const LEVELS: Record<StoneSound, number> = { click: 0.07, swap: 0.11, blocked: 0.16, land: 0.17, crack: 0.27, rubble: 0.13, rumble: 0.26, boom: 0.42, grind: 0.12, chink: 0.1 };
/** How many of each are drawn. The rest need only one or two. */
const VARIANTS: Partial<Record<StoneSound, number>> = { land: 6, crack: 5, rubble: 4, swap: 3, click: 3 };
const FEWEST_VARIANTS = 2;
/** Far left and far right on the board are only this far apart in the ears. */
const WIDTH = 0.45;

interface PlayOptions {
	level?: number;
	/** Below 1 is a bigger stone: deeper and slower. */
	size?: number;
	/** From -1 (left edge of the board) to 1 (right edge). */
	side?: number;
}

export class StonePlayer {
	private readonly context: AudioContext;
	private readonly out: AudioNode;
	private readonly drawn = new Map<StoneSound, AudioBuffer[]>();
	private readonly last = new Map<StoneSound, number>();

	constructor(context: AudioContext, out: AudioNode) {
		this.context = context;
		this.out = out;
		// Draw them one at a time between frames, so the first tap does not wait for all of them.
		STONE_SOUNDS.forEach((name, index) => setTimeout(() => this.buffersOf(name), 40 * (index + 1)));
	}

	private buffersOf(name: StoneSound): AudioBuffer[] {
		const known = this.drawn.get(name);
		if (known) return known;
		const { sampleRate } = this.context;
		const buffers = Array.from({ length: VARIANTS[name] ?? FEWEST_VARIANTS }, () => {
			const samples = drawStoneSound(name, sampleRate);
			const buffer = this.context.createBuffer(1, samples.length, sampleRate);
			buffer.copyToChannel(samples, 0);
			return buffer;
		});
		this.drawn.set(name, buffers);
		return buffers;
	}

	play(name: StoneSound, time: number, { level = 1, size = 1, side = 0 }: PlayOptions = {}) {
		const buffers = this.buffersOf(name);
		const next = ((this.last.get(name) ?? 0) + 1 + Math.floor(Math.random() * (buffers.length - 1))) % buffers.length;
		this.last.set(name, next);

		const source = this.context.createBufferSource();
		const gain = this.context.createGain();
		const panner = this.context.createStereoPanner();
		source.buffer = buffers[next];
		source.playbackRate.value = size * (0.95 + Math.random() * 0.1);
		gain.gain.value = LEVELS[name] * level;
		panner.pan.value = side * WIDTH;
		source.connect(gain).connect(panner).connect(this.out);
		source.start(time);
	}
}
