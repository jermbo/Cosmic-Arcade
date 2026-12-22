import { icon } from '../../ui/icons.ts';
import { CHARMS } from '../data/charms.ts';
import { NUMBERS } from '../data/numbers.ts';
import { TRICKS } from '../data/tricks.ts';
import { bossOf, tableName } from '../run.ts';
import { streakMult } from '../scoring.ts';
import type { KlonkTable } from '../table.ts';
import type { CoachSpot } from '../tutorial.ts';
import { esc } from './html.ts';

// The Klonk HUD: the bar on top (goal, pass, Coins, deck) and the bar below (streak, Charms, Tricks, Cash out).
// It only draws: taps on its buttons reach the view through their data-act, data-charm and data-trick.

export const HUD_TOP_HTML = `
	<header class="hud klonk-hud">
		<button class="hud-btn hud-btn--pause" data-act="pause" aria-label="Pause (P)">${icon('pause')}<span>Menu</span></button>
		<div class="kh-goal">
			<small data-table></small>
			<b><span data-score>0</span><span class="kh-goal__of"> / <span data-target>0</span></span></b>
			<i class="kh-goal__bar" aria-hidden="true"><i data-fill></i></i>
		</div>
		<div class="kh-stat" data-pass-box><small>Pass</small><b data-pass>1/3</b></div>
		<div class="kh-stat kh-stat--coins"><small>Coins</small><b data-coins>0</b></div>
		<button class="kh-stat kh-stat--deck" data-act="deck" aria-label="Your deck"><small>Deck</small><b data-deck>0</b></button>
	</header>`;

export const HUD_BAR_HTML = `
	<footer class="klonk-bar">
		<div class="kb-streak" data-streak aria-live="off">
			<small>Streak <span class="kb-flags" data-flags></span></small>
			<b><span data-points>0</span><i>×</i><span data-mult>0</span></b>
		</div>
		<div class="kb-slots">
			<div class="kb-charms" aria-label="Charms"></div>
			<div class="kb-tricks" aria-label="Tricks"></div>
		</div>
		<div class="kb-actions">
			<button class="btn btn--primary kb-cash" data-act="cash" hidden>Cash out</button>
			<button class="btn kb-finish" data-act="finish" hidden>${icon('redo')}<span>Finish</span></button>
		</div>
	</footer>`;

/** Set text only when it changed, so a still HUD does no work. */
function setText(el: HTMLElement, text: string) {
	if (el.textContent !== text) el.textContent = text;
}

/** Replay a short CSS "bump" on an element. */
export function bump(el: HTMLElement) {
	el.classList.remove('is-bump');
	void el.offsetWidth;
	el.classList.add('is-bump');
}

export class KlonkHud {
	readonly goal: HTMLElement;
	readonly score: HTMLElement;
	readonly streak: HTMLElement;
	readonly passBox: HTMLElement;
	readonly cash: HTMLButtonElement;
	readonly bar: HTMLElement;
	private q: Record<'table' | 'target' | 'fill' | 'pass' | 'coins' | 'deck' | 'points' | 'mult' | 'flags' | 'charms' | 'tricks', HTMLElement>;
	private finish: HTMLButtonElement;
	/** The Charms and Tricks last drawn, so the slots redraw only when they change. */
	private slotsKey = '';

	/** `root` holds HUD_TOP_HTML and HUD_BAR_HTML. */
	constructor(root: HTMLElement) {
		const query = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
		this.goal = query('.kh-goal');
		this.score = query('[data-score]');
		this.streak = query('[data-streak]');
		this.passBox = query('[data-pass-box]');
		this.cash = query('[data-act="cash"]');
		this.finish = query('[data-act="finish"]');
		this.bar = query('.klonk-bar');
		this.q = {
			table: query('[data-table]'),
			target: query('[data-target]'),
			fill: query('[data-fill]'),
			pass: query('[data-pass]'),
			coins: query('[data-coins]'),
			deck: query('[data-deck]'),
			points: query('[data-points]'),
			mult: query('[data-mult]'),
			flags: query('[data-flags]'),
			charms: query('.kb-charms'),
			tricks: query('.kb-tricks'),
		};
	}

	/** Draw the slots again on the next refresh: a new table. */
	reset() {
		this.slotsKey = '';
	}

	refresh(table: KlonkTable) {
		this.drawGoal(table);
		this.drawStats(table);
		this.drawStreak(table);
		this.cash.hidden = !table.canCashOut();
		this.finish.hidden = !table.session.canFinish() || table.ended;
		this.drawSlots(table);
	}

	/** The element the tutorial coach points at. */
	spotOf(spot: Exclude<CoachSpot, null>): HTMLElement {
		const spots = { score: this.goal, streak: this.streak, passes: this.passBox, cash: this.cash };
		return spots[spot];
	}

	private drawGoal(table: KlonkTable) {
		const boss = bossOf(table.run);
		const score = table.progress.score;
		setText(this.q.table, `${tableName(table.run)}${boss ? ` · Boss: ${boss.name}` : ''}`);
		setText(this.score, String(score));
		setText(this.q.target, String(table.target));
		this.q.fill.style.transform = `scaleX(${Math.min(1, score / table.target)})`;
		const withStreak = Math.min(1, (score + table.streakValue()) / table.target);
		this.q.fill.parentElement!.style.setProperty('--live', String(withStreak));
	}

	private drawStats(table: KlonkTable) {
		const { pass, passes } = table.progress;
		setText(this.q.pass, `${Math.min(pass, passes)}/${passes}`);
		this.passBox.classList.toggle('is-low', table.passesLeft === 0);
		setText(this.q.coins, String(table.run.coins));
		setText(this.q.deck, `${Object.keys(table.run.upgrades).length}★`);
	}

	private drawStreak(table: KlonkTable) {
		const progress = table.progress;
		setText(this.q.points, String(progress.streak.points));
		setText(this.q.mult, String(streakMult(progress.streak)));
		this.streak.classList.toggle('is-live', progress.streak.cards > 0);
		const flags = [progress.hold && 'Hold', progress.carry > 0 && 'Second Wind', progress.anyColor && 'Any Color'].filter(Boolean);
		setText(this.q.flags, flags.length ? `· ${flags.join(' · ')}` : '');
	}

	private drawSlots(table: KlonkTable) {
		const run = table.run;
		const muzzled = table.progress.muzzled;
		const key = `${run.charms.join()}|${run.tricks.join()}|${muzzled}`;
		if (key === this.slotsKey) return;
		this.slotsKey = key;
		this.q.charms.innerHTML = Array.from({ length: NUMBERS.charmSlots }, (_, i) => charmChip(run.charms[i], muzzled)).join('');
		this.q.tricks.innerHTML = Array.from({ length: NUMBERS.trickSlots }, (_, i) => trickButton(run.tricks[i], i)).join('');
	}
}

function charmChip(id: string | undefined, muzzled: string | null): string {
	const charm = id ? CHARMS[id] : null;
	if (!charm) return `<span class="kb-chip kb-chip--empty" aria-hidden="true"></span>`;
	const name = esc(charm.name);
	return `<button class="kb-chip kb-chip--${charm.rarity}${id === muzzled ? ' is-muzzled' : ''}" data-charm="${id}" aria-label="Charm: ${name}">${name}</button>`;
}

function trickButton(id: string | undefined, slot: number): string {
	const trick = id ? TRICKS[id] : null;
	if (!trick) return `<span class="kb-trick kb-trick--empty" aria-hidden="true">Trick</span>`;
	const name = esc(trick.name);
	return `<button class="kb-trick" data-trick="${slot}" aria-label="Trick: ${name}">${name}</button>`;
}
