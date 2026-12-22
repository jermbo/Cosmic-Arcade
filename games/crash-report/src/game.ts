import * as THREE from 'three';
import { Sound } from './audio.ts';
import { onLife } from '@arcade/app-life';
import { CONFIG } from './config.ts';
import type { CarId } from './config.ts';
import { Input } from './input.ts';
import { dailyPick, dailyRecord, dayText, liveStreak, share, shareText, today } from './daily.ts';
import type { DailyPick } from './daily.ts';
import { formatMoney, goalDone, jobDone, LEVELS, TOPPERS } from './levels/index.ts';
import type { RunStats } from './levels/index.ts';
import type { LevelDef, TopperId } from './levels/types.ts';
import { NewsDesk } from './news/desk.ts';
import { Reporter } from './news/story.ts';
import type { Moment, Story } from './news/story.ts';
import { CameraRig } from './render/camera.ts';
import { Fx } from './render/fx.ts';
import { View } from './render/view.ts';
import { clearSave, levelSave, loadSave, storeSave } from './save.ts';
import type { SaveData } from './save.ts';
import { newReplay, packReplay, quantize, readFrame, record, replayVersion, unpackReplay } from './sim/replay.ts';
import type { Replay } from './sim/replay.ts';
import { Sim } from './sim/sim.ts';
import { surpriseWalls } from './sim/surprise.ts';
import { newSeed } from './sim/traffic.ts';
import type { SimEvent, StepInput } from './sim/sim.ts';
import { Ui } from './ui.ts';
import type { ResultsData, ScreenId } from './ui.ts';

/** Joins the parts: it runs the loop, feeds the sim, and turns what happens into pictures and sound. */

type Mode = 'menu' | 'run' | 'replay' | 'news';

/** The show that plays now. `stage` is what is on the screen. */
interface Show {
	story: Story;
	stage: 'studio' | 'cover' | 'shot' | 'over';
	/** The moment that plays now or comes next. */
	index: number;
	/** Real seconds in this stage. */
	age: number;
	/** Aim steps that the sim still has to run, with no picture. */
	aimLeft: number;
}

const DEBRIS_TONES = [0xe9c46a, 0x2a9d8f, 0xe76f51, 0xf4f1de, 0x8ecae6, 0x9aa0aa];

export class Game {
	private view: View;
	private fx: Fx;
	private rig: CameraRig;
	private sound = new Sound();
	private input: Input;
	private ui: Ui;
	private save: SaveData;

	private mode: Mode = 'menu';
	private sim!: Sim;
	private levelIndex = 0;
	private level: LevelDef = LEVELS[0];
	private recording: Replay | undefined;
	private playback: Replay | undefined;
	private playbackFrame = 0;

	/** Set while the player plays the daily crash. */
	private daily: DailyPick | undefined;
	private reporter = new Reporter();
	private desk: NewsDesk;
	private story: Story | undefined;
	private results: ResultsData | undefined;
	/** So that two runs in a row do not get the same headline. */
	private lastHeadline = '';
	private show: Show | undefined;
	/** Seconds that the camera still looks at the surprise, and where that is. */
	private surpriseLook = 0;

	private paused = false;
	private last = 0;
	private acc = 0;
	/** Real milliseconds that the sim has not heard of yet. */
	private realMs = 0;
	private timeScale = 1;
	private hitPause = 0;
	private hitPauseCooldown = 0;
	private impactTimer = 0;
	private blastSlow = 0;
	private endTimer = -1;
	private resultsShown = false;
	private aim = 0;
	/** True while the arrow follows the mouse. The keys take over when they are used. */
	private aimByMouse = false;
	private wantLaunch = false;
	private wantBreaker = false;
	private wantPower = false;
	private carShown: CarId = 'boomer';
	private topperShown: TopperId | undefined;
	private pictures: Partial<Record<CarId, string>> = {};
	private pulse = 0;
	private tickTimer = 0;
	private stepInput: StepInput = { aim: 0, launch: false, steer: 0, nx: 0, nz: 0, breaker: false, power: false, realMs: 0 };
	private smokeTimers: number[] = [];
	private burnLeft: number[] = [];

	private car = new THREE.Vector3();
	private hotspot = new THREE.Vector3();
	private focus = new THREE.Vector3();
	private spread = 0;
	private hits = 0;
	private right = new THREE.Vector3();
	private forward = new THREE.Vector3();
	private scratch = new THREE.Vector3();

	constructor(canvas: HTMLCanvasElement) {
		this.save = loadSave();
		this.view = new View(canvas);
		this.fx = new Fx(this.view.scene);
		this.rig = new CameraRig(this.view.camera);
		this.input = new Input(canvas);
		this.input.onFirstInput = () => this.sound.unlock();
		window.addEventListener('pointerdown', () => this.sound.unlock());

		this.desk = new NewsDesk(() => this.endNews());
		this.ui = new Ui(
			{
				play: (index) => this.startRun(index),
				watch: (index) => this.startReplay(index),
				continueGame: () => this.startRun(this.nextToPlay()),
				retry: () => this.again(),
				reroll: () => this.reroll(),
				openGarage: () => this.openGarage(),
				pickCar: (car) => this.pickCar(car),
				buyCar: (car) => this.buyCar(car),
				setTestMode: (on) => {
					this.save.testMode = on;
					storeSave(this.save);
					this.showCars();
				},
				pickTopper: (topper) => {
					this.save.topper = topper;
					this.pictures = {};
					storeSave(this.save);
					this.showCars();
				},
				openDaily: () => this.openDaily(),
				playDaily: () => {
					const pick = dailyPick();
					this.startRun(pick.levelIndex, pick);
				},
				shareDaily: () => {
					const pick = this.daily ?? dailyPick();
					return share(shareText(pick, dailyRecord(this.save.daily, pick.day)));
				},
				watchNews: () => this.startNews(),
				closeGarage: (back) => this.closeGarage(back),
				power: () => {
					this.wantPower = true;
				},
				next: () => this.startRun(Math.min(LEVELS.length - 1, this.levelIndex + 1)),
				resume: () => this.setPaused(false),
				pause: () => this.setPaused(true),
				toTitle: () => this.toMenu('title'),
				toSelect: () => (this.daily ? this.openDaily() : this.toMenu('select')),
				launch: () => {
					this.wantLaunch = true;
				},
				breaker: () => {
					this.wantBreaker = true;
				},
				settingsChanged: () => this.applySettings(true),
				eraseSave: () => {
					this.save = clearSave();
					this.ui.setSave(this.save);
					this.applySettings(false);
					this.toMenu('title');
				},
				tutorialClosed: () => {
					if (this.mode !== 'run') return;
					this.save.tutorialDone = true;
					storeSave(this.save);
				},
				sound: (kind) => this.sound.ui(kind),
			},
			this.save,
		);

		this.applySettings(false);
		window.addEventListener('resize', () => this.resize());
		// In the background: pause a run, stop the sound and music (menus too).
		onLife((asleep) => {
			if (asleep) {
				if (this.mode !== 'menu' && this.ui.screen === 'none') this.setPaused(true);
				this.sound.sleep();
			} else {
				this.sound.wake();
				this.last = performance.now();
			}
		});
		this.resize();
		this.loadLevel(this.nextToPlay());
		this.toMenu('title');
	}

