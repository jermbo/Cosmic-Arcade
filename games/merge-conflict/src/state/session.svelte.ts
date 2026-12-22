import { PRODUCTS, BEATS, WORKERS, type Beat, type ManagerId, type ProductId, type SideShow, type WorkerId } from '#catalog';
import { AWAY, CONFLICTS, STORY } from '#config/progression/pace.ts';
import { TEXT } from '#config/words/screens.ts';
import * as actions from '../game/actions.ts';
import { catchUp, type AwayReport } from '../game/away.ts';
import { hitBug } from '../game/bugs.ts';
import { newCompany } from '../game/company.ts';
import { conflictById, settleConflict } from '../game/conflicts.ts';
import { raiseRound } from '../game/funding.ts';
import { goPublic, type IpoResult } from '../game/ipo.ts';
import { rates } from '../game/rates.ts';
import { emptyRecords, withEndedRun, withIpo, withRunBests, type Records } from '../game/records.ts';
import { readSave, writeSave, type SaveFile } from '../game/save.ts';
import { dueBeats, idleLine } from '../game/story.ts';
import { tick } from '../game/tick.ts';
import { advanceTutorial, TUTORIAL, type AppId } from '../game/tutorial.ts';
import type { GameEvent, GameState } from '../game/types.ts';
import { publish } from './bus.ts';
import { notices } from './notices.svelte.ts';
import { readStored, removeStored, STORE_KEYS, writeStored } from './storage.ts';
import { every, isIdle, onIdle, perfNote } from '@arcade/app-life';

export type Screen = 'title' | 'game' | 'ipo';
export type Dialog = 'settings' | 'records' | 'newCompany' | 'goPublic';

/**
 * How often the clock runs the rules while the player plays. Each run wakes the phone, and the
 * numbers on screen move only when it runs, so four a second is a fair middle.
 */
const ACTIVE_TICK_MS = 250;
/** Once the player stops touching the game, once a second is enough to watch the money grow. */
const IDLE_TICK_MS = 1000;
/** The rules run in steps of at most this many seconds. Time comes from timestamps, so the pace is the same at any tick. */
const LONGEST_STEP = 0.25;
const SAVE_EVERY_MS = 5000;

/** The running game: what is on the screen, and each action that the player can take. */
class Session {
	screen = $state<Screen>('title');
	game = $state<GameState | null>(null);
	dialog = $state<Dialog | null>(null);
	app = $state<AppId>('code');
	/** The app window is put away, so the office has the full screen. */
	minimized = $state(false);
	/** The mail that is open, as a beat id. */
	openMail = $state<string | null>(null);
	conflictHidden = $state(false);
	away = $state<AwayReport | null>(null);
	/** The round that was just raised, while its new computer boots. */
	reveal = $state<{ round: number; cash: number } | null>(null);
	ipoResult = $state<IpoResult | null>(null);
	/** The records before the last IPO, to mark a new best. */
	recordsBefore = $state<Records>(emptyRecords());
	records = $state<Records>(loadRecords());
	sideShow = $state<{ kind: SideShow; id: number } | null>(null);
	/** True when a save of a different version was found. */
	oldSave = $state(false);

	rates = $derived(this.game ? rates(this.game) : null);

	/** Stops the clock. Undefined while the clock is still. */
	private stopClock: (() => void) | undefined;
	private tickMs = isIdle() ? IDLE_TICK_MS : ACTIVE_TICK_MS;
	private lastTickAt = 0;
	private lastSaveAt = 0;
	private chatterIn = STORY.firstChatSeconds;
	private showTimer: number | undefined;

	constructor() {
		const saved = this.readStoredSave();
		// The title screen shows the saved company. It waits there until the player continues.
		if (saved) this.game = saved.game;
		onIdle((idle) => this.setPace(idle ? IDLE_TICK_MS : ACTIVE_TICK_MS));
	}

	/** Starts a new company. The old one ends, and its bests stay in the records. */
	start(name: string): void {
		if (this.game) this.storeRecords(withEndedRun($state.snapshot(this.records), $state.snapshot(this.game)));
		this.game = newCompany(name, Date.now());
		this.oldSave = false;
		this.enterGame();
		this.save();
	}

	resume(): void {
		const saved = this.readStoredSave();
		if (!saved) return;
		this.game = saved.game;
		// The clock starts at the save, so the first frame counts the time since then.
		this.enterGame(saved.savedAt);
	}

	quitToTitle(): void {
		this.save();
		this.stop();
		notices.clear();
		this.screen = 'title';
		this.dialog = null;
	}

	/** Stops the clock and saves, when the page goes to the background. */
	sleep(): void {
		if (this.screen !== 'game') return;
		this.save();
		this.stop();
	}

