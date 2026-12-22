/** Runs the game: joins the rules, the 3D worlds, the sound and the HUD. */
import { type FrameLoop, frameLoop } from '@arcade/app-life';
import { steerByItself } from '../core/bot.ts';
import { type LessonId, LESSONS, nextLesson } from '../core/coach.ts';
import type { Outfit } from '../core/gear.ts';
import { type GoalState, viewGoal } from '../core/goals.ts';
import { powerStrength } from '../core/powers.ts';
import { act, createParade, createRun, multiplier, stepRun } from '../core/run.ts';
import { SPEED } from '../core/tuning.ts';
import type { Action, EndReason, PowerId, PowerLevels, Run, RunEvent, RunStats, WorldId } from '../core/types.ts';
import { WORLDS } from '../core/worlds.ts';
import { RingWorld } from '../engine/ring/ring-world.ts';
import { type Quality, Stage } from '../engine/stage.ts';
import { TempleWorld } from '../engine/temple/temple-world.ts';
import type { World } from '../engine/world.ts';
import { sound } from '../sound/sound.ts';
import { hud } from './hud.svelte.ts';

/** The longest step of the rules. Each frame is cut into equal steps, so the hero moves exactly as far as the time that passed. */
const STEP = 1 / 100;
const LONGEST_FRAME = 0.05;
/** The world keeps moving for a moment after the run ends, so the player sees what happened. */
const ENDING_SECONDS = 1.35;
const COUNT_SECONDS = 1.8;
const DEMO_HEAD_START = 1.6;
/** Time runs slower while a first lesson is on the screen. */
const LESSON_PACE = 0.62;
const POWER_IDS: readonly PowerId[] = ['magnet', 'shield', 'surge'];
const BUILDERS: Record<WorldId, () => World> = { ring: () => new RingWorld(), temple: () => new TempleWorld() };

/** demo: the bot plays behind the menu. parade: the hero on an empty track. still: one picture. */
export type Mode = 'demo' | 'parade' | 'running' | 'counting' | 'ending' | 'still';

export interface RunSetup {
	levels: PowerLevels;
	learned: readonly LessonId[];
	goals: readonly GoalState[];
}

interface Hooks {
	onOver: (reason: EndReason, stats: RunStats) => void;
	onLearned: (lesson: LessonId) => void;
	/** The first picture is on the screen. */
	onFirstPicture: () => void;
}

export class Session {
	readonly stage: Stage;
	/** With calm on, the menu picture stands still and the camera does not shake. */
	private isCalm = false;
	private readonly hooks: Hooks;
	private readonly loop: FrameLoop;
	private readonly worlds: Partial<Record<WorldId, World>> = {};
	/** Worlds with all shaders ready. */
	private readonly ready = new Set<World>();
	private isPreparing = false;
	private hasDrawn = false;
	private world!: World;
	private worldId: WorldId = 'ring';
	private outfit: Outfit;
	private run!: Run;
	private mode: Mode = 'demo';
	private modeSeconds = 0;
	private pace = 1;
	private learned: LessonId[] = [];
	private teaching: { lesson: LessonId; at: number } | null = null;
	private goals: readonly GoalState[] = [];
	private readonly doneGoals = new Set<string>();

	constructor(canvas: HTMLCanvasElement, outfit: Outfit, hooks: Hooks) {
		this.stage = new Stage(canvas);
		this.outfit = outfit;
		this.hooks = hooks;
		this.loop = frameLoop((seconds) => this.frame(seconds), { wakeOnInput: false });
	}

	// --- What the menus ask for -------------------------------------------------------

	/** The bot runs behind the menu. */
	showDemo(world: WorldId) {
		const run = createRun(world, 3 + Math.floor(Math.random() * 900));
		// Start a little later, so the first picture already shows things on the track.
		for (let time = 0; time < DEMO_HEAD_START; time += STEP) {
			steerByItself(run);
			stepRun(run, STEP);
		}
		run.events = [];
		this.enter(world, run, 'demo');
		this.stage.setView('title');
	}

	/** The hero on an empty track, for the locker. */
	showParade(world: WorldId) {
		if (this.mode === 'parade' && this.worldId === world) return;
		this.enter(world, createParade(world), 'parade');
		this.stage.setView('locker');
	}