	start(): void {
		this.last = performance.now();
		const loop = (now: number): void => {
			this.frame(now);
			requestAnimationFrame(loop);
		};
		requestAnimationFrame(loop);
	}

	// --- Moving between the menu, a run and a replay ---

	private unlocked(): number {
		let count = 1;
		for (const level of LEVELS) {
			if (!this.save.levels[level.id]?.goals.some(Boolean)) break;
			count++;
		}
		return Math.min(LEVELS.length, count);
	}

	private nextToPlay(): number {
		return this.unlocked() - 1;
	}

	// --- The garage ---

	private canDrive(car: CarId): boolean {
		return this.save.testMode || this.save.owned.includes(car);
	}

	private currentCar(): CarId {
		return this.canDrive(this.save.car) ? this.save.car : 'boomer';
	}

	/** The topper on the roof. It must be won: an erased save takes it off. */
	private topper(): TopperId | undefined {
		const level = LEVELS.find((l) => l.topper === this.save.topper);
		const done = level && level.jobs.every((_, i) => this.save.levels[level.id]?.jobs?.[i]);
		return done ? level.topper : undefined;
	}

	// --- The daily crash ---

	private openDaily(): void {
		this.toMenu('title');
		const pick = dailyPick();
		const record = this.save.daily?.day === pick.day ? this.save.daily : undefined;
		this.pictures[pick.car] ??= this.view.snapshot(pick.car, this.topper());
		this.ui.openDaily({
			day: dayText(pick.day),
			junction: LEVELS[pick.levelIndex].name,
			car: CONFIG.cars[pick.car].name,
			picture: this.pictures[pick.car] ?? '',
			streak: liveStreak(this.save.daily, pick.day),
			best: record?.best ?? 0,
			tries: record?.tries ?? 0,
			headline: record?.headline ?? '',
		});
	}

	private openGarage(): void {
		this.showCars();
		this.ui.openGarage();
	}

	private showCars(): void {
		const ids = Object.keys(CONFIG.cars) as CarId[];
		for (const id of ids) this.pictures[id] ??= this.view.snapshot(id, this.topper());
		this.ui.buildGarage(
			ids.map((id) => ({
				id,
				spec: CONFIG.cars[id],
				picture: this.pictures[id] ?? '',
				owned: this.save.owned.includes(id),
				open: this.canDrive(id),
				picked: this.currentCar() === id,
			})),
			this.save.bank,
			this.save.testMode,
		);
	}

	private pickCar(car: CarId): void {
		if (!this.canDrive(car)) return;
		this.save.car = car;
		storeSave(this.save);
		this.showCars();
	}

	private buyCar(car: CarId): void {
		const price = CONFIG.cars[car].price;
		if (this.save.owned.includes(car) || this.save.bank < price) return;
		this.save.bank -= price;
		this.save.owned.push(car);
		this.sound.fanfare(3);
		this.pickCar(car);
	}

	/** Leaves the garage. A run that waits for its launch starts again with the new car and the same traffic. */
	private closeGarage(back: ScreenId): void {
		this.last = performance.now();
		if (back === 'none' && this.mode === 'run' && (this.carShown !== this.currentCar() || this.topperShown !== this.topper())) this.startRun(this.levelIndex);
		else this.ui.show(back);
	}

	/** The roll of the traffic that a junction has now. The first visit makes one. */
	private seedOf(index: number): number {
		const level = LEVELS[index];
		const data = levelSave(this.save, level.id, level.goals.length);
		if (data.seed === undefined) {
			data.seed = newSeed();
			storeSave(this.save);
		}
		return data.seed;
	}

	/** Starts the junction again with other traffic. */
	private reroll(): void {
		const data = levelSave(this.save, this.level.id, this.level.goals.length);
		data.seed = newSeed();
		data.seedBest = 0;
		storeSave(this.save);
		this.startRun(this.levelIndex);
		this.ui.flash('New traffic');
	}

	private loadLevel(index: number, seed = this.seedOf(index), car = this.currentCar()): void {
		if (this.sim) this.sim.free();
		this.levelIndex = index;
		this.level = LEVELS[index];
		this.sim = new Sim(this.level, seed, car);
		this.carShown = car;
		this.topperShown = this.topper();
		this.view.loadLevel(this.level, this.sim, car, this.topperShown);
		this.fx.clear();
		this.rig.cut();
		this.rig.setBuildings([...this.level.buildings, ...surpriseWalls(this.level.surprise)]);
		this.smokeTimers = this.sim.entities.map(() => 0);
		this.burnLeft = this.sim.entities.map(() => 0);
		this.acc = 0;
		this.realMs = 0;
		this.timeScale = 1;
		this.hitPause = 0;
		this.impactTimer = 0;
		this.blastSlow = 0;
		this.surpriseLook = 0;
		this.endTimer = -1;
		this.resultsShown = false;
		this.aim = 0;
		this.aimByMouse = false;
		this.input.mouseMoved = 0;
		this.input.touchAim = 0;
		this.wantLaunch = false;
		this.wantBreaker = false;
		this.wantPower = false;
		this.recording = undefined;
		this.playback = undefined;
		this.playbackFrame = 0;
		this.spread = 0;
		this.hits = 0;
		this.hotspot.set(0, 0, 0);
		this.focus.set(0, 0, 0);
		this.paused = false;
	}

