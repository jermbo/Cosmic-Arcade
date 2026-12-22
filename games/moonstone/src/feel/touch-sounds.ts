/** The small sounds of stone and glass: a swap, a "no", a button, and stones that land. Short, low and quiet. */

export type Touch = 'swap' | 'blocked' | 'land' | 'ui';

/** One tap: [pitch in Hz, start in seconds, level, length in seconds]. */
type Tap = [frequency: number, at: number, level: number, length: number];

const STONE_TAPS: Record<Touch, Tap[]> = {
	swap: [
		[410, 0, 0.05, 0.06],
		[520, 0.075, 0.06, 0.07],
	],
	blocked: [
		[240, 0, 0.09, 0.09],
		[205, 0.09, 0.08, 0.11],
	],
	land: [
		[150, 0, 0.13, 0.12],
		[196, 0.035, 0.07, 0.09],
	],
	ui: [[620, 0, 0.045, 0.05]],
};

const GLASS_TAPS: Record<Touch, Tap[]> = {
	swap: [
		[1320, 0, 0.014, 0.16],
		[1580, 0.07, 0.016, 0.22],
	],
	blocked: [
		[740, 0, 0.026, 0.14],
		[660, 0.09, 0.024, 0.2],
	],
	land: [
		[880, 0, 0.018, 0.2],
		[1175, 0.04, 0.012, 0.18],
	],
	ui: [[1760, 0, 0.013, 0.14]],
};

/** How each material rings: its overtones as [times the pitch, share of the level, share of the length]. */
const STONE_RING = [[1, 1, 1], [2.71, 0.35, 0.5], [5.2, 0.12, 0.25]];
const GLASS_RING = [[1, 1, 1], [2.76, 0.25, 0.6]];

/** A tiny scrape of stone: soft noise, gone in a few milliseconds. */
function scrape(context: BaseAudioContext, out: AudioNode, time: number, frequency: number, level: number) {
	const length = 0.025;
	const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let index = 0; index < samples.length; index++) samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 2;
	const source = context.createBufferSource();
	const filter = context.createBiquadFilter();
	const gain = context.createGain();
	source.buffer = buffer;
	filter.type = 'bandpass';
	filter.frequency.value = frequency * 2;
	gain.gain.value = level;
	source.connect(filter).connect(gain).connect(out);
	source.start(time);
}

export function playTaps(context: BaseAudioContext, out: AudioNode, time: number, touch: Touch, material: 'stone' | 'glass', level: number) {
	const isStone = material === 'stone';
	const taps = isStone ? STONE_TAPS : GLASS_TAPS;
	const ring = isStone ? STONE_RING : GLASS_RING;
	// Never twice the same: real stones do not hit the same way each time.
	const drift = 0.96 + Math.random() * 0.08;
	for (const [frequency, at, tapLevel, length] of taps[touch]) {
		const start = time + at;
		for (const [times, levelShare, lengthShare] of ring) {
			const oscillator = context.createOscillator();
			const gain = context.createGain();
			const end = start + length * lengthShare;
			oscillator.frequency.value = frequency * times * drift;
			gain.gain.setValueAtTime(0, start);
			gain.gain.linearRampToValueAtTime(tapLevel * levelShare * level, start + 0.002);
			gain.gain.exponentialRampToValueAtTime(0.0001, end + 0.01);
			oscillator.connect(gain).connect(out);
			oscillator.start(start);
			oscillator.stop(end + 0.03);
		}
		if (isStone) scrape(context, out, start, frequency, tapLevel * level * 0.9);
	}
}