	start(world: WorldId, { levels, learned, goals }: RunSetup) {
		this.learned = [...learned];
		this.goals = goals;
		this.doneGoals.clear();
		this.enter(world, createRun(world, Math.floor(Math.random() * 1e9), levels), 'running');
		this.stage.setView('chase');
		hud.reset();
		hud.showBanner(WORLDS[world].zones[0]);
	}

	/** Returns false when there is nothing to pause. */
	pause(): boolean {
		if (this.mode !== 'running' && this.mode !== 'counting') return false;
		hud.count = 0;
		this.setMode('still');
		return true;
	}

	resume() {
		this.setMode('counting');
	}

	wear(outfit: Outfit) {
		this.outfit = outfit;
		this.world?.wear(outfit);
		this.loop.wake();
	}

	setCalm(isCalm: boolean) {
		this.isCalm = isCalm;
		this.stage.allowsShake = !isCalm;
		this.loop.wake();
	}

	setQuality(quality: Quality) {
		this.stage.setQuality(quality);
		this.loop.wake();
	}

	fit() {
		this.stage.fit();
		this.loop.wake();
	}

	/** The numbers of the run so far. */
	get stats(): RunStats {
		return this.run.stats;
	}

	/** Returns true when the action was for the runner. */
	act(action: Action): boolean {
		if (this.mode !== 'running') return false;
		act(this.run, action);
		return true;
	}

	/** Builds the other world too, before the first picture. Later it would make the game stutter. */
	async prepare(world: WorldId) {
		this.isPreparing = true;
		try {
			await this.warmUp(this.worldOf(world));
		} finally {
			this.isPreparing = false;
			this.loop.wake();
		}
	}

	/** Moves the demo ahead at once. For screenshots and checks. */
	skip(seconds: number, change: Partial<Run> = {}) {
		for (let time = 0; time < seconds; time += 1 / 60) this.advance(1 / 60);
		Object.assign(this.run, change);
		this.advance(1 / 60);
		this.stage.draw();
		return this.run;
	}

	// --- Inside -------------------------------------------------------------------------

	private enter(id: WorldId, run: Run, mode: Mode) {
		this.worldId = id;
		this.world = this.worldOf(id);
		this.world.reset();
		this.world.wear(this.outfit);
		this.stage.show(this.world);
		this.run = run;
		this.teaching = null;
		this.pace = 1;
		sound.setWorld(id);
		this.setMode(mode);
		// One quiet step puts everything in place before the first picture.
		this.world.update(run, STEP);
		this.stage.follow(run, 1);
		void this.warmUp(this.world);
	}

	private async warmUp(world: World) {
		if (this.ready.has(world)) return;
		await this.stage.warmUp(world);
		this.ready.add(world);
		this.loop.wake();
	}

	private worldOf(id: WorldId): World {
		return (this.worlds[id] ??= BUILDERS[id]());
	}

	private setMode(mode: Mode) {
		this.mode = mode;
		this.modeSeconds = 0;
		sound.setMusic(mode !== 'still');
		if (mode !== 'running') sound.setMood(0, 0);
		this.loop.wake();
	}

	private frame(seconds: number): number {
		// The last picture stays until the shaders of a new world are ready.
		if (!this.run || this.isPreparing || !this.ready.has(this.world)) return 0;
		this.modeSeconds += seconds;
		if (this.mode === 'counting') this.countDown();
		if (this.isMoving) this.advance(Math.min(LONGEST_FRAME, seconds));
		this.stage.draw();
		if (!this.hasDrawn) this.hooks.onFirstPicture();
		this.hasDrawn = true;
		if (this.isMoving) this.stage.watchSpeed(seconds);
		if (this.mode === 'ending' && this.modeSeconds > ENDING_SECONDS) this.closeRun();
		return this.isMoving || this.mode === 'counting' ? Infinity : 0;
	}

	private get isMoving() {
		if (this.mode === 'demo' || this.mode === 'parade') return !this.isCalm;
		return this.mode === 'running' || this.mode === 'ending';
	}