	private toMenu(screen: 'title' | 'select'): void {
		if (this.mode !== 'menu') {
			this.loadLevel(this.levelIndex);
			this.mode = 'menu';
		}
		this.daily = undefined;
		this.paused = false;
		this.rig.setMode('menu');
		this.ui.setHud(false);
		if (screen === 'select') this.ui.buildSelect(this.unlocked());
		const played = this.save.daily?.day === today();
		this.ui.setDailyNote(played ? `Best today: ${formatMoney(this.save.daily?.best ?? 0)}` : 'New today');
		this.ui.show(screen);
		this.sound.setMusic('menu');
		this.sound.engine(false, 0);
	}

	/** Starts the same junction with the same traffic again. */
	private again(): void {
		this.startRun(this.levelIndex, this.daily);
	}

	private startRun(index: number, daily?: DailyPick): void {
		this.closeShow();
		this.daily = daily;
		const seed = daily?.seed ?? this.seedOf(index);
		this.loadLevel(index, seed, daily?.car ?? this.currentCar());
		this.mode = 'run';
		this.recording = newReplay(this.level, seed, this.carShown);
		this.reporter = new Reporter();
		this.story = undefined;
		this.rig.setMode('aim');
		this.rig.cut();
		this.ui.setHud(true, this.level, false, daily !== undefined);
		this.ui.show('none');
		this.sound.setMusic('menu');
		this.sound.engine(false, 0);
		if (!this.save.tutorialDone) {
			this.ui.setDevice(this.input.device);
			this.ui.openTutorial();
		}
	}

	private startReplay(index: number): void {
		const saved = this.save.levels[LEVELS[index].id]?.replay;
		if (!saved || saved.version !== replayVersion(LEVELS[index])) {
			this.startRun(index);
			return;
		}
		this.loadLevel(index, saved.seed, saved.car);
		this.mode = 'replay';
		this.playback = unpackReplay(saved);
		// Run the aim phase at once, with no picture, so the traffic is where it was.
		const input = this.stepInput;
		input.aim = this.playback.aim / 100;
		input.launch = false;
		input.steer = 0;
		input.nx = 0;
		input.nz = 0;
		input.breaker = false;
		input.power = false;
		for (let i = 0; i < this.playback.aimSteps; i++) this.sim.step(input);
		this.sim.events.length = 0;
		this.aim = this.playback.aim / 100;
		this.view.sync(1);
		this.rig.setMode('aim');
		this.rig.cut();
		this.ui.setHud(true, this.level, true);
		this.ui.show('none');
		this.sound.setMusic('menu');
	}

	// --- The Evening News ---

	/** Plays the story of the last run, and then shows the results. */
	private startNews(): void {
		const story = this.story;
		if (!story) return this.endNews();
		const { replay } = story;
		this.loadLevel(this.levelIndex, replay.seed, replay.car);
		this.resultsShown = true;
		this.mode = 'news';
		this.playback = replay;
		this.show = { story, stage: 'studio', index: 0, age: 0, aimLeft: replay.aimSteps };
		this.ui.setHud(false);
		this.ui.show('none');
		this.desk.open(story);
		this.sound.engine(false, 0);
		this.sound.setSlow(1);
		this.sound.setMusic('off');
		this.sound.newsTune();
	}

	private endNews(): void {
		if (this.mode === 'news' && this.show?.stage === 'over') return;
		this.closeShow();
		this.sound.setMusic('menu');
		this.sound.setSlow(1);
		if (this.results) this.ui.showResults(this.results);
	}

	/** Takes the news off the screen. The last picture stays behind the results. */
	private closeShow(): void {
		if (!this.show) return;
		this.show.stage = 'over';
		this.desk.close();
	}

	private playNews(dt: number): void {
		const show = this.show;
		if (!show || show.stage === 'over') return;
		const before = show.age;
		show.age += dt;
		const { moments } = show.story;
		const moment = moments[show.index];
		const times = CONFIG.news;
		if (show.stage === 'studio') {
			if (before < times.voiceAt && show.age >= times.voiceAt) this.sound.mumble(show.story.headline);
			if (this.rewindTo(moment.from) && show.age >= times.studio) this.setStage('cover');
		} else if (show.stage === 'cover') {
			// The stripes hide the picture, so the sim can run ahead to the next moment.
			if (show.age < times.cover) return;
			if (this.rewindTo(moment.from)) this.cutTo(moment);
		} else if (this.playShot(moment, dt)) {
			show.index++;
			if (show.index < moments.length) this.setStage('cover');
			else this.endNews();
		}
	}

	private setStage(stage: 'cover'): void {
		if (!this.show) return;
		this.show.stage = stage;
		this.show.age = 0;
		this.desk.cover();
		this.sound.newsWipe();
	}

	/** Runs the sim with no picture up to a frame, a few milliseconds at a time. Returns true when it is there. */
	private rewindTo(frame: number): boolean {
		const show = this.show;
		if (!show || !this.playback) return true;
		const start = performance.now();
		const input = this.stepInput;
		while (performance.now() - start < CONFIG.news.workMs) {
			if (show.aimLeft > 0) {
				Object.assign(input, { aim: this.playback.aim / 100, launch: false, steer: 0, nx: 0, nz: 0, breaker: false, power: false, realMs: 0 });
				this.sim.step(input);
				show.aimLeft--;
			} else if (this.playbackFrame < frame && this.sim.phase !== 'done') {
				this.stepReplay();
			} else {
				this.sim.events.length = 0;
				return true;
			}
			this.sim.events.length = 0;
		}
		return false;
	}

	private cutTo(moment: Moment): void {
		if (!this.show) return;
		this.show.stage = 'shot';
		this.show.age = 0;
		this.acc = 0;
		this.fx.clear();
		this.smokeTimers.fill(0);
		this.newsFocus(moment, 1);
		this.rig.cutToNews(moment.shot, this.focus);
		this.desk.show(moment);
		this.sound.mumble(moment.caption);
	}

