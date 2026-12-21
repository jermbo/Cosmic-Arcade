import { formatMoney, goalDone, goalText, goalValue, jobCount, jobDone, jobLost, LEVELS, TOPPERS } from './levels/index.ts';
import type { RunStats } from './levels/index.ts';
import type { GoalDef, LevelDef, TopperId } from './levels/types.ts';
import { CONFIG } from './config.ts';
import type { CarId, CarSpec } from './config.ts';
import type { Device } from './input.ts';
import type { SaveData } from './save.ts';

import { bindVersionDoor, perfOverlay, secretKnock, setPerfOverlay } from '@arcade/app-life';
import { APP_VERSION } from './version.ts';

/** The menus and the HUD. They are plain HTML on top of the game view. */

export type ScreenId = 'none' | 'title' | 'select' | 'pause' | 'settings' | 'results' | 'tutorial' | 'garage' | 'daily';

export interface GarageCar {
	id: CarId;
	spec: CarSpec;
	picture: string;
	owned: boolean;
	/** True when the player can drive it: it is owned, or the test mode is on. */
	open: boolean;
	picked: boolean;
}

export interface UiHandlers {
	play(level: number): void;
	watch(level: number): void;
	continueGame(): void;
	retry(): void;
	/** Starts again with other traffic. */
	reroll(): void;
	openGarage(): void;
	pickCar(car: CarId): void;
	buyCar(car: CarId): void;
	setTestMode(on: boolean): void;
	/** Puts a topper on the roof, or takes it off. */
	pickTopper(topper: TopperId | undefined): void;
	openDaily(): void;
	playDaily(): void;
	/** Shares the best run of the day. Resolves to the new text of the button. */
	shareDaily(): Promise<string>;
	watchNews(): void;
	/** Leaves the garage for the screen that it was opened from. */
	closeGarage(back: ScreenId): void;
	power(): void;
	next(): void;
	resume(): void;
	pause(): void;
	toTitle(): void;
	toSelect(): void;
	launch(): void;
	breaker(): void;
	settingsChanged(): void;
	eraseSave(): void;
	tutorialClosed(): void;
	sound(kind: 'move' | 'select' | 'back'): void;
}

export interface HudState {
	money: number;
	multiplier: number;
	chain: number;
	chainLeft: number;
	meter: number;
	meterLive: boolean;
	timeLeft: number;
	prompt: string;
	settle: number;
	showLaunch: boolean;
	showReroll: boolean;
	showBreaker: boolean;
	/** From 0 to 1. The Crashbreaker is ready at 1. */
	breakerCharge: number;
	/** True when this run has no blast left. */
	breakerUsed: boolean;
	carName: string;
	showPower: boolean;
	powerName: string;
	/** From 0 to 1. */
	powerCharge: number;
	powerReady: boolean;
	powerText: string;
	breakerHint: string;
	stats: RunStats;
	/** Before the launch, on the way in, or after the hit. */
	phase: 'aim' | 'approach' | 'crash';
	/** What to hit for the big surprise. Empty after it went off. */
	secret: string;
}

export interface DailyView {
	day: string;
	junction: string;
	car: string;
	picture: string;
	streak: number;
	best: number;
	tries: number;
	headline: string;
}

export interface ResultsData {
	level: LevelDef;
	index: number;
	stats: RunStats;
	best: number;
	/** Best score on the traffic of this run. */
	seedBest: number;
	bank: number;
	carName: string;
	/** Best score on this junction with the car of this run. */
	carBest: number;
	newBest: boolean;
	/** One flag for each goal: reached for the first time in this run. */
	newGoals: boolean[];
	/** One flag for each goal: reached in this run or before. */
	doneGoals: boolean[];
	/** The same two lists for the odd jobs. */
	newJobs: boolean[];
	doneJobs: boolean[];
	/** The topper that this run won, or an empty text. */
	newTopper: string;
	headline: string;
	hasNews: boolean;
	/** Set for a run of the daily crash: its score of today. */
	daily: { best: number; tries: number; streak: number } | undefined;
	nextOpen: boolean;
	hasReplay: boolean;
	wasReplay: boolean;
}

interface TutorialPage {
	title: string;
	text: string;
	keys: Record<Device, [string, string][]>;
}

