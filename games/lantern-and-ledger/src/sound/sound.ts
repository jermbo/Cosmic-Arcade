/** The door to all sound. The engine starts at the first touch, because browsers ask for that. */
import type { Settings } from '../app/save.ts';
import { CUES, type CueName } from './cues.ts';
import { Music, type MusicMood } from './music.ts';
import { Synth } from './synth.ts';

export interface Sound {
	unlock(): void;
	cue(name: CueName): void;
	setMood(mood: MusicMood): void;
	setLevels(settings: Settings): void;
	/** The music pauses while nobody is there. */
	rest(isResting: boolean): void;
}

export function createSound(settings: Settings): Sound {
	let engine: { synth: Synth; music: Music } | undefined;
	let mood: MusicMood = 'morning';
	let levels = settings;
	let isResting = false;

	const refresh = () => {
		if (!engine) return;
		engine.synth.setLevel('effects', levels.sound);
		engine.synth.setLevel('music', levels.music);
		if (levels.music > 0 && !isResting) engine.music.play(mood);
		else engine.music.stop();
	};
	return {
		unlock() {
			if (engine) return engine.synth.wake();
			const synth = new Synth();
			engine = { synth, music: new Music(synth) };
			refresh();
		},
		cue(name) {
			if (engine && levels.sound > 0) CUES[name](engine.synth);
		},
		setMood(next) {
			mood = next;
			refresh();
		},
		setLevels(next) {
			levels = next;
			refresh();
		},
		rest(next) {
			if (next === isResting) return;
			isResting = next;
			refresh();
		},
	};
}
