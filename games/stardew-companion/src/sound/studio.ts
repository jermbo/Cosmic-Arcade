// The parts that every made sound is built from. A sound is made once, ahead of time, in an OfflineAudioContext.

export const RATE = 44_100;

/** Makes one short sound and brings it to full level, so the levels in cues.ts mean the same for every sound. */
export async function record(seconds: number, build: (studio: OfflineAudioContext) => void): Promise<AudioBuffer> {
	const studio = new OfflineAudioContext(1, Math.ceil(RATE * seconds), RATE);
	build(studio);
	const sound = await studio.startRendering();
	const samples = sound.getChannelData(0);
	let peak = 0;
	for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
	if (peak > 0) for (let at = 0; at < samples.length; at++) samples[at] /= peak;
	return sound;
}

/** A level that comes up in `attack` seconds and dies away. */
export function fade(studio: BaseAudioContext, time: number, level: number, attack: number, length: number): GainNode {
	const gain = studio.createGain();
	gain.gain.setValueAtTime(0, time);
	gain.gain.linearRampToValueAtTime(level, time + attack);
	gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
	return gain;
}

export function tone(studio: BaseAudioContext, type: OscillatorType, frequency: number, time: number, length: number): OscillatorNode {
	const oscillator = studio.createOscillator();
	oscillator.type = type;
	oscillator.frequency.value = frequency;
	oscillator.start(time);
	oscillator.stop(time + length + 0.05);
	return oscillator;
}

export function filter(studio: BaseAudioContext, type: BiquadFilterType, frequency: number, q = 0.5): BiquadFilterNode {
	const node = studio.createBiquadFilter();
	node.type = type;
	node.frequency.value = frequency;
	node.Q.value = q;
	return node;
}

/** The grain of paper and leaves. It always goes through a filter, never straight out. */
export function grain(studio: BaseAudioContext, time: number, length: number): AudioBufferSourceNode {
	const size = Math.ceil(studio.sampleRate * length);
	const buffer = studio.createBuffer(1, size, studio.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let at = 0; at < size; at++) samples[at] = Math.random() * 2 - 1;
	const source = studio.createBufferSource();
	source.buffer = buffer;
	source.start(time);
	return source;
}