const TUTORIAL: TutorialPage[] = [
	{
		title: 'Aim and launch',
		text: 'Watch the traffic, pick your line and launch into the junction. Steer on the way in. Retry gives you the same traffic, so you can beat your score. New traffic changes every car.',
		keys: {
			keyboard: [['← → or mouse', 'Aim'], ['← →', 'Steer'], ['Space or click', 'Launch'], ['N', 'New traffic']],
			gamepad: [['Left stick', 'Aim, then steer'], ['A', 'Launch'], ['X', 'New traffic']],
			touch: [['Drag', 'Aim, then steer'], ['Launch button', 'Launch']],
		},
	},
	{
		title: 'Aftertouch',
		text: 'After the first hit, time slows down while you push your wreck around. Push it into the path of more traffic. Each new wreck fills the meter a little. When it is empty you can still push, but only weakly.',
		keys: {
			keyboard: [['Arrows or W A S D', 'Push the wreck']],
			gamepad: [['Left stick', 'Push the wreck']],
			touch: [['Drag anywhere', 'Push the wreck']],
		},
	},
	{
		title: 'Crashbreaker',
		text: 'Blow up your own car to throw and wreck everything near it. You earn it: push your wreck into a few cars to charge it. The Boomer charges fast, again and again. The other cars get one blast for each run.',
		keys: {
			keyboard: [['Space', 'Crashbreaker'], ['R', 'Retry fast'], ['Esc', 'Pause']],
			gamepad: [['A', 'Crashbreaker'], ['Y', 'Retry fast'], ['Start', 'Pause']],
			touch: [['Red button', 'Crashbreaker'], ['II', 'Pause and retry']],
		},
	},
	{
		title: 'Cars and powers',
		text: 'Each car in the garage has its own power. The Trickster throws traps, the Hopper jumps into a moving car, and the Bruiser rams through traffic. Each run puts its money in the bank, and the bank buys cars.',
		keys: {
			keyboard: [['E', 'Use the power'], ['C', 'Change the car before the launch']],
			gamepad: [['X', 'Use the power'], ['LB', 'Change the car before the launch']],
			touch: [['Blue button', 'Use the power'], ['Car button', 'Change the car before the launch']],
		},
	},
	{
		title: 'Big surprises',
		text: 'Each junction hides one big surprise. Look for the pink marker, and push your wreck into what stands under it. It works once in each run, so pick your moment.',
		keys: { keyboard: [], gamepad: [], touch: [] },
	},
	{
		title: 'Chains and bonus',
		text: 'Each wreck pays money. Wrecks in quick succession raise the multiplier, and it resets when the chain breaks. Some wrecks burn and then blow up. Drivers stop behind a crash, and that queue is your next target. Buses and tankers pay the most.',
		keys: { keyboard: [], gamepad: [], touch: [] },
	},
];

function byId<T extends HTMLElement>(id: string): T {
	const element = document.getElementById(id);
	if (!element) throw new Error(`The page has no element "${id}".`);
	return element as T;
}

export class Ui {
	screen: ScreenId = 'none';
	private handlers: UiHandlers;
	private save: SaveData;
	private screens: Record<Exclude<ScreenId, 'none'>, HTMLElement>;
	private hud = byId('hud');
	private settingsReturn: ScreenId = 'title';
	private tutorialPage = 0;
	private device: Device = 'keyboard';
	private shown = { money: -1, moneyValue: 0, mult: 0, time: -1, prompt: '', goals: '', breakerText: '', power: '', car: '', jobs: '', secret: '' };
	private money = byId('hud-money');
	private mult = byId('hud-mult');
	private chain = byId('hud-chain');
	private chainLabel = byId('hud-chain-label');
	private chainFill = byId('hud-chain-fill');
	private meter = byId('hud-meter');
	private meterFill = byId('hud-meter-fill');
	private time = byId('hud-time');
	private prompt = byId('hud-prompt');
	private settle = byId('hud-settle');
	private settleFill = byId('hud-settle-fill');
	private launchButton = byId<HTMLButtonElement>('hud-launch');
	private breakerButton = byId<HTMLButtonElement>('hud-breaker');
	private rerollButton = byId<HTMLButtonElement>('hud-reroll');
	private powerButton = byId<HTMLButtonElement>('hud-power');
	private carButton = byId<HTMLButtonElement>('hud-car');
	private garageReturn: ScreenId = 'title';
	private goals = byId('hud-goals');
	private pops = byId('hud-pops');
	private you = byId('hud-you');
	private banner = byId('hud-banner');
	private hudLevel: LevelDef | undefined;