	wake(): void {
		if (this.screen !== 'game' || this.stopClock) return;
		this.run(this.lastTickAt);
		this.frame();
	}

	save(): void {
		// The title screen holds an old copy, which must not get a new time.
		if (!this.game || this.screen === 'title') return;
		const game = $state.snapshot(this.game);
		writeStored(STORE_KEYS.save, writeSave(game, Date.now()));
		this.storeRecords(withRunBests($state.snapshot(this.records), game));
		this.lastSaveAt = Date.now();
	}

	deleteAll(): void {
		this.stop();
		notices.clear();
		removeStored(STORE_KEYS.save);
		removeStored(STORE_KEYS.records);
		this.game = null;
		this.records = emptyRecords();
		this.dialog = null;
		this.screen = 'title';
	}

	tapKey = (): void => this.act((game) => actions.tapKey(game));
	hire = (worker: WorkerId, amount: number): void => this.act((game) => actions.hire(game, worker, amount));
	launch = (product: ProductId): void => this.act((game) => actions.launch(game, product));
	ship = (product: ProductId, amount: number): void => this.act((game) => actions.ship(game, product, amount));
	buyUpgrade = (id: string): void => this.act((game) => actions.buyUpgrade(game, id));
	hireManager = (id: ManagerId): void => this.act((game) => actions.hireManager(game, id));
	hitBug = (id: number): void => this.act((game) => hitBug(game, id, 'you'));

	toggleManager(id: ManagerId): void {
		if (this.game) actions.toggleManager(this.game, id);
	}

	hitOldestBug(): void {
		const bug = this.game?.bugs[0];
		if (bug) this.hitBug(bug.id);
	}

	settle(side: 'mine' | 'theirs'): void {
		const current = this.game?.conflict;
		if (!current) return;
		const choice = conflictById(current.id)?.[side];
		this.act((game) => settleConflict(game, side));
		if (!choice) return;
		notices.say(choice.after.from, choice.after.text);
		if (choice.show) this.startShow(choice.show, choice.buff?.seconds ?? CONFLICTS.showSeconds);
	}

	raise(): void {
		if (!this.game) return;
		const before = this.game.round;
		this.act((game) => raiseRound(game));
		if (this.game.round > before) this.save();
	}

	goPublic(): void {
		if (!this.game) return;
		const ended = $state.snapshot(this.game);
		const done = goPublic(ended);
		if (!done) return;
		this.stop();
		notices.clear();
		this.recordsBefore = $state.snapshot(this.records);
		this.storeRecords(withIpo($state.snapshot(this.records), ended, done.result));
		this.ipoResult = done.result;
		this.game = done.next;
		// The new company is saved at once, so a reload cannot lose the bonus.
		writeStored(STORE_KEYS.save, writeSave(done.next, Date.now()));
		this.dialog = null;
		this.screen = 'ipo';
	}

	startBiggerCompany(): void {
		this.enterGame();
		this.save();
	}

	openApp(app: AppId): void {
		// A tap on the open app puts its window away.
		this.minimized = this.app === app && !this.minimized;
		this.app = app;
		this.openMail = null;
	}

	showApp(app: AppId): void {
		this.app = app;
		this.minimized = false;
	}

	readMail(beat: string): void {
		this.openMail = beat;
		const mail = this.game?.inbox.find((candidate) => candidate.beat === beat);
		if (mail) mail.read = true;
	}

	nextTutorialStep(): void {
		if (!this.game || this.game.tutorial < 0) return;
		this.game.tutorial += 1;
		advanceTutorial(this.game);
	}

	skipTutorial(): void {
		if (this.game) this.game.tutorial = -1;
	}

	replayTutorial(): void {
		if (!this.game) return;
		this.game.tutorial = 0;
		advanceTutorial(this.game);
		this.dialog = null;
		this.showApp(TUTORIAL[Math.max(0, this.game.tutorial)]?.app ?? 'code');
	}

	/** One step back: the thing on top closes. */
	back(): void {
		if (this.dialog) this.dialog = null;
		else if (this.reveal) this.reveal = null;
		else if (this.away) this.away = null;
		else if (this.screen === 'ipo') this.startBiggerCompany();
		else if (notices.popups.length > 0) notices.closePopup();
		else if (this.openMail) this.openMail = null;
		else if (this.screen === 'game') this.quitToTitle();
	}

	private enterGame(since = Date.now()): void {
		notices.clear();
		this.screen = 'game';
		this.dialog = null;
		this.away = null;
		this.reveal = null;
		this.ipoResult = null;
		this.sideShow = null;
		this.minimized = false;
		this.openMail = null;
		this.conflictHidden = false;
		this.app = 'code';
		this.chatterIn = STORY.firstChatSeconds;
		this.afterChange([]);
		this.run(since);
		this.frame();
	}

