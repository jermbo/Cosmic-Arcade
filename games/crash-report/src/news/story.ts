import type { CarId } from '../config.ts';
import { CONFIG } from '../config.ts';
import { formatMoney } from '../levels/index.ts';
import type { LevelDef } from '../levels/types.ts';
import type { NewsShot } from '../render/camera.ts';
import type { Replay } from '../sim/replay.ts';
import { makeRng } from '../sim/rng.ts';
import type { Sim, SimEvent } from '../sim/sim.ts';
import { HEADLINES, TICKER } from './headlines.ts';
import type { StoryFacts } from './headlines.ts';

/** Turns a run into a news story: which moments to show, and what to write about them. No drawing here. */

export interface Moment {
	/** The frame of the replay at which it happens, and the frames that the show plays. */
	key: number;
	from: number;
	to: number;
	x: number;
	z: number;
	shot: NewsShot;
	/** True when the camera stays with the car of the player. */
	followCar: boolean;
	caption: string;
}

export interface Story {
	level: LevelDef;
	car: CarId;
	replay: Replay;
	headline: string;
	quote: string;
	ticker: string[];
	moments: Moment[];
}

interface Note {
	frame: number;
	x: number;
	z: number;
	/** How much the moment is worth to the show. */
	worth: number;
	label: string;
}

/** Frames of the sim before and after the key frame. */
const LEAD = 34;
const TAIL = 62;

export class Reporter {
	private first: Note | undefined;
	private best: Note | undefined;
	private last: Note | undefined;
	private surprise: Note | undefined;
	private firstWreck = '';

	/** Takes note of an event. `frame` is the frame of the replay that made it. */
	note(event: SimEvent, frame: number): void {
		switch (event.type) {
			case 'firstHit':
				this.first ??= { frame, x: event.x, z: event.z, worth: 1, label: '' };
				break;
			case 'surpriseLands':
				this.surprise = { frame, x: event.x, z: event.z, worth: 1, label: '' };
				break;
			case 'blast': {
				const worth = event.money + event.radius * 100;
				if (!this.best || worth > this.best.worth) this.best = { frame, x: event.x, z: event.z, worth, label: event.label };
				break;
			}
			case 'wreck':
				this.firstWreck ||= event.label;
				this.last = { frame, x: event.x, z: event.z, worth: event.money, label: event.label };
				if (event.bonus && (!this.best || event.money > this.best.worth)) this.best = { ...this.last };
				break;
		}
	}

	/** The story of the run, or nothing when the run has nothing to show. */
	write(sim: Sim, car: CarId, replay: Replay, avoid: string): Story | undefined {
		if (!this.first && !this.best && !this.last) return undefined;
		const counts = sim.facts();
		const facts: StoryFacts = {
			junction: sim.level.name,
			car: CONFIG.cars[car].name,
			money: formatMoney(sim.money),
			wrecks: sim.wrecks,
			chain: sim.bestChain,
			buses: counts.bus,
			tankers: counts.tanker,
			barrels: counts.barrel,
			breakers: counts.breakers,
			height: counts.height,
			surprise: counts.surprise > 0 ? sim.level.surprise.kind : undefined,
			surpriseHits: counts.surpriseHits,
			hopBus: counts.hopBus,
			iceCream: counts.vip > 0,
			first: (this.firstWreck || 'car').toLowerCase(),
			last: (this.last?.label ?? 'car').toLowerCase(),
		};
		const rng = makeRng((replay.seed + replay.frames.length * 31) >>> 0);
		const fill = (text: string): string => text.replace(/\{(\w+)\}/g, (_, key: string) => String(facts[key as keyof StoryFacts] ?? ''));
		const picked = HEADLINES.filter((h) => h.when(facts))
			.map((h) => ({ title: fill(h.title), quote: fill(h.quote), score: h.weight + rng() * 2.2 }))
			.filter((h, _, all) => h.title !== avoid || all.length === 1)
			.sort((a, b) => b.score - a.score)[0];
		const ticker = TICKER.map((text) => ({ text, at: rng() }))
			.sort((a, b) => a.at - b.at)
			.slice(0, 4)
			.map((t) => t.text);
		return { level: sim.level, car, replay, headline: picked.title, quote: picked.quote, ticker, moments: this.moments(facts) };
	}

	private moments(facts: StoryFacts): Moment[] {
		const make = (note: Note, shot: NewsShot, caption: string, followCar = false): Moment => ({ key: note.frame, from: Math.max(0, note.frame - LEAD), to: note.frame + TAIL, x: note.x, z: note.z, shot, caption, followCar });
		const list: Moment[] = [];
		if (this.first) list.push(make(this.first, 'street', `The ${facts.car} meets a ${facts.first}`, true));
		if (this.surprise) list.push(make(this.surprise, 'zoom', 'A viewer sent us this'));
		else if (this.best) list.push(make(this.best, 'zoom', this.best.label === 'Crashbreaker' ? 'Our expert calls this "a boom"' : `${this.best.label}, seen from next door`));
		if (this.last) list.push(make(this.last, 'helicopter', `${facts.wrecks} ${facts.wrecks === 1 ? 'vehicle' : 'vehicles'}. ${facts.money}. Back to you, Connie`));
		// The show only runs forward. A moment that starts inside another one is cut short or left out.
		list.sort((a, b) => a.key - b.key);
		const kept: Moment[] = [];
		for (const moment of list) {
			const before = kept[kept.length - 1];
			if (before) {
				if (moment.key < before.key + 45) continue;
				before.to = Math.min(before.to, moment.key - 20);
				moment.from = Math.max(moment.from, before.to);
			}
			kept.push(moment);
		}
		return kept;
	}
}
