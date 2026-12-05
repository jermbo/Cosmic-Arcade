<!-- A game: the scores, the board, undo and hint, the bot's turns and the end sheet. -->
<script module lang="ts">
	import type { Outcome } from '../app/game.ts';
	import type { Earning } from '../app/shop.ts';
	import type { BotId } from '../core/bot.ts';
	import { pickMove } from '../core/bot.ts';
	import type { BotAnswer, BotAsk } from '../core/bot.worker.ts';
	import type { Side } from '../core/rules.ts';

	export interface FinishInfo {
		outcome: Outcome;
		winner: Side | 0;
		dark: number;
		light: number;
		earned: Earning[];
		total: number;
		pips: number;
	}

	/** How long each bot seems to think, at least, in ms. */
	const THINK: Record<BotId, number> = { sleepy: 900, steady: 750, sharp: 550 };

	/** Asks the bot worker for a move. Falls back to the main thread if workers are blocked. */
	function botWorker() {
		let worker: Worker | null = null;
		const waiting = new Map<number, (m: number) => void>();
		let nextId = 0;
		try {
			const w = new Worker(new URL('../core/bot.worker.ts', import.meta.url), { type: 'module' });
			w.onmessage = (e: MessageEvent<BotAnswer>) => {
				waiting.get(e.data.id)?.(e.data.move);
				waiting.delete(e.data.id);
			};
			worker = w;
		} catch {
			worker = null;
		}
		const ask = (cells: number[], n: number, side: Side, bot: BotId) =>
			new Promise<number>((resolve) => {
				const w = worker;
				if (!w) {
					window.setTimeout(() => resolve(pickMove(cells, n, side, bot)), 30);
					return;
				}
				const id = ++nextId;
				waiting.set(id, resolve);
				const msg: BotAsk = { id, cells, n, side, bot };
				w.postMessage(msg);
			});
		const stop = () => {
			worker?.terminate();
			worker = null;
		};
		return { ask, stop };
	}
</script>