	constructor(handlers: UiHandlers, save: SaveData) {
		this.handlers = handlers;
		this.save = save;
		this.screens = {
			title: byId('screen-title'),
			select: byId('screen-select'),
			pause: byId('screen-pause'),
			settings: byId('screen-settings'),
			results: byId('screen-results'),
			tutorial: byId('screen-tutorial'),
			garage: byId('screen-garage'),
			daily: byId('screen-daily'),
		};

		const click = (id: string, action: () => void, sound: 'select' | 'back' = 'select'): void => {
			byId(id).addEventListener('click', () => {
				this.handlers.sound(sound);
				action();
			});
		};
		click('title-play', () => handlers.continueGame());
		click('title-select', () => handlers.toSelect());
		click('title-garage', () => handlers.openGarage());
		click('title-daily', () => handlers.openDaily());
		click('daily-play', () => handlers.playDaily());
		click('daily-back', () => handlers.toTitle(), 'back');
		click('results-news', () => handlers.watchNews());
		for (const id of ['daily-share', 'results-share']) {
			click(id, () => {
				void handlers.shareDaily().then((text) => {
					byId(id).textContent = text;
				});
			});
		}
		// Seven quick taps on the game name show the switch of the test mode in the garage.
		document.querySelector('.title__logo')?.addEventListener('click', secretKnock(() => {
			byId('garage-test-row').hidden = false;
			handlers.openGarage();
		}));
		click('select-garage', () => handlers.openGarage());
		click('results-garage', () => handlers.openGarage());
		click('hud-car', () => handlers.openGarage());
		click('garage-back', () => handlers.closeGarage(this.garageReturn), 'back');
		const testInput = byId<HTMLInputElement>('garage-test');
		testInput.addEventListener('change', () => handlers.setTestMode(testInput.checked));
		click('title-help', () => this.openTutorial());
		click('title-settings', () => this.openSettings());
		click('select-back', () => handlers.toTitle(), 'back');
		click('pause-resume', () => handlers.resume());
		click('pause-retry', () => handlers.retry());
		click('pause-reroll', () => handlers.reroll());
		click('pause-settings', () => this.openSettings());
		click('pause-select', () => handlers.toSelect());
		click('set-back', () => this.show(this.settingsReturn), 'back');
		click('set-reset', () => {
			if (window.confirm('Erase all saved scores and replays?')) handlers.eraseSave();
		});
		click('results-retry', () => handlers.retry());
		click('results-reroll', () => handlers.reroll());
		click('hud-reroll', () => handlers.reroll());
		click('results-next', () => handlers.next());
		click('results-select', () => handlers.toSelect());
		click('tutorial-next', () => this.turnTutorial());
		click('tutorial-skip', () => this.closeTutorial(), 'back');
		byId('hud-pause').addEventListener('click', () => handlers.pause());
		this.launchButton.addEventListener('click', () => handlers.launch());
		this.breakerButton.addEventListener('click', () => handlers.breaker());
		this.powerButton.addEventListener('click', () => handlers.power());

		for (const key of ['master', 'sfx', 'music', 'shake'] as const) {
			const input = byId<HTMLInputElement>(`set-${key}`);
			input.addEventListener('input', () => {
				this.save.settings[key] = Number(input.value) / 100;
				handlers.settingsChanged();
			});
		}

		if (location.pathname.includes('/games/')) {
			byId('title-note').innerHTML = '<a href="../">Back to the arcade</a>';
		}
		bindVersionDoor(byId('title-version'), APP_VERSION);
		const perfInput = byId<HTMLInputElement>('set-perf');
		perfInput.addEventListener('change', () => setPerfOverlay(perfInput.checked));
	}

	setSave(save: SaveData): void {
		this.save = save;
	}

	setDevice(device: Device): void {
		this.device = device;
	}

	show(screen: ScreenId): void {
		this.screen = screen;
		for (const [id, element] of Object.entries(this.screens)) element.hidden = id !== screen;
		if (screen === 'settings') {
			for (const key of ['master', 'sfx', 'music', 'shake'] as const) {
				byId<HTMLInputElement>(`set-${key}`).value = String(Math.round(this.save.settings[key] * 100));
			}
			byId<HTMLInputElement>('set-perf').checked = perfOverlay();
		}
		if (screen !== 'none') this.focusFirst();
		else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
	}

	openSettings(): void {
		this.settingsReturn = this.screen;
		this.show('settings');
	}

	openTutorial(): void {
		this.settingsReturn = this.screen;
		this.tutorialPage = 0;
		this.fillTutorial();
		this.show('tutorial');
	}

	openGarage(): void {
		this.garageReturn = this.screen;
		this.show('garage');
	}

