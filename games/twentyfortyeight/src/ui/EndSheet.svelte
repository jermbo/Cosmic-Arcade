<!-- No moves left: the score, the Coins, and one more chance to undo. -->
<script lang="ts">
	import { earningsOf } from '../app/shop.ts';
	import type { TileSet } from '../app/tiles.ts';
	import type { Game } from '../core/types.ts';
	import CoinIcon from './CoinIcon.svelte';
	import { pretty } from './format.ts';
	import Icon from './Icon.svelte';
	import MiniTile from './MiniTile.svelte';
	import Sheet from './Sheet.svelte';

	interface EndProps {
		game: Game;
		best: number;
		set: TileSet;
		undoable: boolean;
		onUndo: () => void;
		onAgain: () => void;
		onMenu: () => void;
	}

	let { game, best, set, undoable, onUndo, onAgain, onMenu }: EndProps = $props();

	const earned = $derived(earningsOf(game));
	const newBest = $derived(game.score > best);
</script>

<Sheet label="No moves left">
	<div class="end-tile"><MiniTile value={game.top} {set} /></div>
	<h2>{newBest ? 'New best score!' : 'No moves left'}</h2>
	<div class="end-stats">
		<span><b>{pretty(game.score)}</b><small>Score</small></span>
		<span><b>{pretty(Math.max(best, game.score))}</b><small>Best</small></span>
		<span><b>{pretty(game.moves)}</b><small>Moves</small></span>
	</div>
	{#if earned.length}
		<ul class="earn-list">
			{#each earned as e (e.label)}<li><span>{e.label}</span><b><CoinIcon size={16} /> +{e.coins}</b></li>{/each}
		</ul>
	{/if}
	{#if undoable}
		<button type="button" class="btn wide" onclick={onUndo}><Icon name="undo" size={18} /> Undo ({game.undosLeft} left)</button>
	{/if}
	<button type="button" class="btn primary wide" onclick={onAgain}><Icon name="reset" size={18} /> Play again</button>
	<button type="button" class="btn wide" onclick={onMenu}>Menu</button>
</Sheet>