<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { GameState } from '../app/game.ts';
	import { applyMove, canUndo, isBotTurn, undoMove } from '../app/game.ts';
	import { onKeys } from '../app/input.ts';
	import type { Settings } from '../app/save.ts';
	import { BOT_NAME } from '../app/save.ts';
	import { HELP } from '../app/shop.ts';
	import { DARK, LIGHT, count, legalMoves } from '../core/rules.ts';
	import type { Floater, MoveAnim } from './Board.svelte';
	import Board, { flipDelays } from './Board.svelte';
	import type { Mood } from './BotFace.svelte';
	import BotFace from './BotFace.svelte';
	import EndSheet from './EndSheet.svelte';
	import Icon from './Icon.svelte';
	import PipChip from './PipChip.svelte';
	import PipIcon from './PipIcon.svelte';
	import Stone from './Stone.svelte';

	interface PlayProps {
		initial: GameState;
		settings: Settings;
		stoneLook: string;
		calm: boolean;
		pips: number;
		onSave: (g: GameState) => void;
		/** Pays for help. False when the player can't pay. */
		onSpend: (price: number) => boolean;
		onFinish: (g: GameState) => FinishInfo;
		onQuit: () => void;
		onAgain: () => void;
		onNewGame: () => void;
		onSettings: () => void;
		covered: boolean;
	}

	let p: PlayProps = $props();
	const first = () => p.initial;
	let game = $state.raw<GameState>(first());
	let anim = $state.raw<MoveAnim | null>(null);
	let floaters = $state.raw<Floater[]>([]);
	let hint = $state(-1);
	let hinting = $state(false);
	let busy = $state(false);
	let note = $state<string | null>(null);
	let shake = $state.raw<{ at: number; id: number } | null>(null);
	let toolShake = $state<'undo' | 'hint' | null>(null);
	let end = $state.raw<FinishInfo | null>(null);
	const { ask, stop } = botWorker();
	let req = 0;
	let animEnd = 0;
	let ids = 0;
	const timers: number[] = [];
	const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
	onDestroy(() => {
		stop();
		timers.forEach(clearTimeout);
	});

	const n = $derived(game.n);
	const bot = $derived(game.opponent === 'pair' ? null : game.opponent);
	const side = $derived(game.toMove);
	const botTurn = $derived(isBotTurn(game));
	const legal = $derived(new Set(side && !botTurn ? legalMoves(game.cells, n, side) : []));
	const score = $derived(count(game.cells));
	const earnedSum = $derived(game.earned.reduce((s, e) => s + e.pips, 0));

	const nameOf = (s: Side) => (bot ? (s === game.human ? 'You' : BOT_NAME[bot]) : s === DARK ? 'Dark' : 'Light');

	const finishSoon = (g: GameState, wait: number) => {
		later(() => {
			const info = p.onFinish(g);
			end = info;
			audio.play(info.outcome === 'win' || (!bot && info.winner) ? 'win' : info.outcome === 'loss' ? 'lose' : 'draw');
			if (info.total) later(() => audio.play('coin'), 1400);
		}, wait);
	};

	const doMove = (i: number) => {
		const g = game;
		const r = applyMove(g, i);
		const delays = flipDelays(n, i, r.flips);
		const id = ++ids;
		anim = { id, placed: i, flips: delays };
		hint = -1;
		note = null;
		audio.play('place');
		const steps = [...new Set(delays.values())].sort((a, b) => a - b);
		steps.forEach((d, k) => audio.flip(k + r.lines - 1, d / 1000 + 0.05));
		audio.buzz(r.flips.length >= 5 ? 18 : 8);
		const longest = steps.length ? steps[steps.length - 1] + 460 : 320;
		animEnd = performance.now() + (p.calm ? 0 : longest);
		if (r.earnedNow.length) {
			const sum = r.earnedNow.reduce((s, e) => s + e.pips, 0);
			const fid = ++ids;
			floaters = [...floaters, { id: fid, at: i, text: `+${sum}` }];
			later(() => (floaters = floaters.filter((x) => x.id !== fid)), 1300);
			later(() => audio.play('coin'), Math.min(longest, 500));
		}
		game = r.game;
		p.onSave(r.game);
		if (r.game.toMove === null) finishSoon(r.game, (p.calm ? 0 : longest) + 600);
		else if (r.game.passed) {
			const passer = r.game.passed;
			later(
				() => {
					note = `${nameOf(passer)} ${bot && passer === g.human ? 'have' : 'has'} no move. ${nameOf(r.game.toMove!)} ${bot && r.game.toMove === g.human ? 'go' : 'goes'} again.`;
					audio.play('pass');
				},
				p.calm ? 0 : longest,
			);
		}
	};

	// A game that was saved after its last move ends at once.
	onMount(() => {
		if (game.toMove === null && !end) finishSoon(game, 300);
	});

	// The bot's turn.
	$effect(() => {
		const g = game;
		const b = bot;
		const turn = botTurn;
		const over = end;
		untrack(() => {
			if (!b || !turn || over) return;
			const mine = ++req;
			busy = true;
			const started = performance.now();
			void ask(g.cells, g.n, g.toMove!, b).then((move) => {
				if (req !== mine) return;
				const wait = Math.max(animEnd - performance.now() + 120, THINK[b] - (performance.now() - started), 0);
				later(() => {
					if (req !== mine) return;
					busy = false;
					doMove(move);
				}, wait);
			});
		});
	});

	const pay = (used: number, free: number, price: number, tool: 'undo' | 'hint') => {
		if (used < free) return true;
		if (p.onSpend(price)) return true;
		audio.play('blocked');
		toolShake = tool;
		later(() => (toolShake = null), 450);
		return false;
	};

	const undo = () => {
		const g = game;
		// Once the last move is down, the game is over: the end sheet is on its way.
		if (end || g.toMove === null || !canUndo(g)) return;
		if (!pay(g.undos, HELP.freeUndos, HELP.undoPrice, 'undo')) return;
		const back = undoMove(g);
		if (!back) return;
		req++;
		busy = false;
		const next = { ...back, undos: g.undos + 1 };
		game = next;
		anim = null;
		hint = -1;
		note = null;
		animEnd = 0;
		audio.play('undo');
		p.onSave(next);
	};

	const askHint = () => {
		const g = game;
		if (end || busy || hinting || isBotTurn(g) || !g.toMove || hint >= 0) return;
		if (!pay(g.hints, HELP.freeHints, HELP.hintPrice, 'hint')) return;
		const next = { ...g, hints: g.hints + 1 };
		game = next;
		p.onSave(next);
		hinting = true;
		const mine = req;
		void ask(g.cells, g.n, g.toMove, 'sharp').then((m) => {
			hinting = false;
			if (req !== mine || game.cells !== g.cells) return;
			hint = m;
			audio.play('hint');
		});
	};

	const tap = (i: number) => {
		const g = game;
		if (end || busy || isBotTurn(g) || !g.toMove || p.covered) return;
		if (!legal.has(i)) {
			audio.play('blocked');
			shake = { at: i, id: ++ids };
			later(() => (shake = null), 420);
			return;
		}
		doMove(i);
	};

	onMount(() =>
		onKeys((e) => {
			if (p.covered || e.metaKey || e.ctrlKey) return;
			const k = e.key.toLowerCase();
			if (k === 'z') undo();
			else if (k === 'h') askHint();
		}),
	);

	const mood: Mood = $derived(end ? (end.outcome === 'loss' ? 'happy' : end.outcome === 'win' ? 'sad' : 'idle') : busy ? 'think' : 'idle');

	const status = $derived(end ? 'Game over' : note ? note : botTurn && bot ? `${BOT_NAME[bot]} is thinking…` : bot ? 'Your turn' : `${side === DARK ? 'Dark' : 'Light'}’s turn`);

	const freeLeft = (used: number, free: number) => Math.max(0, free - used);

	const undoFree = $derived(freeLeft(game.undos, HELP.freeUndos));
	const hintFree = $derived(freeLeft(game.hints, HELP.freeHints));