	openDaily(view: DailyView): void {
		byId('daily-day').textContent = view.day;
		byId('daily-junction').textContent = view.junction;
		byId('daily-car').textContent = `You drive the ${view.car}`;
		byId<HTMLImageElement>('daily-picture').src = view.picture;
		byId('daily-streak').textContent = view.streak > 0 ? `${view.streak} ${view.streak === 1 ? 'day' : 'days'} in a row` : '';
		byId('daily-best').textContent = view.tries > 0 ? `Best today: ${formatMoney(view.best)} in ${view.tries} ${view.tries === 1 ? 'try' : 'tries'}` : 'Not played yet today.';
		byId('daily-headline').textContent = view.headline;
		byId('daily-play').textContent = view.tries > 0 ? 'Try again' : 'Play';
		const share = byId('daily-share');
		share.hidden = view.best === 0;
		share.textContent = 'Share';
		this.show('daily');
	}

	/** The note on the daily button of the title. */
	setDailyNote(text: string): void {
		byId('title-daily-note').textContent = text;
	}

	private buildToppers(): void {
		const list = byId('garage-toppers');
		const focused = list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.topper : undefined;
		list.replaceChildren();
		const add = (id: TopperId | undefined, name: string, open: boolean, note: string): void => {
			const item = document.createElement('li');
			const button = document.createElement('button');
			const picked = this.save.topper === id;
			button.type = 'button';
			button.className = 'button button--small' + (picked && open ? ' button--main' : '');
			button.dataset.topper = id ?? 'none';
			button.disabled = !open;
			button.setAttribute('aria-pressed', String(picked));
			button.textContent = name;
			if (note) {
				const small = document.createElement('small');
				small.textContent = note;
				button.append(small);
			}
			button.addEventListener('click', () => {
				this.handlers.sound('select');
				this.handlers.pickTopper(id);
			});
			item.append(button);
			list.append(item);
			if (focused === button.dataset.topper) button.focus();
		};
		add(undefined, 'None', true, '');
		for (const level of LEVELS) {
			const jobs = this.save.levels[level.id]?.jobs ?? [];
			const done = level.jobs.filter((_, i) => jobs[i]).length;
			const open = done === level.jobs.length;
			add(level.topper, TOPPERS[level.topper], open, open ? '' : `${level.name}: ${done} of ${level.jobs.length}`);
		}
	}

	buildGarage(cars: GarageCar[], bank: number, testMode: boolean): void {
		this.buildToppers();
		if (testMode || import.meta.env.DEV) byId('garage-test-row').hidden = false;
		byId('garage-bank').textContent = formatMoney(bank);
		byId<HTMLInputElement>('garage-test').checked = testMode;
		const list = byId('garage-cars');
		const focused = list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.car : undefined;
		list.replaceChildren();
		for (const car of cars) {
			const { spec } = car;
			const item = document.createElement('li');
			item.className = 'car' + (car.picked ? ' car--picked' : '');
			const bar = (label: string, value: number): string => `<div class="car__stat"><dt>${label}</dt><dd><span style="width:${Math.round(Math.max(0.08, Math.min(1, value)) * 100)}%"></span></dd></div>`;
			item.innerHTML = `
				<img class="car__picture" src="${car.picture}" alt="" width="360" height="180" />
				<h3 class="car__name">${spec.name}</h3>
				<p class="car__tagline">${spec.tagline}</p>
				<dl class="car__stats">${bar('Speed', (spec.speed - 0.7) / 0.5)}${bar('Weight', Math.sqrt(spec.mass / 6))}${bar('Steering', spec.steer / 1.25)}</dl>
				<p class="car__power"><strong>${spec.powerName}</strong> ${spec.powerText}</p>`;
			const button = document.createElement('button');
			button.type = 'button';
			button.dataset.car = car.id;
			const buy = !car.open;
			button.className = 'button button--small' + (car.picked ? '' : ' button--main');
			const short = spec.price - bank;
			button.textContent = car.picked ? 'Your car' : !buy ? 'Drive' : short > 0 ? `Need ${formatShort(short)} more` : `Buy for ${formatShort(spec.price)}`;
			button.disabled = buy && short > 0;
			button.addEventListener('click', () => {
				this.handlers.sound('select');
				if (buy) this.handlers.buyCar(car.id);
				else this.handlers.pickCar(car.id);
			});
			item.append(button);
			if (!car.owned) {
				const price = document.createElement('span');
				price.className = 'car__price';
				price.textContent = formatShort(spec.price);
				item.append(price);
			}
			list.append(item);
			if (focused === car.id) button.focus();
		}
	}

