import { sounds } from '../audio/sounds.ts';
import { TEXT } from '#config/words/screens.ts';
import { formatNumber } from '../game/format.ts';
import type { GameEvent } from '../game/types.ts';
import { onGameEvent } from '../state/bus.ts';
import { bump, burst, centreOf, confetti, float, splat } from './fx.ts';

// Turns each thing that happens into sound and motion.

const CODE_BITS = ['{', '}', ';', '<', '>', '/', '=', '()'];
const SPARKS = ['★', '✦', '•'];

/** Where the finger is, for the number of a tap. Keys have no place, so the key gives it. */
let tapPoint: { x: number; y: number } | null = null;

export function pointAtTap(x: number, y: number): void {
	tapPoint = { x, y };
}

export function startFeedback(): () => void {
	return onGameEvent(react);
}

function react(event: GameEvent): void {
	if (document.hidden) return;
	switch (event.type) {
		case 'tapped':
			if (event.by === 'you') tapped(event.amount);
			return;
		case 'hired':
			if (event.by !== 'you') return;
			sounds.hire();
			puff(`[data-worker="${event.worker}"]`, 'spark', SPARKS);
			bump('[data-fx="office"]');
			return;
		case 'workerMilestone':
		case 'productMilestone':
			sounds.milestone();
			confetti(30);
			return;
		case 'launched':
			sounds.launch();
			confetti();
			puff(`[data-product="${event.product}"]`, 'spark', SPARKS);
			return;
		case 'shipped': {
			if (event.by !== 'you') return;
			sounds.ship();
			puff(`[data-product="${event.product}"]`, 'code', CODE_BITS);
			return;
		}
		case 'bought':
			sounds.buy();
			return;
		case 'managerHired':
			sounds.milestone();
			confetti(30);
			return;
		case 'bugSpawned':
			sounds.bug();
			return;
		case 'bugHit': {
			sounds.hit();
			const at = bugPoint(event.bug.id, event.bug.x, event.bug.y);
			if (at) burst(at, SPARKS, 5, 'bug');
			bump(`[data-bug="${event.bug.id}"]`);
			return;
		}
		case 'bugSquashed':
			return squashed(event);
		case 'bugFled':
			sounds.flee();
			return;
		case 'invoiced': {
			sounds.money();
			const trophy = `[data-trophy="${event.product}"]`;
			const at = centreOf(trophy);
			if (at) float(at, TEXT.toast.invoice(`${TEXT.currency}${formatNumber(event.amount)}`), 'money');
			bump(trophy);
			return;
		}
		case 'conflictStarted':
			sounds.conflict();
			return;
		case 'conflictSettled':
			if (event.side === 'none') return;
			sounds.settle();
			bump('[data-fx="office"]');
			return;
		case 'raised':
			sounds.round();
			return;
	}
}

function tapped(amount: number): void {
	sounds.tap();
	const at = tapPoint ?? centreOf('[data-tutorial="key"]');
	tapPoint = null;
	if (!at) return;
	float({ x: at.x, y: at.y - 24 }, `+${formatNumber(Math.max(1, amount))}`, 'code');
	burst(at, CODE_BITS, 3, 'code');
	bump('[data-fx="code-count"]');
}

function squashed(event: Extract<GameEvent, { type: 'bugSquashed' }>): void {
	const at = bugPoint(event.bug.id, event.bug.x, event.bug.y);
	const yours = event.by === 'you';
	if (yours) sounds.squash(event.combo);
	if (!at) return;
	splat(at);
	burst(at, SPARKS, yours ? 12 : 4, 'bug');
	if (event.bounty > 0) float(at, `+${TEXT.currency}${formatNumber(event.bounty)}`, 'money');
	if (!yours) return;
	const words = TEXT.toast.squash;
	const word = event.bug.kind === 'gold' ? TEXT.toast.feature : words[Math.floor(Math.random() * words.length)];
	float({ x: at.x, y: at.y - 30 }, event.combo > 1 ? TEXT.toast.combo(event.combo) : word, 'word');
	bump('[data-fx="money-count"]');
}

/** The bug is gone from the page by now, so its place comes from where it crawled. */
function bugPoint(id: number, x: number, y: number): { x: number; y: number } | null {
	const live = centreOf(`[data-bug="${id}"]`);
	if (live) return live;
	const floor = document.querySelector('[data-fx="bugs"]')?.getBoundingClientRect();
	if (!floor) return null;
	return { x: floor.left + x * floor.width, y: floor.top + y * floor.height };
}

function puff(selector: string, kind: 'spark' | 'code', shapes: string[]): void {
	const at = centreOf(selector);
	if (at) burst(at, shapes, 8, kind);
	bump(selector);
}