	/** Starts the clock. `since` is the last moment that the game counted. */
	private run(since: number): void {
		this.stop();
		this.lastTickAt = since;
		this.lastSaveAt = Date.now();
		this.startClock();
	}

	/** `every` stops by itself in the background, so a hidden game never ticks. */
	private startClock(): void {
		this.stopClock = every(this.tickMs, () => this.frame());
		perfNote(this.tickMs === IDLE_TICK_MS ? 'clock 1/s' : 'clock 4/s');
	}

	private stop(): void {
		this.stopClock?.();
		this.stopClock = undefined;
		perfNote('');
	}

	/** Ticks slower while the player is idle. The first touch brings the numbers up to date at once. */
	private setPace(ms: number): void {
		if (ms === this.tickMs) return;
		this.tickMs = ms;
		if (!this.stopClock) return;
		this.stopClock();
		this.startClock();
		if (ms === ACTIVE_TICK_MS) this.frame();
	}

	private frame(): void {
		if (!this.game) return;
		const now = Date.now();
		const gap = (now - this.lastTickAt) / 1000;
		if (gap >= AWAY.reportAfterSeconds) {
			this.catchUpSince(this.lastTickAt);
		} else {
			// A slow browser sends fewer frames. The game keeps its pace.
			const events: GameEvent[] = [];
			for (let left = gap; left > 0; left -= LONGEST_STEP) events.push(...tick(this.game, Math.min(LONGEST_STEP, left)));
			this.afterChange(events);
			this.runChatter(gap);
		}
		this.lastTickAt = now;
		if (now - this.lastSaveAt >= SAVE_EVERY_MS) this.save();
	}

	/** Counts a long gap at the away rate, and reports it. */
	private catchUpSince(time: number): void {
		if (!this.game) return;
		// The rules run on a plain copy, because thousands of steps on live state are slow.
		const copy = $state.snapshot(this.game) as GameState;
		const { report } = catchUp(copy, (Date.now() - time) / 1000);
		this.game = copy;
		this.away = report;
		this.afterChange([]);
	}

	private act(action: (game: GameState) => GameEvent[]): void {
		if (this.game && this.screen === 'game') this.afterChange(action(this.game));
	}

	private afterChange(events: GameEvent[]): void {
		const game = this.game;
		if (!game) return;
		for (const event of events) {
			if (event.type === 'raised') this.reveal = { round: event.round, cash: event.cash };
			if (event.type === 'conflictStarted') this.conflictHidden = false;
			this.announce(event);
		}
		for (const beat of dueBeats(game, events)) this.tell(beat);
		advanceTutorial(game);
		publish(events);
	}

	private announce(event: GameEvent): void {
		if (event.type === 'launched') notices.announce(TEXT.toast.launched(productName(event.product)));
		if (event.type === 'productMilestone') notices.announce(TEXT.toast.productMilestone(productName(event.product), event.level));
		if (event.type === 'workerMilestone') {
			const worker = WORKERS.find((candidate) => candidate.id === event.worker)!;
			notices.announce(TEXT.toast.milestone(worker.plural, event.count));
		}
		if (event.type === 'conflictSettled' && event.side === 'none') notices.say('kettle', TEXT.conflict.timedOut);
	}

	private tell(beat: Beat): void {
		for (const line of beat.chat ?? []) notices.say(line.from, line.text);
		if (beat.popup) notices.popup(beat.popup);
	}

	private runChatter(seconds: number): void {
		this.chatterIn -= seconds;
		if (this.chatterIn > 0 || !this.game) return;
		this.chatterIn = STORY.chatGapSeconds;
		const line = idleLine(this.game);
		if (line) notices.say(line.from, line.text);
	}

	private startShow(kind: SideShow, seconds: number): void {
		clearTimeout(this.showTimer);
		this.sideShow = { kind, id: Date.now() };
		this.showTimer = setTimeout(() => (this.sideShow = null), seconds * 1000);
	}

	private readStoredSave(): SaveFile | null {
		const text = readStored(STORE_KEYS.save);
		if (!text) return null;
		const result = readSave(text);
		if (result.ok) return result.save;
		this.oldSave = true;
		return null;
	}

	private storeRecords(records: Records): void {
		this.records = records;
		writeStored(STORE_KEYS.records, JSON.stringify(records));
	}
}

function productName(id: ProductId): string {
	return PRODUCTS.find((product) => product.id === id)!.name;
}

function loadRecords(): Records {
	try {
		return { ...emptyRecords(), ...JSON.parse(readStored(STORE_KEYS.records) ?? '{}') };
	} catch {
		return emptyRecords();
	}
}

/** The story beat behind a mail. */
export function mailBeat(id: string): Beat | undefined {
	return BEATS.find((beat) => beat.id === id);
}

export const session = new Session();
