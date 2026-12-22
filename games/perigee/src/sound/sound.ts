/** One place for all sound: levels, music, effects and vibration. Silent until the first touch or key. */
import type { RunEvent, WorldId } from '../core/types.ts';
import { Cues } from './cues.ts';
import { Music } from './music.ts';
import { Synth } from './synth.ts';

const BUZZES: Partial<Record<RunEvent['type'], number | number[]>> = {
	hit: 60, smash: 25, close: 12, turn: 10, flip: 20, power: 18, unshield: 40, over: [50, 60, 90],
};

interface Player {
	synth: Synth;
	music: Music;
	cues: Cues;
}

class Sound {
	private player: Player | null = null;
	private levels = { music: 0, effects: 0 };
	private world: WorldId = 'ring';
	private wantsMusic = false;
	vibrates = true;

	/** Browsers allow sound only after a touch or a key. */
	unlock() {
		if (this.player) return;
		const synth = new Synth();
		this.player = { synth, music: new Music(synth), cues: new Cues(synth) };
		this.setLevels(this.levels.music, this.levels.effects);
		this.setWorld(this.world);
	}

	setLevels(music: number, effects: number) {
		this.levels = { music, effects };
		this.player?.synth.setLevel('music', music);
		this.player?.synth.setLevel('effects', effects);
		this.followMusic();
	}

	setWorld(world: WorldId) {
		this.world = world;
		this.player?.cues.setWorld(world);
		this.followMusic();
	}

	setMusic(isPlaying: boolean) {
		this.wantsMusic = isPlaying;
		this.followMusic();
	}

	setMood(fullness: number, rush: number) {
		this.player?.music.setMood(fullness, rush);
	}

	play(event: RunEvent) {
		if (event.type === 'zone') this.player?.music.setZone(event.zone);
		if (this.levels.effects > 0) this.player?.cues.play(event);
		const buzz = BUZZES[event.type];
		if (buzz && this.vibrates) navigator.vibrate?.(buzz);
	}

	cue(name: 'tap' | 'buy' | 'goal' | 'count') {
		if (this.levels.effects > 0) this.player?.cues[name]();
	}

	private followMusic() {
		if (!this.player) return;
		if (this.wantsMusic && this.levels.music > 0) this.player.music.start(this.world);
		else this.player.music.stop();
	}
}

export const sound = new Sound();
