<!-- The play screen for every mode. The rules are in core/game.ts; this shows them and takes the input. -->
<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { Sfx } from '../app/audio.ts';
	import { moveFocus, useKeys } from '../app/input.ts';
	import type { TileSet } from '../app/tiles.ts';
	import { canUndo, isJammed, isOver, move, pickSide, sendTile, undo, usePower, wantsParty } from '../core/game.ts';
	import { modeById, POWER_WORDS } from '../core/modes.ts';
	import { orderFor, tileForOrder } from '../core/orders.ts';
	import { canSwap, canUse, slotsFor } from '../core/powers.ts';
	import { UNDOS } from '../core/tuning.ts';
	import type { Dir, Game, Order, PowerId, Step, Tile } from '../core/types.ts';
	import Board from './Board.svelte';
	import EndSheet from './EndSheet.svelte';
	import { pretty } from './format.ts';
	import Icon from './Icon.svelte';
	import ModePanel from './ModePanel.svelte';
	import PartySheet from './PartySheet.svelte';
	import Sheet from './Sheet.svelte';
	import SidePicker from './SidePicker.svelte';
	import { Stage } from './stage.svelte.ts';
	import { swipe } from './swipe.ts';

	interface PlayProps {
		initial: Game;
		best: number;
		set: TileSet;
		calm: boolean;
		/** True while Settings is open on top. */
		covered: boolean;
		onSave: (game: Game) => void;
		/** Ends the game and pays it. `again` starts a new one. */
		onFinish: (game: Game, again: boolean) => void;
		onQuit: () => void;
		onSettings: () => void;
	}

	let { initial, best, set, calm, covered, onSave, onFinish, onQuit, onSettings }: PlayProps = $props();

	/** The hint stays for this many moves. */
	const HINT_MOVES = 4;
	/** Time to look at the full board before the end sheet covers it. */
	const END_WAIT_MS = 900;
	const NOTE_MS = 2200;

	const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };

	let game = $state.raw(untrack(() => initial));
	const stage = new Stage(untrack(() => initial));
	$effect(() => {
		stage.calm = calm;
	});

	const mode = $derived(modeById(game.mode));
	const over = $derived(isOver(game));
	/** The place in the hand of the power that waits for a tile. */
	let aiming = $state<number | null>(null);
	const power = $derived(aiming === null ? undefined : game.powers?.hand[aiming]);
	/** The first tile of a swap. */
	let held = $state.raw<Tile | null>(null);
	let sheet = $state<'none' | 'restart' | 'party' | 'end'>('none');
	/** A short message under the board. */
	let flash = $state('');
	/** The points of the last action, floating over the score. */
	let gain = $state({ id: 0, points: 0 });

	const note = $derived.by(() => {
		if (held) return 'Now tap the tile to trade with.';
		if (power) return POWER_WORDS[power].aim;
		if (flash) return flash;
		if (!over && isJammed(game) && !game.grow?.picking) return game.orders ? 'No slides left. Send a tile.' : 'No slides left. Use a power.';
		return game.moves < HINT_MOVES ? mode.hint : '';
	});

	let flashTimer = 0;
	function say(text: string) {
		clearTimeout(flashTimer);
		flash = text;
		flashTimer = window.setTimeout(() => (flash = ''), NOTE_MS);
	}

	let endTimer = 0;
	/** Opens the party or the end sheet when it is time. */
	function checkSheets(wait: number) {
		clearTimeout(endTimer);
		if (wantsParty(game)) {
			game = { ...game, partied: true };
			onSave(game);
			audio.play('party');
			audio.buzz([20, 40, 20, 40, 60]);
			sheet = 'party';
		} else if (isOver(game)) {
			endTimer = window.setTimeout(() => {
				if (!isOver(game)) return;
				audio.play('over');
				sheet = 'end';
			}, wait);
		}
	}
	onMount(() => checkSheets(0));
	onDestroy(() => {
		clearTimeout(endTimer);
		clearTimeout(flashTimer);
		stage.settle();
	});

	/** Lets go of the power, and of the tile picked for a swap. */
	function putBack() {
		aiming = null;
		held = null;
	}

	/** Takes a new state: saves it and floats the points. Gives back the old one. */
	function take(next: Game): Game {
		const before = game;
		const points = next.score - before.score;
		if (points > 0) gain = { id: gain.id + 1, points };
		game = next;
		putBack();
		onSave(next);
		return before;
	}

	function go(dir: Dir) {
		if (sheet !== 'none' || covered) return;
		// Finish the last slide first, so a fast swipe is never lost. That may open a sheet.
		stage.settle();
		if (sheet !== 'none' || game.grow?.picking) return;
		const result = move(game, dir);
		if (!result) return;
		const before = take(result.game);
		stage.slide(before, result.game, result.step, dir, () => soundOf(result.step, openedSlot(before, result.game)));
	}

	const openedSlot = (before: Game, after: Game) => after.powers !== null && slotsFor(after.top) > slotsFor(before.top);

	/** The sounds, buzzes and messages when the tiles land. */
	function soundOf(step: Step, opened: boolean) {
		if (step.joins.length) {
			const biggest = Math.max(...step.joins.map((j) => j.tile.value));
			audio.playJoins(step.joins.map((j) => j.tile.value));
			audio.buzz(Math.min(30, 6 + Math.log2(biggest) * 2));
		} else audio.play('slide');
		if (step.cracked.length) audio.play('crack', { delay: 0.05 });
		if (step.froze !== null) audio.play('freeze', { delay: 0.1 });
		if (step.gained.length) {
			audio.play('power', { delay: 0.12 });
			say(opened ? `You opened a slot and earned a ${step.gained[0]}.` : `You earned a ${step.gained[0]}.`);
		}
		if (step.inStep) {
			audio.play('inStep');
			say('In step! Double points.');
		}
		if (game.grow?.picking) audio.play('power', { delay: 0.12 });
		checkSheets(END_WAIT_MS);
	}

	/** The tile as it is now. A tap can land on a tile that has just joined and is gone. */
	const now = (tile: Tile) => game.boards.flatMap((b) => b.tiles).find((t) => t.id === tile.id);

	function send(tapped: Tile) {
		stage.settle();
		const tile = now(tapped);
		const result = tile && sendTile(game, tile);
		if (!result) return;
		const before = take(result.game);
		audio.play('order');
		audio.buzz([10, 30, 16]);
		say(`Sent! +${result.coins} ${result.coins === 1 ? 'Coin' : 'Coins'}`);
		stage.leave(before, result.game, tile.id, 'leave', () => checkSheets(END_WAIT_MS));
	}

	function sendOrder(order: Order) {
		stage.settle();
		const tile = tileForOrder(game, order);
		if (tile) send(tile);
	}

	function grow(side: Dir) {
		stage.settle();
		const next = pickSide(game, side);
		take(next);
		audio.play('grow');
		audio.buzz(24);
		stage.show(next);
		checkSheets(END_WAIT_MS);
	}

	function aim(place: number) {
		audio.play('ui');
		const next = aiming === place ? null : place;
		putBack();
		aiming = next;
	}

	function fire(tapped: Tile) {
		stage.settle();
		const tile = now(tapped);
		if (aiming === null || !power || !tile) return;
		if (power === 'swap' && (!held || held.id === tile.id)) {
			audio.play('ui');
			held = held ? null : tile;
			return;
		}
		const used = power;
		const first = held;
		const result = usePower(game, aiming, tile, first ?? undefined);
		if (!result) return;
		const before = take(result.game);
		const sound: Record<PowerId, Sfx> = { wild: 'wild', bubble: 'bubble', magnet: 'magnet', swap: 'swap' };
		audio.play(sound[used]);
		audio.buzz(18);
		if (openedSlot(before, result.game)) say('You opened a new slot.');
		const then = () => checkSheets(END_WAIT_MS);
		if (first) stage.trade(before, result.game, [first.id, tile.id], then);
		else if (result.made) stage.pull(before, result.game, result.gone, result.made, then);
		else stage.leave(before, result.game, tile.id, 'pop', then);
	}

	function back() {
		if (!canUndo(game)) return;
		clearTimeout(endTimer);
		stage.settle();
		take(undo(game));
		sheet = 'none';
		audio.play('undo');
		stage.show(game);
	}

	function tapLabel(tile: Tile): string | undefined {
		const name = tile.wild ? 'the wild tile' : `the ${tile.value}`;
		if (held?.id === tile.id) return `Put ${name} back`;
		if (held) return canSwap(held, tile) ? `Trade with ${name}` : undefined;
		if (power) return canUse(power, game.boards[0], tile) ? `Use ${power} on ${name}` : undefined;
		return orderFor(game, tile) ? `Send the ${tile.value}` : undefined;
	}
	const tapTile = (tile: Tile) => (aiming === null ? send(tile) : fire(tile));

	function endParty() {
		sheet = 'none';
		checkSheets(END_WAIT_MS);
	}

	/** The back button and Esc: closes what is on top first. True when something closed. */
	export function closeTop(): boolean {
		if (sheet === 'restart') sheet = 'none';
		else if (sheet === 'party') endParty();
		else if (sheet === 'end') onFinish(game, false);
		else if (held) held = null;
		else if (aiming !== null) aiming = null;
		else return false;
		return true;
	}

	useKeys((e) => {
		if (covered || e.metaKey || e.ctrlKey || e.altKey) return;
		const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		if (sheet !== 'none') {
			if (!e.key.startsWith('Arrow')) return;
			e.preventDefault();
			moveFocus(e.key.slice(5).toLowerCase() as Dir);
			return;
		}
		if (KEYS[key]) {
			e.preventDefault();
			if (game.grow?.picking && !e.repeat) grow(KEYS[key]);
			else go(KEYS[key]);
		} else if (key === 'z' || key === 'u') back();
		else if (/^[1-4]$/.test(key)) {
			const place = Number(key) - 1;
			if (game.orders?.open[place]) sendOrder(game.orders.open[place]);
			else if (game.powers?.hand[place]) aim(place);
		}
	});
