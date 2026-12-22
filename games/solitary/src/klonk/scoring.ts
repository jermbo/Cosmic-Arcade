import type { CardDef, Suit } from '../core/cards.ts';
import type { BossEffect } from './data/bosses.ts';
import type { CharmEffect } from './data/charms.ts';
import { NUMBERS } from './data/numbers.ts';
import type { UpgradeEffect } from './data/upgrades.ts';

/** The cards sent home in one pass through the stock. Turning the stock over cashes it in: points × mult. */
export interface Streak {
	cards: number;
	points: number;
	/** Added mult: +1 for each card home, more from Charms. */
	mult: number;
	/** Multiplies the added mult: Glass. */
	factor: number;
	clears: number;
	/** The suit run in a row, for Suit Run. */
	suit: Suit | null;
	suitCount: number;
}

export function newStreak(): Streak {
	return { cards: 0, points: 0, mult: 0, factor: 1, clears: 0, suit: null, suitCount: 0 };
}

/** What is in play for this table: the active Charms and the boss twist. */
export interface ScoreContext {
	charms: CharmEffect[];
	boss: BossEffect | null;
	random: () => number;
}

/** Things that happen when a card goes home, for the HUD and sounds. */
export interface HomeResult {
	/** Points the card added. */
	points: number;
	coins: number;
	glassBroke: boolean;
	lucky: boolean;
}

export function streakMult(streak: Streak): number {
	return Math.round(streak.mult * streak.factor * 10) / 10;
}

/** What the streak adds to the score if it cashes in now. */
export function streakValue(streak: Streak, ctx: ScoreContext): number {
	let factor = 1;
	for (const c of ctx.charms) if (c.kind === 'longStreak' && streak.cards >= c.minCards) factor *= c.factor;
	return Math.round(streak.points * streak.mult * streak.factor * factor);
}

/** Coins the streak pays when it cashes in (Penny Jar). */
export function streakCoins(streak: Streak, ctx: ScoreContext): number {
	let coins = 0;
	for (const c of ctx.charms) if (c.kind === 'streakCoins' && streak.cards >= c.minCards) coins += c.coins;
	return coins;
}

/** A card goes home. Changes the streak, and returns what else happened. */
export function cardHome(streak: Streak, card: CardDef, upgrade: UpgradeEffect | null, ctx: ScoreContext): HomeResult {
	const result: HomeResult = { points: 0, coins: 0, glassBroke: false, lucky: false };
	const boss = ctx.boss;
	let points = card.rank;
	let mult = 1;
	for (const c of ctx.charms) {
		if (c.kind === 'suitPoints' && c.suits.includes(card.suit)) points += c.points;
		if (c.kind === 'rankPointsTimes' && card.rank >= c.min && card.rank <= c.max) points *= c.times;
		if (c.kind === 'rankMult' && card.rank >= c.min && card.rank <= c.max) mult += c.mult;
	}
	if (upgrade?.kind === 'stone') points += upgrade.points;
	if (boss?.kind === 'suitNoPoints' && boss.suits.includes(card.suit)) points = 0;
	streak.cards++;
	streak.points += points;
	result.points = points;
	streak.mult += mult;

	if (streak.suit === card.suit) streak.suitCount++;
	else {
		streak.suit = card.suit;
		streak.suitCount = 1;
	}
	for (const c of ctx.charms) {
		if (c.kind === 'suitRun' && streak.suitCount > 0 && streak.suitCount % c.length === 0) streak.mult += c.mult;
	}

	if (upgrade?.kind === 'coins') result.coins += upgrade.coins;
	if (upgrade?.kind === 'glass') {
		streak.factor *= upgrade.factor;
		result.glassBroke = ctx.random() < upgrade.breakChance;
	}
	if (upgrade?.kind === 'lucky' && ctx.random() < upgrade.chance) {
		streak.mult += upgrade.mult;
		result.lucky = true;
	}
	return result;
}

/** A face-down card turned up. */
export function cardFlipped(streak: Streak, ctx: ScoreContext) {
	streak.points += NUMBERS.flipPoints;
	for (const c of ctx.charms) if (c.kind === 'flipMult') streak.mult += c.mult;
}

/** A column emptied for the first time this table. */
export function columnCleared(streak: Streak, ctx: ScoreContext) {
	streak.clears++;
	if (ctx.boss?.kind === 'noClears') return;
	let mult = NUMBERS.clearMult;
	for (const c of ctx.charms) if (c.kind === 'clearMult') mult = Math.max(mult, c.mult);
	streak.mult += mult;
}