	/** Moves the focus between the buttons of the open screen. */
	move(direction: 'up' | 'down' | 'left' | 'right'): void {
		if (this.screen === 'none') return;
		const items = this.focusable();
		if (items.length === 0) return;
		const current = document.activeElement as HTMLElement;
		const index = items.indexOf(current);
		if (current instanceof HTMLInputElement && (direction === 'left' || direction === 'right')) {
			const step = Number(current.step) || 1;
			current.value = String(Number(current.value) + (direction === 'left' ? -step : step));
			current.dispatchEvent(new Event('input'));
			return;
		}
		if (index === -1) {
			items[0].focus();
			return;
		}
		const from = current.getBoundingClientRect();
		const cx = from.left + from.width / 2;
		const cy = from.top + from.height / 2;
		let best: HTMLElement | undefined;
		let bestScore = Infinity;
		for (const item of items) {
			if (item === current) continue;
			const box = item.getBoundingClientRect();
			const dx = box.left + box.width / 2 - cx;
			const dy = box.top + box.height / 2 - cy;
			const along = direction === 'up' ? -dy : direction === 'down' ? dy : direction === 'left' ? -dx : dx;
			const across = direction === 'up' || direction === 'down' ? Math.abs(dx) : Math.abs(dy);
			if (along < 4) continue;
			const score = along + across * 2.5;
			if (score < bestScore) {
				bestScore = score;
				best = item;
			}
		}
		if (best) {
			best.focus();
			best.scrollIntoView({ block: 'nearest' });
			this.handlers.sound('move');
		}
	}

	/** Presses the button that has the focus. For the gamepad. */
	confirm(): void {
		if (this.screen === 'none') return;
		const current = document.activeElement;
		if (current instanceof HTMLButtonElement && !current.disabled) current.click();
	}

	/** The "back" action of the open screen. */
	back(): void {
		switch (this.screen) {
			case 'select':
			case 'daily':
				this.handlers.sound('back');
				this.handlers.toTitle();
				break;
			case 'pause':
				this.handlers.resume();
				break;
			case 'settings':
				this.handlers.sound('back');
				this.show(this.settingsReturn);
				break;
			case 'tutorial':
				this.closeTutorial();
				break;
			case 'garage':
				this.handlers.sound('back');
				this.handlers.closeGarage(this.garageReturn);
				break;
			case 'results':
				this.handlers.toSelect();
				break;
		}
	}

	buildSelect(unlocked: number): void {
		const list = byId('select-cards');
		list.replaceChildren();
		LEVELS.forEach((level, index) => {
			const data = this.save.levels[level.id];
			const open = index < unlocked;
			const item = document.createElement('li');
			item.className = open ? 'card' : 'card card--locked';
			const done = level.goals.map((_, i) => data?.goals[i] === true);
			const pips = done.map((d) => (d ? '●' : '○')).join('');
			const facts = !open
				? 'Reach one goal in the junction before to open this one.'
				: data && data.best > 0
					? `Best <strong>${formatMoney(data.best)}</strong> · chain <strong>${data.bestChain}</strong>`
					: level.hint;
			item.innerHTML = `
				<div class="card__top">
					<span class="card__number">${index + 1}</span>
					<span class="card__name">${level.name}</span>
					<span class="card__pips" aria-label="${done.filter(Boolean).length} of ${done.length} goals">${pips}</span>
				</div>
				<p class="card__facts">${facts}${open ? carBests(data?.carBest) : ''}</p>
				${open ? `<ul class="card__jobs" aria-label="Odd jobs">${level.jobs.map((job, i) => `<li class="goal${data?.jobs?.[i] ? ' goal--done' : ''}"><span>${job.text}</span></li>`).join('')}</ul>` : ''}
				<div class="card__buttons"></div>`;
			const buttons = item.querySelector('.card__buttons') as HTMLElement;
			const play = document.createElement('button');
			play.type = 'button';
			play.className = 'button button--small button--main';
			play.textContent = open ? 'Play' : 'Locked';
			play.disabled = !open;
			play.addEventListener('click', () => {
				this.handlers.sound('select');
				this.handlers.play(index);
			});
			buttons.append(play);
			if (open && data?.replay) {
				const watch = document.createElement('button');
				watch.type = 'button';
				watch.className = 'button button--small';
				watch.textContent = 'Replay';
				watch.addEventListener('click', () => {
					this.handlers.sound('select');
					this.handlers.watch(index);
				});
				buttons.append(watch);
			}
			list.append(item);
		});
	}