	private countDown() {
		const left = COUNT_SECONDS - this.modeSeconds;
		const count = Math.ceil((left / COUNT_SECONDS) * 3);
		if (count > 0 && count !== hud.count) sound.cue('count');
		hud.count = Math.max(0, count);
		if (left <= 0) this.setMode('running');
	}

	private advance(seconds: number) {
		const isPlayed = this.mode === 'running';
		const time = seconds * (isPlayed ? this.ease(this.teach(), seconds) : 1);
		const steps = Math.ceil(time / STEP);
		for (let step = 0; step < steps; step++) {
			if (this.mode === 'demo') steerByItself(this.run);
			stepRun(this.run, time / steps);
		}
		for (const event of this.run.events.splice(0)) this.react(event);
		this.world.update(this.run, seconds);
		this.stage.follow(this.run, seconds);
		if (isPlayed) this.showNumbers();
	}

	/** Slows down and speeds up softly, so a lesson does not jerk the picture. */
	private ease(pace: number, seconds: number): number {
		this.pace += (pace - this.pace) * (1 - Math.exp(-7 * seconds));
		return this.pace;
	}

	private react(event: RunEvent) {
		this.world.react(event, this.run);
		if (this.mode === 'demo' && event.type === 'over') return this.showDemo(this.worldId);
		if (this.mode !== 'running') return;
		sound.play(event);
		if (event.type === 'hit') this.stage.jolt(0.7);
		if (event.type === 'smash') this.stage.jolt(0.22);
		if (event.type === 'close') hud.pop(`Close call +${event.points}`, 'close');
		if (event.type === 'zone') hud.showBanner(WORLDS[this.worldId].zones[event.zone]);
		if (event.type === 'over') this.endRun(event.reason);
	}

	private endRun(reason: EndReason) {
		if (reason === 'wall') this.stage.jolt(1);
		hud.lesson = '';
		this.setMode('ending');
	}

	private closeRun() {
		this.setMode('still');
		this.hooks.onOver(this.run.endReason ?? 'caught', this.run.stats);
	}

	/** Shows a lesson when a new kind of thing comes up. Returns how fast time runs. */
	private teach(): number {
		const wasTeaching = this.teaching;
		if (wasTeaching && this.run.at > wasTeaching.at) this.finishLesson(wasTeaching.lesson);
		// Changing lanes in time also ends the lesson: then nothing is in the way anymore.
		this.teaching = nextLesson(this.run, this.learned);
		if (wasTeaching && !this.teaching && wasTeaching.lesson === 'lane') this.finishLesson('lane');
		const { teaching } = this;
		const text = teaching ? LESSONS[teaching.lesson][hasTouch() ? 'touch' : 'keys'] : '';
		if (hud.lesson !== text) hud.lesson = text;
		return teaching ? LESSON_PACE : 1;
	}

	private finishLesson(lesson: LessonId) {
		if (this.learned.includes(lesson)) return;
		this.learned.push(lesson);
		this.hooks.onLearned(lesson);
	}

	private showNumbers() {
		const { run } = this;
		const { stats } = run;
		hud.score = Math.floor(stats.score);
		hud.meters = Math.floor(stats.distance);
		hud.shards = stats.shards;
		hud.danger = Math.round(Math.min(1, run.danger) * 200) / 200;
		hud.times = multiplier(run);
		this.showPowers();
		this.checkGoals();
		const rush = Math.min(1, (run.speed - SPEED.start) / (SPEED.top - SPEED.start));
		sound.setMood(0.34 + rush * 0.25 + (hud.times - 1) * 0.22, rush);
	}

	private showPowers() {
		const { powers, levels } = this.run;
		const active = POWER_IDS.filter((id) => powers[id] > 0);
		if (!active.length && !hud.powers.length) return;
		hud.powers = active.map((id) => ({ id, share: Math.min(1, powers[id] / powerStrength(id, levels[id])) }));
	}

	private checkGoals() {
		for (const goal of this.goals) {
			if (this.doneGoals.has(goal.id)) continue;
			const view = viewGoal(goal, this.run.stats);
			if (!view.isDone) continue;
			this.doneGoals.add(goal.id);
			sound.cue('goal');
			hud.pop(`Goal done: ${view.text}`, 'goal');
		}
	}
}

const hasTouch = () => matchMedia('(pointer: coarse)').matches;