</script>

<main class="play" {@attach swipe(go)}>
	<div class="play-in">
		<header class="bar">
			<button type="button" class="icon-btn" onclick={onQuit} aria-label="Menu"><Icon name="back" /></button>
			<div class="bar-title"><b>{mode.name}</b></div>
			<button type="button" class="icon-btn undo" onclick={back} disabled={!canUndo(game)} aria-label={`Undo, ${game.undosLeft} of ${UNDOS} left`}>
				<Icon name="undo" />
				<i>{game.undosLeft}</i>
			</button>
			<button type="button" class="icon-btn" onclick={() => (sheet = 'restart')} aria-label="New game"><Icon name="reset" /></button>
			<button type="button" class="icon-btn" onclick={onSettings} aria-label="Settings"><Icon name="gear" /></button>
		</header>

		<div class="scores">
			<span class="score">
				<small>Score</small>
				<b>{pretty(game.score)}</b>
				{#key gain.id}{#if gain.points}<i class="gain" aria-hidden="true">+{pretty(gain.points)}</i>{/if}{/key}
			</span>
			<span class="score"><small>Best</small><b>{pretty(Math.max(best, game.score))}</b></span>
		</div>

		<ModePanel {game} {set} {aiming} onSend={sendOrder} onAim={aim} />

		<div class="stage">
			<div class={`boards${stage.boards.length > 1 ? ' two' : ''}`}>
				{#each stage.boards as board, i (i)}
					<Board {board} {set} held={held?.id} {tapLabel} onTap={tapTile}>
						{#if game.grow?.picking}<SidePicker onPick={grow} />{/if}
					</Board>
				{/each}
			</div>
		</div>

		<p class="note" role="status">{note}</p>
	</div>
</main>

{#if sheet === 'restart'}
	<Sheet label="New game" onClose={() => (sheet = 'none')}>
		<h2>Start a new game?</h2>
		<p class="muted">This ends the board you have now. You still get its Coins.</p>
		<div class="row">
			<button type="button" class="btn" onclick={() => (sheet = 'none')}>Keep playing</button>
			<button type="button" class="btn primary" onclick={() => onFinish(game, true)}>New game</button>
		</div>
	</Sheet>
{:else if sheet === 'party'}
	<PartySheet {set} onClose={endParty} />
{:else if sheet === 'end'}
	<EndSheet {game} {best} {set} undoable={canUndo(game)} onUndo={back} onAgain={() => onFinish(game, true)} onMenu={() => onFinish(game, false)} />
{/if}