	/** Plays one moment, slow around its key frame. Returns true at its end. */
	private playShot(moment: Moment, dt: number): boolean {
		const times = CONFIG.news;
		const off = this.playbackFrame - moment.key;
		const target = off > -times.slowBefore && off < times.slowAfter ? times.slow : times.pace;
		this.timeScale += (target - this.timeScale) * Math.min(1, dt * 14);
		this.sound.setSlow(this.timeScale);
		this.acc += dt * this.timeScale;
		while (this.acc >= CONFIG.physics.step) {
			this.acc -= CONFIG.physics.step;
			this.stepReplay();
			for (const event of this.sim.events) this.newsEvent(event);
			this.sim.events.length = 0;
		}
		this.emitWreckFx(dt * this.timeScale);
		this.fx.update(dt * this.timeScale);
		this.newsFocus(moment, 1 - Math.exp(-5 * dt));
		return this.playbackFrame >= moment.to || (this.show?.age ?? 0) > times.longest;
	}

	private newsFocus(moment: Moment, blend: number): void {
		const p = this.sim.player.pos;
		if (moment.followCar) this.scratch.set(p[0], 1, p[2]);
		else this.scratch.set(moment.x, 1, moment.z);
		this.focus.lerp(this.scratch, blend);
	}

	/** Sparks, fire and sound only: no money and no banners on television. */
	private newsEvent(event: SimEvent): void {
		if (event.type === 'wreck') {
			this.fx.debris(event.x, event.y, event.z, event.bonus ? 16 : 9, 8, DEBRIS_TONES[event.id % DEBRIS_TONES.length]);
			this.fx.sparks(event.x, event.y, event.z, 14, 11);
			this.sound.impact(event.bonus ? 0.9 : 0.6);
			this.rig.addShake(0.15);
		} else if (event.type === 'impact') {
			const power = Math.min(1, event.force / 900);
			this.fx.sparks(event.x, event.y, event.z, Math.round(4 + power * 16), 6 + power * 12);
			this.sound.impact(power * 0.8);
		} else if (event.type === 'blast') {
			this.drawBlast(event);
			this.rig.addShake(0.4);
		}
	}

	private drawBlast(event: Extract<SimEvent, { type: 'blast' }>): void {
		this.fx.blast(event.x, event.y, event.z, event.radius);
		if (event.source === 'firework') {
			for (const tone of [0xff5a9d, 0x5ef0ff, 0xffd23f, 0x4dff88]) this.fx.sparks(event.x, event.y + 1.5, event.z, 16, 19, tone);
		}
		this.sound.blast(event.radius / 14);
	}

	private setPaused(paused: boolean): void {
		if (this.mode === 'menu' || this.mode === 'news') return;
		if (paused && (this.ui.screen !== 'none' || this.resultsShown)) return;
		this.paused = paused;
		this.ui.show(paused ? 'pause' : 'none');
		if (paused) this.sound.engine(false, 0);
		this.last = performance.now();
	}

	private applySettings(store: boolean): void {
		const s = this.save.settings;
		this.sound.setVolumes(s.master, s.sfx, s.music);
		this.rig.shakeScale = s.shake;
		if (store) storeSave(this.save);
	}

	private resize(): void {
		const width = window.innerWidth;
		const height = window.innerHeight;
		this.view.resize(width, height);
		const phone = window.matchMedia('(pointer: coarse)').matches && height > width && width < 700;
		const rotate = document.getElementById('rotate');
		if (rotate) rotate.hidden = !phone;
		if (phone) this.setPaused(true);
	}

	// --- One frame ---

