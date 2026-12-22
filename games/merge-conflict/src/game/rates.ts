import { BUG_KINDS, PRODUCTS, WORKERS, type ProductId, type WorkerId } from '#catalog';
import { AWAY, BUGS, IPO, TAP } from '#config/progression/pace.ts';
import { teamSize } from './company.ts';
import { jobRules, productBoosts } from './jobs.ts';
import { milestoneMult } from './prices.ts';
import type { GameState } from './types.ts';
import { upgradeTotals } from './upgrades.ts';

/** Each number that follows from the state, for one moment. */
export interface Rates {
	/** Code each second from the team. */
	code: number;
	workerCode: Record<WorkerId, number>;
	/** Times the base output, for one person of each kind: milestones and upgrades. */
	workerPower: Record<WorkerId, number>;
	/** Bugs each second that testers squash. */
	testing: number;
	/** Bugs each second that developers fix on the side. */
	fixing: number;
	/** The part that designers add to income. */
	designBonus: number;
	/** Money each second with no bugs. Invoices count as their average. */
	grossIncome: number;
	/** Money each second now. */
	income: number;
	productIncome: Record<ProductId, number>;
	/** The part of income that live bugs take. */
	bugPenalty: number;
	/** Seconds between new bugs. Infinity means that none come. */
	bugInterval: number;
	bountyMult: number;
	/** Code for one tap now. */
	tap: number;
	prestige: number;
	awayEfficiency: number;
}

export function prestigeMult(shares: number): number {
	return 1 + shares * IPO.bonusPerShare;
}

/** Seconds of away time that count, for a company with this many IPOs behind it. */
export function awayLimit(ipos: number): number {
	return Math.min(AWAY.maxSeconds, AWAY.baseSeconds + ipos * AWAY.perIpoSeconds);
}

export function rates(game: GameState): Rates {
	const mult = upgradeTotals(game);

	const buff = { code: 1, income: 1, tap: 1, bugRate: 1, bounty: 1 };
	for (const active of game.buffs) {
		buff.code *= active.code ?? 1;
		buff.income *= active.income ?? 1;
		buff.tap *= active.tap ?? 1;
		buff.bugRate *= active.bugRate ?? 1;
		buff.bounty *= active.bounty ?? 1;
	}

	const prestige = prestigeMult(game.shares);
	const boosts = productBoosts(PRODUCTS, (product) => game.products[product.id].level);

	const workerCode = {} as Record<WorkerId, number>;
	const workerPower = {} as Record<WorkerId, number>;
	let teamCode = 0;
	let testing = 0;
	let fixing = 0;
	let designBonus = 0;
	let pressure = 1;
	const codeMult = mult.code * buff.code * prestige * (1 + boosts.codeBoost);
	for (const worker of WORKERS) {
		const count = game.workers[worker.id];
		const upgraded = mult.workerMult[worker.id] ?? 1;
		const power = count * milestoneMult(count) * upgraded;
		workerPower[worker.id] = milestoneMult(count) * upgraded;
		workerCode[worker.id] = (worker.code ?? 0) * power * codeMult;
		teamCode += workerCode[worker.id];
		testing += (worker.squash ?? 0) * power;
		fixing += (worker.fixes ?? 0) * count;
		designBonus += (worker.incomeBonus ?? 0) * power;
		pressure += (worker.bugPressure ?? 0) * count;
	}

	const incomeMult = mult.income * buff.income * prestige * (1 + designBonus);
	const productIncome = {} as Record<ProductId, number>;
	let grossIncome = 0;
	for (const product of PRODUCTS) {
		const level = game.products[product.id].level;
		const rules = jobRules(product.job);
		let value = product.income * level * milestoneMult(level) * (mult.productMult[product.id] ?? 1) * incomeMult;
		if (!rules.skipsHalo) value *= 1 + boosts.halo;
		value *= rules.incomeFactor?.(product.job, game.elapsed) ?? 1;
		productIncome[product.id] = value;
		grossIncome += value;
	}

	const bugPenalty = Math.min(
		BUGS.maxPenalty,
		game.bugs.reduce((sum, bug) => sum + (BUG_KINDS.find((kind) => kind.id === bug.kind)?.penalty ?? 0), 0),
	);

	const people = teamSize(game);
	const spawnRate = mult.bugRate * buff.bugRate * pressure * (1 - boosts.bugCut);
	const gap = Math.max(BUGS.minInterval, BUGS.baseInterval / (1 + BUGS.perPerson * people));
	const bugInterval = people < BUGS.startTeam || spawnRate <= 0 ? Infinity : gap / spawnRate;

	const flow = 1 + game.flow * (TAP.flowMax - 1);
	const tap = (TAP.base * mult.tap * prestige + teamCode * mult.tapShare) * buff.tap * flow;

	return {
		code: teamCode,
		workerCode,
		workerPower,
		testing,
		fixing,
		designBonus,
		grossIncome,
		income: grossIncome * (1 - bugPenalty),
		productIncome,
		bugPenalty,
		bugInterval,
		bountyMult: mult.bounty * buff.bounty * (1 + boosts.bountyBoost),
		tap,
		prestige,
		awayEfficiency: mult.away,
	};
}