	showResults(data: ResultsData): void {
		byId('results-tape').textContent = data.daily ? 'Daily crash' : data.wasReplay ? 'Replay' : `Crash report no. ${String(data.index + 1).padStart(3, '0')}`;
		byId('results-level').textContent = data.level.name;
		byId('results-money').textContent = formatMoney(data.stats.money);
		byId('results-headline').textContent = data.headline;
		byId('results-news').hidden = !data.hasNews;
		const daily = data.daily !== undefined;
		byId('results-jobs-part').hidden = daily;
		byId('results-goals').hidden = daily;
		byId('results-reroll').hidden = daily;
		byId('results-garage').hidden = daily;
		const share = byId('results-share');
		share.hidden = !daily || (data.daily?.best ?? 0) === 0;
		share.textContent = 'Share';
		byId('results-select').textContent = daily ? 'Daily page' : 'Junctions';
		const jobs = byId('results-jobs');
		jobs.replaceChildren();
		data.level.jobs.forEach((job, i) => {
			const item = document.createElement('li');
			item.className = 'goal' + (data.doneJobs[i] ? ' goal--done' : '') + (data.newJobs[i] ? ' goal--new' : '');
			const text = document.createElement('span');
			text.textContent = job.text;
			const value = document.createElement('span');
			value.className = 'goal__value';
			value.textContent = data.newJobs[i] ? `+${formatMoney(job.pay)}` : data.doneJobs[i] ? '' : jobCount(job, data.stats.facts);
			item.append(text, value);
			jobs.append(item);
		});
		const topper = byId('results-topper');
		topper.hidden = data.newTopper === '';
		topper.textContent = `All odd jobs done! New roof topper: ${data.newTopper}. Put it on in the garage.`;
		const best = byId('results-best');
		const sameTraffic = data.wasReplay || data.seedBest >= data.best ? '' : ` · on this traffic: ${formatMoney(data.seedBest)}`;
		best.textContent = data.daily ? `${data.newBest ? 'New best today!' : `Best today: ${formatMoney(data.daily.best)}`} · ${data.daily.tries} ${data.daily.tries === 1 ? 'try' : 'tries'} · ${data.daily.streak} ${data.daily.streak === 1 ? 'day' : 'days'} in a row` : data.newBest ? 'New best score!' : `Your best: ${formatMoney(data.best)}${sameTraffic}`;
		best.classList.toggle('report__best--new', data.newBest);
		const bank = byId('results-bank');
		bank.hidden = data.wasReplay;
		bank.textContent = `${formatMoney(data.stats.money)} goes to the bank: ${formatMoney(data.bank)}${data.daily ? '' : ` · Best with the ${data.carName}: ${formatMoney(data.carBest)}`}`;
		byId('results-chain').textContent = String(data.stats.bestChain);
		byId('results-wrecks').textContent = String(data.stats.wrecks);
		byId('results-bonus').textContent = String(data.stats.bonus.bus + data.stats.bonus.tanker + data.stats.bonus.barrel);
		this.fillGoals(byId('results-goals'), data.level.goals, data.stats, data.doneGoals, data.newGoals);

		const next = byId<HTMLButtonElement>('results-next');
		next.hidden = daily || data.index >= LEVELS.length - 1;
		next.disabled = !data.nextOpen;
		next.textContent = data.nextOpen ? 'Next junction' : 'Next: reach a goal';
		const replay = byId<HTMLButtonElement>('results-replay');
		replay.hidden = daily || !data.hasReplay;
		replay.onclick = () => {
			this.handlers.sound('select');
			this.handlers.watch(data.index);
		};
		this.show('results');
		if (data.nextOpen && data.newGoals.some(Boolean) && !next.hidden) next.focus();
	}

	setHud(visible: boolean, level?: LevelDef, replay = false, daily = false): void {
		this.hud.hidden = !visible;
		byId('pause-reroll').hidden = daily;
		byId('hud-jobs').hidden = replay || daily;
		// The goals belong to the junction. The daily crash has none.
		this.goals.hidden = daily;
		byId('hud-replay').hidden = !replay;
		if (level) {
			this.hudLevel = level;
			byId('hud-level').textContent = level.name;
			this.shown.goals = '';
			this.shown.jobs = '';
			this.shown.money = -1;
			this.shown.moneyValue = 0;
			this.pops.replaceChildren();
			this.banner.hidden = true;
		}
	}