	private frame(now: number): void {
		const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000));
		this.last = now;
		this.pulse += dt;
		this.input.update(dt);
		this.input.menuOpen = this.ui.screen !== 'none';
		this.ui.setDevice(this.input.device);
		this.readMenuInput();

		const frozen = this.paused || this.ui.screen === 'tutorial' || this.ui.screen === 'pause' || (this.ui.screen === 'garage' && this.mode !== 'menu') || (this.ui.screen === 'settings' && this.mode !== 'menu');
		if (!frozen && this.mode === 'news') this.playNews(dt);
		else if (!frozen) this.advance(dt);

		this.view.setLights(this.sim);
		this.view.sync(this.acc / CONFIG.physics.step);
		const mesh = this.view.meshOf(this.sim.player);
		this.car.copy(mesh.position);
		// In the aim phase the body does not turn, so the view turns the car to the aim.
		if (this.sim.phase === 'aim' && (this.mode === 'run' || this.mode === 'replay')) mesh.rotation.set(0, ((this.level.launch.heading + this.aim) * Math.PI) / 180, 0);
		this.updateCamera(dt);
		const playing = this.mode === 'run' || this.mode === 'replay';
		this.view.updateSurprise(playing && this.sim.phase !== 'done', this.pulse);
		this.view.setAim(playing && this.sim.phase === 'aim', this.car.x, this.car.z, this.level.launch.heading + this.aim, this.pulse);
		const hopping = playing && this.sim.car.power === 'hop' && this.sim.powerReady();
		this.view.setMarker(hopping ? this.sim.hopTarget() : undefined, this.pulse);
		const tracked = playing && this.sim.phase === 'crash';
		this.view.setRing(tracked ? this.sim.player : undefined, this.pulse);
		if (playing && !this.resultsShown) this.updateHud(dt);
		this.trackPlayer(tracked);
		this.view.render();
		this.input.endFrame();
	}

	private readMenuInput(): void {
		const input = this.input;
		if (this.ui.screen !== 'none') {
			for (const direction of ['up', 'down', 'left', 'right'] as const) {
				if (input.take(direction)) this.ui.move(direction);
			}
			if (input.device === 'gamepad' && input.take('confirm')) this.ui.confirm();
			if (input.take('back')) this.ui.back();
			if (this.ui.screen === 'results' && input.take('retry')) this.again();
			else if (this.ui.screen === 'results' && !this.daily && input.take('reroll')) this.reroll();
			return;
		}
		if (this.mode === 'menu') return;
		if (this.mode === 'news') {
			if (input.take('retry')) this.again();
			else if (input.take('action') || input.take('confirm') || input.take('pause') || input.take('back')) this.endNews();
			return;
		}
		if (input.take('pause')) {
			if (this.mode === 'replay') this.toMenu('select');
			else this.setPaused(true);
			return;
		}
		if (input.take('retry')) {
			this.sound.ui('select');
			this.again();
			return;
		}
		if (this.mode === 'run' && !this.daily && this.sim.phase === 'aim' && input.take('garage')) {
			this.sound.ui('select');
			this.openGarage();
			return;
		}
		// One button of the gamepad is new traffic before the launch and the power after it.
		if (this.sim.phase !== 'aim' && input.device === 'gamepad' && input.take('reroll')) input.push('power');
		if (this.mode === 'run' && !this.daily && input.take('reroll')) {
			this.sound.ui('select');
			this.reroll();
			return;
		}
		const action = input.take('action');
		const click = input.take('confirm');
		if (this.mode !== 'run') return;
		if (this.sim.phase === 'aim' && (action || click)) this.wantLaunch = true;
		if (this.sim.phase === 'crash' && action) this.wantBreaker = true;
		// There is no Crashbreaker on the drive in, so its button is the power too.
		const power = input.take('power');
		if ((this.sim.phase === 'approach' && (power || action)) || (this.sim.phase === 'crash' && power)) this.wantPower = true;
	}

	private advance(dt: number): void {
		const feel = CONFIG.feel;
		this.realMs += dt * 1000;
		this.hitPauseCooldown -= dt;
		if (this.hitPause > 0) {
			this.hitPause -= dt;
			return;
		}

		let target = 1;
		if (this.impactTimer > 0) {
			this.impactTimer -= dt;
			target = feel.impactTimeScale;
			if (this.impactTimer <= 0 && this.rig.mode === 'impact') this.rig.setMode('crash');
		}
		if (this.blastSlow > 0) {
			this.blastSlow -= dt;
			target = Math.min(target, feel.blastTimeScale);
		}
		if (this.sim.aftertouchActive) target = Math.min(target, CONFIG.aftertouch.timeScale);
		if (this.sim.phase === 'done') target = Math.min(target, 0.55);
		this.timeScale += (target - this.timeScale) * Math.min(1, dt * (target < this.timeScale ? 18 : 6));
		this.sound.setSlow(this.timeScale);

		const step = CONFIG.physics.step;
		this.acc += dt * this.timeScale;
		let steps = 0;
		while (this.acc >= step) {
			if (steps >= CONFIG.physics.maxStepsPerFrame) {
				this.acc = 0;
				break;
			}
			this.stepOnce();
			this.acc -= step;
			steps++;
			if (this.hitPause > 0) break;
		}

		const simDt = dt * this.timeScale;
		this.emitWreckFx(simDt);
		this.fx.update(simDt);

		const player = this.sim.player;
		this.sound.engine(this.sim.phase === 'approach', Math.min(1, player.speedBefore / this.level.launch.speed));

		if (this.sim.settleLeft >= 0 && this.mode === 'run') {
			this.tickTimer -= dt;
			if (this.tickTimer <= 0) {
				this.tickTimer = 0.5;
				this.sound.tick();
			}
		}
		if (this.endTimer >= 0 && !this.resultsShown) {
			this.endTimer -= dt;
			if (this.endTimer < 0) this.finishRun();
		}
	}

	/** The aim, in degrees, that points the car at the place on the road under the mouse. */
	private mouseAim(): number | undefined {
		const mouse = this.input.mouse;
		if (!mouse) return undefined;
		const camera = this.view.camera;
		const ray = this.scratch.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(camera.position).normalize();
		// Above the horizon the mouse points at no road, so use a place far away.
		const far = ray.y < -0.01 ? Math.min(300, -camera.position.y / ray.y) : 300;
		const dx = camera.position.x + ray.x * far - this.car.x;
		const dz = camera.position.z + ray.z * far - this.car.z;
		const yaw = (this.level.launch.heading * Math.PI) / 180;
		const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
		if (ahead < 3) return undefined;
		return (Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), ahead) * 180) / Math.PI;
	}

	private stepOnce(): void {
		const sim = this.sim;
		const input = this.stepInput;
		const phase = sim.phase;
		input.aim = this.aim;
		input.launch = false;
		input.steer = 0;
		input.nx = 0;
		input.nz = 0;
		input.breaker = false;
		input.power = false;

		if (this.mode === 'replay' && this.playback) {
			this.stepReplay();
			this.readEvents();
			return;
		}
		if (this.mode === 'run') {
			const step = CONFIG.physics.step;
			if (phase === 'aim') {
				const arc = this.level.launch.arc;
				if (this.input.x !== 0) {
					this.aimByMouse = false;
					this.input.mouseMoved = 0;
				} else if (this.input.mouseMoved > CONFIG.aim.mouseWake) {
					this.aimByMouse = true;
				}
				if (this.aimByMouse) this.aim = this.mouseAim() ?? this.aim;
				this.aim -= this.input.x * CONFIG.aim.keyRate * step;
				this.aim -= this.input.touchAim;
				this.input.touchAim = 0;
				this.aim = Math.max(-arc, Math.min(arc, this.aim));
				input.aim = this.aim;
				input.launch = this.wantLaunch;
				this.wantLaunch = false;
			} else if (phase === 'approach') {
				input.steer = -(this.input.x !== 0 ? this.input.x : this.input.dragX);
			} else if (phase === 'crash') {
				const px = this.input.x !== 0 || this.input.y !== 0 ? this.input.x : this.input.dragX;
				const py = this.input.x !== 0 || this.input.y !== 0 ? this.input.y : this.input.dragY;
				if (px !== 0 || py !== 0) {
					this.rig.groundAxes(this.right, this.forward);
					input.nx = this.right.x * px + this.forward.x * py;
					input.nz = this.right.z * px + this.forward.z * py;
				}
				input.breaker = this.wantBreaker;
				this.wantBreaker = false;
			}
			input.realMs = this.realMs;
			if (phase === 'approach' || phase === 'crash') input.power = this.wantPower;
			this.wantPower = false;
			quantize(input);
			this.realMs -= input.realMs;
			if (this.recording) record(this.recording, input, phase);
		}

		sim.step(input);
		const frame = this.recording ? this.recording.frames.length / 4 - 1 : 0;
		if (this.mode === 'run') for (const event of sim.events) this.reporter.note(event, frame);
		this.readEvents();
	}

	private readEvents(): void {
		const { events } = this.sim;
		if (events.length === 0) return;
		for (const event of events) this.onEvent(event);
		events.length = 0;
	}

	/** One step of the sim with the saved inputs. When they run out, the sim drives on with no input. */
	private stepReplay(): void {
		const { sim, playback } = this;
		if (!playback) return;
		const input = this.stepInput;
		Object.assign(input, { aim: playback.aim / 100, launch: false, steer: 0, nx: 0, nz: 0, breaker: false, power: false });
		if (sim.phase !== 'done') {
			readFrame(playback, this.playbackFrame, sim.phase === 'crash', input);
		}
		this.playbackFrame++;
		sim.step(input);
	}

	// --- What the player sees and hears when something happens ---

	private onEvent(event: SimEvent): void {
		if (this.mode === 'menu') return;
		const feel = CONFIG.feel;
		switch (event.type) {
			case 'launch':
				this.sound.launch();
				this.sound.setMusic('run');
				this.rig.setMode('chase');
				break;

			case 'firstHit':
				this.impactTimer = feel.impactCamTime;
				this.rig.setMode('impact');
				this.rig.addShake(0.7);
				this.sound.slowDown();
				this.hotspot.set(event.x, 0, event.z);
				this.pause(feel.bigHitPause);
				break;

			case 'wreck': {
				const tone = DEBRIS_TONES[event.id % DEBRIS_TONES.length];
				this.fx.debris(event.x, event.y, event.z, event.bonus ? 16 : 9, 8, tone);
				this.fx.sparks(event.x, event.y, event.z, 14, 11);
				this.fx.smoke(event.x, event.y + 0.5, event.z, 2, 0.6, 0.6);
				this.sound.impact(event.bonus ? 0.9 : 0.6);
				this.sound.cash(event.mult);
				this.rig.addShake(event.bonus ? 0.5 : 0.3);
				this.popAt(event.x, event.y + 1.5, event.z, `+${formatMoney(event.money)}`, event.bonus ? `${event.label}! ×${event.mult}` : event.mult > 1 ? `×${event.mult}` : '', event.bonus ? 'bonus' : 'hit');
				this.pullHotspot(event.x, event.z);
				if (this.sim.chain > 0 && this.sim.chain % 5 === 0) this.ui.flash(`${this.sim.chain} chain!`);
				break;
			}

			case 'impact': {
				const power = Math.min(1, event.force / 900);
				this.fx.sparks(event.x, event.y, event.z, Math.round(4 + power * 16), 6 + power * 12);
				if (power > 0.3) this.fx.debris(event.x, event.y, event.z, Math.round(power * 10), 5 + power * 7, 0x9aa0aa);
				this.sound.impact(power);
				this.rig.addShake(0.12 + power * 0.4);
				if (event.big) this.pause(feel.hitPause);
				if (event.money > 0) this.popAt(event.x, event.y + 1, event.z, `+${formatMoney(event.money)}`, '', 'hit');
				break;
			}

			case 'blast':
				this.drawBlast(event);
				this.rig.addShake(event.source === 'car' || event.source === 'firework' ? 0.55 : 1);
				// Cars blow up all the time. Only the large blasts stop the clock.
				if (event.source !== 'car' && event.source !== 'firework') {
					this.blastSlow = feel.blastSlowTime;
					this.pause(feel.bigHitPause);
				}
				this.popAt(event.x, event.y + 3, event.z, event.money > 0 ? `+${formatMoney(event.money)}` : 'Boom!', event.label, 'blast');
				this.pullHotspot(event.x, event.z);
				if (event.source === 'breaker') this.ui.flash('Crashbreaker!');
				if (event.source === 'barrel') this.sound.cash(this.sim.multiplier());
				break;

			case 'surprise': {
				this.surpriseLook = CONFIG.news.surpriseLook;
				this.ui.flash(`${event.name}!`);
				this.sound.fanfare(2);
				this.popAt(event.x, 3, event.z, `+${formatMoney(event.money)}`, '', 'bonus');
				const kind = this.level.surprise.kind;
				if (kind === 'train') this.sound.horn();
				else if (kind === 'globe') this.sound.rumble();
				else if (kind === 'fireworks') this.sound.rocket();
				else if (kind !== 'station') this.sound.fall();
				break;
			}

			case 'surpriseLands':
				this.pullHotspot(event.x, event.z);
				break;

			case 'time':
				this.ui.pop(window.innerWidth - 110, 100, `+${Number(event.seconds.toFixed(1))}s`, '', 'bonus');
				break;

			case 'powerReady':
				this.ui.flash(`${this.sim.car.powerName} ready!`);
				this.sound.fanfare(1);
				break;

			case 'trap':
				this.sound.launch();
				this.ui.flash(event.kind === 'oil' ? 'Oil!' : 'Barrel!');
				break;

			case 'hop':
				this.impactTimer = 0;
				this.blastSlow = 0;
				this.rig.setMode('chase');
				this.sound.launch();
				this.ui.flash(`Hop! ${event.label}`);
				break;

			case 'ram':
				this.impactTimer = 0;
				this.sound.launch();
				this.rig.addShake(0.5);
				this.ui.flash('Ram!');
				break;

			case 'breakerReady':
				this.ui.flash('Crashbreaker ready!');
				this.sound.fanfare(1);
				break;

			case 'chainBreak':
				this.sound.chainBreak();
				break;

			case 'end':
				this.endTimer = CONFIG.run.resultsDelay;
				this.sound.engine(false, 0);
				break;
		}
	}

	/** Stops the picture for a moment, so a hit feels heavy. */
	private pause(seconds: number): void {
		if (this.hitPauseCooldown > 0) return;
		this.hitPause = seconds;
		this.hitPauseCooldown = CONFIG.feel.hitPauseCooldown;
	}

	private pullHotspot(x: number, z: number): void {
		this.hits++;
		const distance = Math.hypot(x - this.hotspot.x, z - this.hotspot.z);
		this.spread += (distance - this.spread) * 0.3;
		this.hotspot.x += (x - this.hotspot.x) * 0.3;
		this.hotspot.z += (z - this.hotspot.z) * 0.3;
	}

	private popAt(x: number, y: number, z: number, text: string, detail: string, kind: 'hit' | 'bonus' | 'blast'): void {
		this.scratch.set(x, y, z).project(this.view.camera);
		if (this.scratch.z > 1) return;
		const sx = Math.max(60, Math.min(window.innerWidth - 60, (this.scratch.x * 0.5 + 0.5) * window.innerWidth));
		const sy = Math.max(70, Math.min(window.innerHeight - 60, (-this.scratch.y * 0.5 + 0.5) * window.innerHeight));
		this.ui.pop(sx, sy, text, detail, kind);
	}

	/** Smoke from wrecks, fire from what blew up, sparks from metal that slides on the road. */
	private emitWreckFx(simDt: number): void {
		if (simDt <= 0) return;
		for (const e of this.sim.entities) {
			if (e.state !== 'wrecked' && e !== this.sim.player) continue;
			if (e === this.sim.player && this.sim.phase !== 'crash' && this.sim.phase !== 'done') continue;
			const id = e.id;
			if (e.exploded && this.burnLeft[id] === 0) this.burnLeft[id] = 7;
			if (e === this.sim.player && this.sim.breakerCount > 0 && this.burnLeft[id] === 0) this.burnLeft[id] = 7;
			this.smokeTimers[id] -= simDt;
			if (this.smokeTimers[id] <= 0) {
				const burning = this.burnLeft[id] > 0.01 || (e.fuse >= 0 && !e.exploded);
				this.smokeTimers[id] = burning ? 0.09 : 0.35 + Math.random() * 0.3;
				const top = e.pos[1] + e.size[1] * 0.4;
				if (burning) {
					this.fx.fire(e.pos[0] + (Math.random() - 0.5) * e.size[0], top, e.pos[2] + (Math.random() - 0.5) * e.size[2] * 0.6, 1, 0.8, 1.5);
					if (Math.random() < 0.5) this.fx.smoke(e.pos[0], top + 1, e.pos[2], 1, 1.3, 0.2);
				} else {
					this.fx.smoke(e.pos[0], top, e.pos[2], 1, 0.75, 0.55);
				}
			}
			if (this.burnLeft[id] > 0.01) this.burnLeft[id] = Math.max(0.01, this.burnLeft[id] - simDt);
			if (e.speedBefore > 7 && e.pos[1] < e.size[1] && Math.random() < simDt * 25) {
				this.fx.sparks(e.pos[0], 0.1, e.pos[2], 2, 4);
			}
		}
	}

	private updateCamera(dt: number): void {
		const sim = this.sim;
		if (this.mode === 'menu') {
			this.focus.set(0, 0, 0);
			this.rig.update(dt, this.car, 0, this.focus, 0);
			return;
		}
		if (this.mode === 'news') {
			if (this.show?.stage === 'shot' || this.show?.stage === 'over') this.rig.update(dt, this.car, 0, this.focus, 0);
			return;
		}
		// The view holds still while the player aims, so the arrow stays under the mouse.
		const heading = sim.phase === 'aim' ? this.level.launch.heading : sim.course;
		if (this.hits === 0) this.hotspot.copy(this.car);
		// The end shows the whole mess. Before that, the player car is what matters.
		const weight = sim.phase === 'done' ? 0.6 : 1 - CONFIG.camera.followPlayer;
		this.scratch.set(this.car.x + (this.hotspot.x - this.car.x) * weight, 0.5, this.car.z + (this.hotspot.z - this.car.z) * weight);
		let extra = 0;
		if (this.surpriseLook > 0) {
			// The camera leans to the surprise for a moment, and moves back to show both.
			this.surpriseLook -= dt;
			const at = this.sim.surprise.main.pos;
			const lean = this.level.surprise.kind === 'train' ? this.level.surprise.at : [at[0], at[2]];
			extra = Math.min(45, Math.hypot(lean[0] - this.scratch.x, lean[1] - this.scratch.z));
			this.scratch.x += (lean[0] - this.scratch.x) * 0.4;
			this.scratch.z += (lean[1] - this.scratch.z) * 0.4;
		}
		this.focus.lerp(this.scratch, 1 - Math.exp(-CONFIG.camera.followSpeed * 1.5 * dt));
		const reach = extra + this.spread + Math.hypot(this.car.x - this.hotspot.x, this.car.z - this.hotspot.z) * 0.5;
		if (sim.phase === 'crash' && this.rig.mode !== 'impact' && this.rig.mode !== 'crash') this.rig.setMode('crash');
		this.rig.update(dt, this.car, heading, this.focus, reach);
	}

	/** Puts the "You" tag over the player car. When the car is out of the picture, the tag waits at the edge and points to it. */
	private trackPlayer(shown: boolean): void {
		if (!shown) {
			this.ui.tag(undefined);
			return;
		}
		const width = window.innerWidth;
		const height = window.innerHeight;
		const camera = this.view.camera;
		camera.updateMatrixWorld();
		const p = this.scratch.set(this.car.x, this.car.y + this.sim.player.size[1] / 2 + 0.8, this.car.z).applyMatrix4(camera.matrixWorldInverse);
		const behind = p.z > -0.5;
		if (behind) p.z = -0.5;
		p.applyMatrix4(camera.projectionMatrix);
		const x = (p.x * 0.5 + 0.5) * width;
		const y = (behind ? 1 : -p.y * 0.5 + 0.5) * height;
		const cx = Math.max(56, Math.min(width - 56, x));
		const cy = Math.max(96, Math.min(height - 72, y));
		const outside = behind || Math.hypot(x - cx, y - cy) > 1;
		// The arrow of the tag points down when the car is below it.
		const angle = outside ? Math.atan2(y - cy, x - cx) * (180 / Math.PI) - 90 : 0;
		this.ui.tag({ x: cx, y: cy, angle });
	}

	private updateHud(dt: number): void {
		const sim = this.sim;
		const device = this.input.device;
		const replay = this.mode === 'replay';
		let prompt = '';
		if (replay) {
			prompt = device === 'gamepad' ? 'Start: leave the replay' : device === 'touch' ? 'Tap II to leave the replay' : 'Esc: leave the replay';
		} else if (sim.phase === 'aim') {
			prompt = device === 'gamepad' ? 'Stick: aim · A: launch' : device === 'touch' ? 'Drag to aim, then tap Launch' : '← → or mouse: aim · Space or click: launch';
		} else if (sim.phase === 'approach') {
			const key = device === 'gamepad' ? 'A' : device === 'touch' ? 'the button' : 'Space';
			const power = sim.powerReady() ? (sim.car.power === 'traps' ? ` · ${key}: throw a trap` : sim.car.power === 'ram' ? ` · ${key}: ram` : '') : '';
			prompt = (device === 'touch' ? 'Drag to steer' : 'Steer into the traffic') + power;
		} else if (sim.phase === 'crash') {
			prompt = device === 'gamepad' ? 'Stick: push your wreck' : device === 'touch' ? 'Drag to push your wreck' : 'Arrows: push your wreck';
		}
		this.ui.updateHud(
			{
				money: sim.money,
				multiplier: sim.multiplier(),
				chain: sim.chain,
				chainLeft: sim.chainTimer / CONFIG.score.chainWindow,
				meter: sim.meter / CONFIG.aftertouch.meter,
				meterLive: sim.aftertouchActive,
				timeLeft: sim.timeLeft,
				prompt,
				settle: sim.settleLeft < 0 ? -1 : sim.settleLeft / CONFIG.run.settleWarn,
				showLaunch: !replay && sim.phase === 'aim' && this.ui.screen === 'none',
				showReroll: !replay && !this.daily && sim.phase === 'aim' && this.ui.screen === 'none',
				showBreaker: !replay && sim.phase === 'crash',
				breakerCharge: sim.breakerCharge,
				breakerUsed: !sim.car.breakerRecharges && sim.breakerCount > 0,
				carName: sim.car.name,
				showPower: !replay && sim.car.power !== 'none' && (sim.phase === 'approach' || sim.phase === 'crash'),
				powerName: sim.car.powerName,
				powerCharge: sim.car.power === 'traps' ? sim.trapsLeft / CONFIG.powers.traps.load.length : sim.powerCharge,
				powerReady: sim.powerReady(),
				powerText: this.powerText(device),
				breakerHint: device === 'gamepad' ? 'Press A' : device === 'touch' ? 'Tap now' : 'Press Space',
				stats: this.stats(),
				phase: sim.phase === 'aim' || sim.phase === 'approach' ? sim.phase : 'crash',
				secret: !replay && sim.surprise.state === 'armed' ? this.level.surprise.hint : '',
			},
			dt,
		);
	}

	private powerText(device: string): string {
		const sim = this.sim;
		const key = device === 'gamepad' ? 'X' : device === 'touch' ? 'Tap' : 'E';
		if (sim.car.power === 'traps') return sim.trapsLeft > 0 ? `${key} · ${sim.trapsLeft} left` : 'All thrown';
		if (sim.powerReady()) return device === 'touch' ? 'Tap now' : `Press ${key}`;
		if (sim.car.power === 'ram' && sim.ramLeft > 0) return 'Go!';
		if (sim.powerCharge >= 1) return sim.phase === 'approach' ? 'After a crash' : 'No car is close';
		return `Wreck cars to charge: ${Math.floor(sim.powerCharge * 100)}%`;
	}

	private stats(): RunStats {
		return { money: this.sim.money, bestChain: this.sim.bestChain, wrecks: this.sim.wrecks, bonus: this.sim.bonus, facts: this.sim.facts(), car: this.carShown };
	}

	private finishRun(): void {
		this.resultsShown = true;
		const stats = this.stats();
		const level = this.level;
		const data = levelSave(this.save, level.id, level.goals.length);
		const wasReplay = this.mode === 'replay';
		const counts = !wasReplay && !this.daily;
		if (!wasReplay && this.recording && stats.money > 0) {
			this.story = this.reporter.write(this.sim, this.carShown, this.recording, this.lastHeadline);
			this.lastHeadline = this.story?.headline ?? this.lastHeadline;
		}

		const reached = level.goals.map((goal) => goalDone(goal, stats));
		const newGoals = reached.map((done, i) => counts && done && !data.goals[i]);
		const jobs = level.jobs.map((_, i) => data.jobs?.[i] === true);
		const newJobs = level.jobs.map((job, i) => counts && !jobs[i] && jobDone(job, stats.facts, this.carShown));
		const doneJobs = jobs.map((done, i) => done || newJobs[i]);
		const newTopper = newJobs.some(Boolean) && doneJobs.every(Boolean) ? TOPPERS[level.topper] : '';
		let newBest = counts && stats.money > data.best;

		if (!wasReplay) this.save.bank += stats.money;
		if (counts) {
			if (newBest || !data.replay || data.replay.version !== replayVersion(level)) {
				if (this.recording && stats.money > 0) data.replay = packReplay(this.recording);
			}
			if (newBest) data.best = stats.money;
			data.seedBest = Math.max(data.seedBest, stats.money);
			data.carBest ??= {};
			data.carBest[this.carShown] = Math.max(data.carBest[this.carShown] ?? 0, stats.money);
			data.bestChain = Math.max(data.bestChain, stats.bestChain);
			reached.forEach((done, i) => {
				if (done) data.goals[i] = true;
			});
			data.jobs = doneJobs;
			level.jobs.forEach((job, i) => {
				if (newJobs[i]) this.save.bank += job.pay;
			});
		}
		if (this.daily && !wasReplay) {
			const record = dailyRecord(this.save.daily, this.daily.day);
			record.tries++;
			newBest = stats.money > record.best;
			if (newBest) Object.assign(record, { best: stats.money, wrecks: stats.wrecks, chain: stats.bestChain, headline: this.story?.headline ?? '' });
			this.save.daily = record;
		}
		if (!wasReplay) storeSave(this.save);

		const fresh = [...newGoals, ...newJobs].filter(Boolean).length + (newBest ? 1 : 0);
		this.results = {
			level,
			index: this.levelIndex,
			stats,
			best: data.best,
			seedBest: data.seedBest,
			bank: this.save.bank,
			carName: CONFIG.cars[this.carShown].name,
			carBest: data.carBest?.[this.carShown] ?? 0,
			newBest: newBest && stats.money > 0,
			newGoals,
			doneGoals: level.goals.map((_, i) => (!this.daily && data.goals[i]) || reached[i]),
			newJobs,
			doneJobs,
			newTopper,
			headline: this.story && !wasReplay ? this.story.headline : '',
			hasNews: this.story !== undefined && !wasReplay,
			daily: this.daily && this.save.daily ? { best: this.save.daily.best, tries: this.save.daily.tries, streak: this.save.daily.streak } : undefined,
			nextOpen: this.unlocked() > this.levelIndex + 1,
			hasReplay: data.replay !== undefined && data.replay.version === replayVersion(level),
			wasReplay,
		};

		this.sound.setMusic('menu');
		this.ui.setHud(false);
		// Only a good run makes the news by itself, so a quick retry stays quick.
		if (fresh > 0 && this.story && stats.money > 0) {
			this.startNews();
			return;
		}
		this.ui.showResults(this.results);
	}
}