</script>

{#snippet player(s: Side)}
	{@const isBot = bot && s !== game.human}
	{@const on = !end && side === s}
	<div class={`player${on ? ' turn' : ''}${s === LIGHT ? ' right' : ''}`}>
		<span class="player-face">{#if isBot && bot}<BotFace {bot} {mood} size={46} />{:else}<Stone side={s} className={`big stones-${p.stoneLook}`} />{/if}</span>
		<span class="player-text">
			<b>{nameOf(s)}</b>
			<span class="player-side"><Stone side={s} className={`mini stones-${p.stoneLook}`} /> {s === DARK ? 'Dark' : 'Light'}</span>
		</span>
		<span class="player-count" aria-label={`${s === DARK ? score.dark : score.light} pebbles`}>{s === DARK ? score.dark : score.light}</span>
	</div>
{/snippet}

<main class="play" data-layer={end ? undefined : ''}>
	<header class="bar">
		<button type="button" class="icon-btn" onclick={p.onQuit} aria-label="Back to the menu">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>{bot ? `Vs ${BOT_NAME[bot]}` : 'Pass and play'}</b>
			<span>{n}×{n} board</span>
		</div>
		{#if bot}<PipChip pips={p.pips} extra={earnedSum} />{/if}
		<button type="button" class="icon-btn" onclick={p.onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</header>

	<section class="players" aria-label="Score">
		{@render player(DARK)}
		{@render player(LIGHT)}
	</section>

	<p class={`status${note ? ' note' : ''}`} aria-live="polite">{status}</p>

	<div class="board-wrap">
		<Board
			{n}
			cells={game.cells}
			last={game.last}
			{legal}
			dots={p.settings.moveDots}
			{hint}
			{anim}
			{floaters}
			{shake}
			calm={p.calm}
			locked={busy || botTurn || !!end}
			stoneLook={p.stoneLook}
			onTap={tap}
			label={`Board, ${n} by ${n}`}
		/>
	</div>

	<div class="tools">
		<button type="button" class={`btn tool${toolShake === 'undo' ? ' shake' : ''}`} onclick={undo} disabled={!!end || game.toMove === null || !canUndo(game)}
			><Icon name="undo" size={20} /> Undo<span class="cost">{#if undoFree}Free{:else}<PipIcon size={14} /> {HELP.undoPrice}{/if}</span></button
		>
		<button type="button" class={`btn tool${toolShake === 'hint' ? ' shake' : ''}`} onclick={askHint} disabled={!!end || busy || botTurn || hint >= 0 || hinting}
			><Icon name="bulb" size={20} /> Hint<span class="cost">{#if hintFree}Free{:else}<PipIcon size={14} /> {HELP.hintPrice}{/if}</span></button
		>
	</div>

	{#if end}<EndSheet info={end} {bot} stoneLook={p.stoneLook} onAgain={p.onAgain} onNewGame={p.onNewGame} onMenu={p.onQuit} />{/if}
</main>
