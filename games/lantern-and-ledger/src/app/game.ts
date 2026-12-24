/** Runs the day: which page is open, and what each command does. */
import { customerOf } from '../core/customers.ts';
import { buyTonic, buyUpgrade, closeShop, dayRandom, gearFor, newLedger, nextCustomer, openShop, payDebt, sell } from '../core/ledger.ts';
import { itemOf } from '../core/items.ts';
import { act, chanceHere, COST, feelsDraught, fightRound, headHome, oilHome, retreat, settleOffer, startRun, step, turn, type FightAction, type Run, type RunEvent } from '../core/run.ts';
import { ask, meet, moodAt, show, type Deal } from '../core/trade.ts';
import type { UpgradeId } from '../core/upgrades.ts';
import { createRandom, type Random } from '../sculpt/random.ts';
import type { Sound } from '../sound/sound.ts';
import { askLabel, homePage, moodText, morningPage, nightPage, ruinPage, SHEETS, titlePage, type SheetName } from '../ui/pages.ts';
import type { Pictures } from '../ui/parts.ts';
import type { Look } from '../view/look.ts';
import type { Ruin } from '../world/ruin.ts';
import type { Shop } from '../world/shop.ts';
import type { Curtain } from './curtain.ts';
import { HINTS, type HintId } from './hints.ts';
import { perform } from './perform.ts';
import { writeSave, type Save, type Settings } from './save.ts';
import { describe } from './words.ts';

export type Mode = 'title' | 'morning' | 'ruin' | 'home' | 'shop';

export interface GameParts {
	save: Save;
	pictures: Pictures;
	ruin: Ruin;
	shop: Shop;
	sound: Sound;
	look: Look;
	curtain: Curtain;
	/** Puts a page on the table. */
	draw(html: string): void;
	/** Changes only the words by the price slider, so the slider keeps its grip. */
	drawPrice(price: number, mood: string, ask: string): void;
	/** Shows a line over the view. */
	say(text: string, isHint?: boolean): void;
	showPlace(place: 'ruin' | 'shop'): void;
	fold: { reading(): string; pretend(): string; pretendNext(): void };
}

export interface Game {
	readonly mode: Mode;
	readonly isFighting: boolean;
	readonly hasSheet: boolean;
	command(name: string, arg?: string): void;
	setPrice(price: number): void;
	changeSettings(change: Partial<Settings>): void;
	/** Bent means down in the ruin. Flat means home. */
	foldChanged(isBent: boolean): void;
	refresh(): void;
}