	updateHud(state: HudState, dt: number): void {
		const shown = this.shown;
		// The money counts up fast to the real value.
		shown.moneyValue += (state.money - shown.moneyValue) * Math.min(1, dt * 12);
		if (Math.abs(state.money - shown.moneyValue) < 10) shown.moneyValue = state.money;
		const money = Math.round(shown.moneyValue / 10) * 10;
		if (money !== shown.money) {
			shown.money = money;
			this.money.textContent = formatMoney(money);
		}

		if (state.multiplier !== shown.mult) {
			if (state.multiplier > shown.mult) restart(this.mult, 'hud__mult--bump');
			shown.mult = state.multiplier;
			this.mult.textContent = `×${state.multiplier}`;
			this.mult.style.setProperty('--grow', String(1 + Math.min(11, state.multiplier - 1) * 0.07));
		}
		this.chain.dataset.on = String(state.chain > 0);
		this.chainLabel.textContent = state.chain > 0 ? `chain ${state.chain}` : 'chain';
		this.chainFill.style.transform = `scaleX(${Math.max(0, Math.min(1, state.chainLeft))})`;

		this.meterFill.style.transform = `scaleX(${Math.max(0, Math.min(1, state.meter))})`;
		this.meter.classList.toggle('hud__meter--live', state.meterLive);
		this.meter.classList.toggle('hud__meter--empty', state.meter <= 0);

		const seconds = Math.max(0, Math.ceil(state.timeLeft));
		if (seconds !== shown.time) {
			shown.time = seconds;
			this.time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
			this.time.classList.toggle('hud__time--low', seconds <= 5);
		}
		if (state.prompt !== shown.prompt) {
			shown.prompt = state.prompt;
			this.prompt.textContent = state.prompt;
		}
		this.settle.hidden = state.settle < 0;
		if (state.settle >= 0) this.settleFill.style.transform = `scaleX(${state.settle})`;
		this.launchButton.hidden = !state.showLaunch;
		this.breakerButton.hidden = !state.showBreaker;
		this.rerollButton.hidden = !state.showReroll;
		const ready = state.breakerCharge >= 1;
		const breakerText = ready ? state.breakerHint : state.breakerUsed ? 'Used' : `Wreck cars to charge: ${Math.floor(state.breakerCharge * 100)}%`;
		if (breakerText !== shown.breakerText) {
			shown.breakerText = breakerText;
			this.breakerButton.innerHTML = `Crashbreaker<small>${breakerText}</small>`;
			this.breakerButton.style.setProperty('--charge', `${state.breakerCharge * 100}%`);
			this.breakerButton.classList.toggle('hud__action--charging', !ready);
		}

		this.carButton.hidden = !state.showReroll;
		if (state.carName !== shown.car) {
			shown.car = state.carName;
			this.carButton.textContent = `Car: ${state.carName}`;
		}
		this.powerButton.hidden = !state.showPower;
		const powerKey = `${state.powerName}|${state.powerText}|${state.powerCharge.toFixed(2)}|${state.powerReady}`;
		if (state.showPower && powerKey !== shown.power) {
			shown.power = powerKey;
			this.powerButton.innerHTML = `${state.powerName}<small>${state.powerText}</small>`;
			// A full bar that cannot be used yet looks empty, so a lit button always means "press me".
			this.powerButton.style.setProperty('--charge', `${state.powerReady || state.powerCharge < 1 ? state.powerCharge * 100 : 0}%`);
			this.powerButton.classList.toggle('hud__action--charging', !state.powerReady);
		}

		if (this.hud.dataset.phase !== state.phase) this.hud.dataset.phase = state.phase;
		if (state.secret !== shown.secret) {
			shown.secret = state.secret;
			byId('hud-secret').textContent = state.secret;
		}
		if (this.hudLevel) this.fillHudJobs(this.hudLevel, state.stats);
		if (this.hudLevel) {
			const key = this.hudLevel.goals.map((goal) => (goalDone(goal, state.stats) ? '1' : '0')).join('');
			if (key !== shown.goals) {
				shown.goals = key;
				const done = this.hudLevel.goals.map((goal) => goalDone(goal, state.stats));
				this.fillGoals(this.goals, this.hudLevel.goals, state.stats, done, done.map(() => false));
			}
		}
	}

	/** The odd jobs that the player has not done yet, with how far this run is. */
	private fillHudJobs(level: LevelDef, stats: RunStats): void {
		const saved = this.save.levels[level.id]?.jobs ?? [];
		const open = level.jobs.filter((_, i) => !saved[i]);
		const rows = open.map((job) => {
			const lost = jobLost(job, stats.facts, stats.car);
			return { text: job.text, count: lost ? '' : jobCount(job, stats.facts), state: lost ? ' goal--lost' : jobDone(job, stats.facts, stats.car) ? ' goal--done' : '' };
		});
		const key = rows.map((row) => `${row.count}${row.state}`).join('|') + level.id;
		if (key === this.shown.jobs) return;
		this.shown.jobs = key;
		byId('hud-jobs').replaceChildren(
			...rows.map((row) => {
				const item = document.createElement('li');
				item.className = `goal${row.state}`;
				const text = document.createElement('span');
				text.textContent = row.text;
				const count = document.createElement('span');
				count.className = 'goal__value';
				count.textContent = row.count;
				item.append(text, count);
				return item;
			}),
		);
	}

