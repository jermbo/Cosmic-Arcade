/** What each moment sounds like. Everything stays in the key of the world, so it fits the music. */
import type { PowerId, RunEvent, WorldId } from '../core/types.ts';
import { SONGS } from './songs.ts';
import type { Synth } from './synth.ts';

const LINKED_SECONDS = 0.5;

export class Cues {
	private readonly synth: Synth;
	private world: WorldId = 'ring';
	private shardStep = 0;
	private lastShardAt = 0;

	constructor(synth: Synth) {
		this.synth = synth;
	}

	setWorld(world: WorldId) {
		this.world = world;
	}

	tap() { this.notes([4], 0.07, 0, 0.35); }
	buy() { this.notes([0, 2, 4, 7], 0.09, 0.07, 0.9); }
	goal() { this.notes([2, 4, 5, 7], 0.1, 0.09, 1.1); }
	count() { this.notes([2], 0.09, 0, 0.3, -12); }

	play(event: RunEvent) {
		const { synth } = this;
		switch (event.type) {
			case 'shard': return this.shard();
			case 'power': return this.power(event.power);
			case 'lane': return synth.air(700, 1500, { level: 0.05, seconds: 0.12 });
			case 'jump': return synth.air(500, 1900, { level: 0.11, seconds: 0.22 });
			case 'slide': return synth.air(1500, 420, { level: 0.13, seconds: 0.4 });
			case 'land': return synth.drum(92, { level: 0.25, seconds: 0.18 });
			case 'ramp': return this.notes([0, 2, 4, 5], 0.08, 0.06, 0.7);
			case 'rail': return this.notes([1, 4], 0.09, 0.05, 0.6, 12);
			case 'flip': return this.notes([5, 4, 2, 4, 5], 0.085, 0.08, 0.9, -12);
			case 'turn': return synth.air(400, 2600, { level: 0.16, seconds: 0.3 });
			case 'close': return this.notes([4, 7], 0.12, 0.055, 0.5, 12);
			case 'zone': return this.notes([0, 4, 7], 0.08, 0.16, 1.8);
			case 'smash': return this.smash();
			case 'unshield': return this.notes([5, 2], 0.09, 0.07, 0.6);
			case 'surgeEnd': return synth.air(2600, 300, { level: 0.14, seconds: 0.6 });
			case 'hit': return this.hit();
			case 'fall': return synth.air(1600, 160, { level: 0.18, seconds: 0.9 });
			case 'over': return this.over();
		}
	}

	private get scale() {
		return SONGS[this.world].scale;
	}

	/** Places in the scale of the world, one after the other. */
	private notes(places: readonly number[], level: number, gap: number, seconds: number, shift = 0) {
		const { now } = this.synth;
		places.forEach((place, index) => this.synth.piano(this.scale[place] + shift, { level, seconds, when: now + index * gap }));
	}

	/** Shards in a row climb the scale. */
	private shard() {
		const { now } = this.synth;
		this.shardStep = now - this.lastShardAt < LINKED_SECONDS ? Math.min(this.shardStep + 1, this.scale.length - 1) : 0;
		this.lastShardAt = now;
		this.synth.piano(this.scale[this.shardStep] + 12, { level: 0.13, seconds: 0.45, bite: 0.5 });
	}

	private power(power: PowerId) {
		this.notes([0, 2, 4, 6, 8], 0.08, 0.05, 0.9);
		if (power === 'surge') this.synth.air(300, 4200, { level: 0.2, seconds: 0.9 });
	}

	private smash() {
		this.synth.drum(150, { level: 0.26, seconds: 0.24 });
		this.synth.air(2400, 700, { level: 0.14, seconds: 0.2 });
	}

	private hit() {
		this.synth.drum(170, { level: 0.55, seconds: 0.4 });
		this.synth.air(900, 200, { level: 0.2, seconds: 0.35 });
	}

	private over() {
		this.synth.drum(120, { level: 0.5, seconds: 0.6 });
		this.notes([4, 2, 1, 0], 0.1, 0.2, 1.6, -12);
	}
}