export function createGame(parts: GameParts): Game {
	const { save, pictures, ruin, shop, sound, look, curtain, draw, drawPrice, say, showPlace, fold } = parts;
	let mode: Mode = 'title';
	let sheet: SheetName | undefined;
	let run: Run | undefined;
	let deal: Deal | undefined;
	let price = 0;
	let reply: string | undefined;
	let farewell: string | undefined;
	let luck: Random = createRandom(1);
	/** True while an event is shown. The player waits. */
	let isPerforming = false;

	// --- Pages ---------------------------------------------------------------------

	const page = (): string => {
		if (sheet) return SHEETS[sheet]({ settings: save.settings, reading: fold.reading(), pretend: fold.pretend(), ledger: save.ledger, run });
		switch (mode) {
			case 'title': return titlePage(save.ledger);
			case 'morning': return morningPage(save.ledger!);
			case 'ruin': return ruinPage(run!, pictures);
			case 'home': return homePage(run!.ending!, run!.bag, pictures);
			case 'shop': return nightPage({ ledger: save.ledger!, deal: deal!, price, farewell, reply }, pictures);
		}
	};
	const refresh = () => draw(page());
	const keep = () => writeSave(save);

	const hint = (id: HintId): boolean => {
		if (save.seenHints.includes(id)) return false;
		save.seenHints.push(id);
		keep();
		say(HINTS[id], true);
		return true;
	};

	// --- Moving between places --------------------------------------------------------

	const openTitle = () => {
		curtain.drop(() => {
			mode = 'title';
			sheet = undefined;
			run = undefined;
			ruin.enter(startRun(createRandom(5), 1, { fullOil: 100, power: 5, tonics: 0 }));
			look.face(0);
			showPlace('ruin');
			sound.setMood('morning');
			say('');
			refresh();
		});
	};

	const openMorning = () => {
		curtain.drop(() => {
			mode = 'morning';
			run = undefined;
			shop.setNight(false);
			shop.welcome();
			shop.putOut();
			showPlace('shop');
			sound.setMood('morning');
			say('');
			refresh();
		});
	};

	const goDown = () => {
		const ledger = save.ledger!;
		run = startRun(dayRandom(ledger, 2), ledger.day, gearFor(ledger));
		const next = run;
		sound.cue('homeDoor');
		curtain.drop(() => {
			mode = 'ruin';
			sheet = undefined;
			ruin.enter(next);
			look.face(next.heading);
			showPlace('ruin');
			sound.setMood('ruin');
			say(`Day ${ledger.day}. The door closes behind you.`);
			hint('walk');
			refresh();
		});
	};

	const comeHome = () => {
		curtain.drop(() => {
			mode = 'home';
			sheet = undefined;
			sound.cue('homeDoor');
			shop.setNight(true);
			shop.welcome();
			shop.putOut();
			showPlace('shop');
			sound.setMood('night');
			say('');
			refresh();
		});
	};

	// --- The ruin --------------------------------------------------------------------

	const walkHints = () => {
		if (!run || run.ending) return;
		if (run.offered.length) hint('bag');
		else if (run.fight) hint('fight');
		else if (feelsDraught(run)) hint('draught') || say('The flame leans toward this wall.');
		else if (run.oil <= oilHome(run) + COST.step * 3) hint('lowOil');
	};

	const play = async (events: RunEvent[]) => {
		if (!run || !events.length) return;
		const current = run;
		isPerforming = true;
		if (events.some((event) => event.kind === 'met')) sound.setMood('fight');
		if (events.every((event) => event.kind === 'turned' || event.kind === 'stepped')) say('');
		if (!events.some((event) => event.kind === 'met')) refresh();
		await perform(events, current, { ruin, sound, say: (event) => { const text = describe(event); if (text) say(text); } });
		isPerforming = false;
		if (current !== run) return;
		ruin.showMove(run.fight?.move.kind);
		if (run.ending) return comeHome();
		sound.setMood(run.fight ? 'fight' : 'ruin');
		refresh();
		walkHints();
	};

	const isWalking = () => mode === 'ruin' && !sheet && !isPerforming && !run?.fight && !run?.offered.length;
	const turnTo = (direction: 1 | -1) => {
		if (!isWalking()) return;
		look.turn(direction);
		void play(turn(run!, direction));
	};

	// --- The shop --------------------------------------------------------------------

	const openNight = () => {
		const ledger = save.ledger!;
		mode = 'shop';
		luck = dayRandom(ledger, 3 + ledger.night!.turn);
		shop.setNight(true);
		welcomeCustomer();
	};

	const welcomeCustomer = () => {
		const { requests, night } = save.ledger!;
		deal = meet(requests[night!.turn]);
		farewell = undefined;
		reply = undefined;
		shop.putOut();
		shop.welcome(deal.request.customer);
		sound.cue('doorBell');
		refresh();
		hint('offer') || say('');
	};

	const setPrice = (next: number) => {
		if (!deal?.item) return;
		price = next;
		shop.showMood(moodAt(deal, price));
		drawPrice(price, moodText(deal, price), askLabel(price));
	};

	const offer = (place: number) => {
		const item = save.ledger!.stock[place];
		if (!deal || !item) return;
		show(deal, item, luck);
		reply = undefined;
		shop.putOut(item);
		sound.cue('putDown');
		setPrice(itemOf(item).value);
		refresh();
		hint('price') || say('');
	};

	const agree = (paid: number) => {
		const { replies } = customerOf(deal!.request.customer);
		sell(save.ledger!, deal!.item!, paid);
		farewell = replies.thanks;
		shop.handOver();
		shop.showMood('pleased');
		sound.cue('coins');
		say(`Sold for ${paid}.`);
		keep();
		refresh();
	};

	const askPrice = () => {
		if (!deal?.item || farewell) return;
		const { replies } = customerOf(deal.request.customer);
		const outcome = ask(deal, price, luck);
		if (outcome === 'sold') return agree(price);
		sound.cue('refuse');
		shop.showMood('insulted');
		if (outcome === 'left') farewell = replies.leaves;
		else reply = `Too much. I would give ${deal.counter}.`;
		refresh();
	};

	const callNext = () => {
		const ledger = save.ledger!;
		if (!ledger.night) return;
		const hasMore = nextCustomer(ledger);
		if (hasMore) {
			keep();
			return welcomeCustomer();
		}
		closeShop(ledger);
		keep();
		openMorning();
	};

	// --- Commands --------------------------------------------------------------------

	const buy = (isDone: boolean) => {
		sound.cue(isDone ? 'buy' : 'bump');
		keep();
		refresh();
	};
	const openSheet = (name: SheetName) => {
		if (name === 'goHome' && !isWalking()) return;
		sheet = name;
		sound.cue('page');
		refresh();
	};
	const closeSheet = () => {
		sheet = undefined;
		sound.cue('page');
		refresh();
	};

	const COMMANDS: Record<string, (arg: string) => void> = {
		newGame() {
			save.ledger = newLedger(Math.floor(Math.random() * 1e9));
			sheet = undefined;
			keep();
			openMorning();
		},
		continue() {
			if (!save.ledger) return;
			if (!save.ledger.night) return openMorning();
			curtain.drop(() => {
				showPlace('shop');
				sound.setMood('night');
				openNight();
			});
		},
		toTitle: openTitle,
		sheet: (name) => openSheet(name as SheetName),
		closeSheet,
		pause: () => (sheet ? closeSheet() : mode !== 'title' && openSheet('pause')),
		pretendFold: () => fold.pretendNext(),

		goDown,
		buyUpgrade: (id) => buy(buyUpgrade(save.ledger!, id as UpgradeId)),
		buyTonic: () => buy(buyTonic(save.ledger!)),
		payDebt() {
			if (!payDebt(save.ledger!)) return;
			keep();
			sheet = 'debtPaid';
			sound.cue('debtPaid');
			refresh();
		},

		turnLeft: () => turnTo(1),
		turnRight: () => turnTo(-1),
		act: () => { if (isWalking()) void play(act(run!)); },
		/** Walks on, or uses what is in front. It never spends oil on a bare wall, and never ends the day by accident. */
		forward() {
			if (!isWalking()) return;
			const chance = chanceHere(run!);
			if (chance === 'home') return openSheet('goHome');
			void play(chance === 'search' ? step(run!) : act(run!));
		},
		stepBack: () => { if (isWalking()) void play(step(run!, true)); },
		fight: (action) => { if (mode === 'ruin' && !sheet && !isPerforming) void play(fightRound(run!, action as FightAction)); },
		retreat: () => { if (mode === 'ruin' && !sheet && !isPerforming) void play(retreat(run!)); },
		swap(place) {
			if (!run?.offered.length || isPerforming) return;
			settleOffer(run, place === 'none' ? undefined : Number(place));
			sound.cue('putDown');
			say('');
			refresh();
		},
		goHome() {
			sheet = undefined;
			if (isWalking()) void play(headHome(run!));
		},
		/** The Tab key: the same as folding, for screens that do not fold. */
		changePlace() {
			if (mode === 'morning' && !sheet) goDown();
			else if (mode === 'ruin') openSheet('goHome');
		},

		openShop() {
			openShop(save.ledger!, run!.bag, run!.tonics);
			run = undefined;
			keep();
			openNight();
		},
		offer: (place) => offer(Number(place)),
		putBack() {
			deal!.item = undefined;
			shop.putOut();
			shop.showMood('calm');
			refresh();
		},
		ask: askPrice,
		takeCounter: () => { if (deal?.counter && !farewell) agree(deal.counter); },
		sendAway() {
			farewell = 'Another night, then.';
			refresh();
		},
		nextCustomer: callNext,
	};

	openTitle();
	return {
		get mode() { return mode; },
		get isFighting() { return mode === 'ruin' && Boolean(run?.fight) && !sheet; },
		get hasSheet() { return Boolean(sheet); },
		command(name, arg = '') {
			// Nothing happens in the dark between two places.
			if (!curtain.isClosing) COMMANDS[name]?.(arg);
		},
		setPrice,
		changeSettings(change) {
			Object.assign(save.settings, change);
			sound.setLevels(save.settings);
			keep();
		},
		foldChanged(isBent) {
			if (isBent && mode === 'morning') return goDown();
			if (isBent || !isWalking()) return refresh();
			if (save.settings.asksBeforeHome) openSheet('goHome');
			else void play(headHome(run!));
		},
		refresh,
	};
}