	/** Moves the "You" tag, with the angle of its arrow in degrees. */
	tag(at: { x: number; y: number; angle: number } | undefined): void {
		this.you.hidden = at === undefined;
		if (!at) return;
		this.you.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
		this.you.style.setProperty('--turn', `${at.angle.toFixed(0)}deg`);
	}

	/** Shows money at a place of the screen, for a hit. */
	pop(x: number, y: number, text: string, detail: string, kind: 'hit' | 'bonus' | 'blast'): void {
		if (this.pops.childElementCount > 24) this.pops.firstElementChild?.remove();
		const element = document.createElement('p');
		element.className = kind === 'hit' ? 'pop' : `pop pop--${kind}`;
		element.style.left = `${x}px`;
		element.style.top = `${y}px`;
		element.textContent = text;
		if (detail) {
			const small = document.createElement('small');
			small.textContent = detail;
			element.append(small);
		}
		element.addEventListener('animationend', () => element.remove());
		this.pops.append(element);
	}

	/** Shows a large word in the middle of the screen for a moment. */
	flash(text: string): void {
		this.banner.textContent = text;
		this.banner.hidden = false;
		restart(this.banner, 'hud__banner');
	}

	private fillGoals(list: HTMLElement, goals: GoalDef[], stats: RunStats, done: boolean[], fresh: boolean[]): void {
		list.replaceChildren();
		goals.forEach((goal, i) => {
			const item = document.createElement('li');
			item.className = 'goal' + (done[i] ? ' goal--done' : '') + (fresh[i] ? ' goal--new' : '');
			const value = goalValue(goal, stats);
			const text = document.createElement('span');
			text.textContent = goalText(goal) + (fresh[i] ? ' (new)' : '');
			const count = document.createElement('span');
			count.className = 'goal__value';
			count.textContent = goal.kind === 'money' ? formatMoney(value) : `${value} / ${goal.target}`;
			item.append(text, count);
			list.append(item);
		});
	}

	private fillTutorial(): void {
		const page = TUTORIAL[this.tutorialPage];
		byId('tutorial-count').textContent = `${this.tutorialPage + 1} of ${TUTORIAL.length}`;
		byId('tutorial-title').textContent = page.title;
		byId('tutorial-text').textContent = page.text;
		const keys = byId('tutorial-keys');
		keys.replaceChildren();
		for (const [key, what] of page.keys[this.device]) {
			const dt = document.createElement('dt');
			dt.textContent = key;
			const dd = document.createElement('dd');
			dd.textContent = what;
			keys.append(dt, dd);
		}
		byId('tutorial-next').textContent = this.tutorialPage === TUTORIAL.length - 1 ? 'Got it' : 'Next';
	}

	private turnTutorial(): void {
		if (this.tutorialPage >= TUTORIAL.length - 1) {
			this.closeTutorial();
			return;
		}
		this.tutorialPage++;
		this.fillTutorial();
	}

	private closeTutorial(): void {
		this.show(this.settingsReturn === 'tutorial' ? 'none' : this.settingsReturn);
		this.handlers.tutorialClosed();
	}

	private focusable(): HTMLElement[] {
		if (this.screen === 'none') return [];
		return Array.from(this.screens[this.screen].querySelectorAll<HTMLElement>('button:not(:disabled):not([hidden]), input'));
	}

	private focusFirst(): void {
		const first = this.focusable()[0];
		if (first) first.focus({ preventScroll: true });
	}
}

/** Large money in a short form, such as $2.5M. */
function formatShort(value: number): string {
	if (value >= 1_000_000) return `$${Number((value / 1_000_000).toFixed(value < 10_000_000 ? 2 : 1))}M`;
	if (value >= 1000) return `$${Math.ceil(value / 1000)}K`;
	return formatMoney(value);
}

/** The best score of each car that played a junction. */
function carBests(best: Partial<Record<CarId, number>> | undefined): string {
	const parts = (Object.keys(CONFIG.cars) as CarId[]).filter((id) => (best?.[id] ?? 0) > 0).map((id) => `${CONFIG.cars[id].name} ${formatShort(best?.[id] ?? 0)}`);
	return parts.length > 0 ? `<br />${parts.join(' · ')}` : '';
}

/** Starts a CSS animation of an element again. */
function restart(element: HTMLElement, name: string): void {
	element.classList.remove(name);
	void element.offsetWidth;
	element.classList.add(name);
}
