<!-- The part of the play screen that belongs to the mode: orders, the next goal, the frost clock or the powers. -->
<script lang="ts">
	import type { TileSet } from '../app/tiles.ts';
	import { POWER_WORDS } from '../core/modes.ts';
	import { tileForOrder } from '../core/orders.ts';
	import { canUse, slotsFor } from '../core/powers.ts';
	import { GROW_GOALS, IN_STEP, POWERS } from '../core/tuning.ts';
	import type { Game, Order, PowerId } from '../core/types.ts';
	import CoinIcon from './CoinIcon.svelte';
	import Icon from './Icon.svelte';
	import MiniTile from './MiniTile.svelte';

	interface PanelProps {
		game: Game;
		set: TileSet;
		/** The place in the hand of the power that waits for a tile, or null. */
		aiming: number | null;
		onSend: (order: Order) => void;
		onAim: (place: number) => void;
	}

	let { game, set, aiming, onSend, onAim }: PanelProps = $props();

	/** Every slot, with the one that opens later. */
	const places = Array.from({ length: slotsFor(POWERS.extraSlotAt) }, (_, i) => i);
	const slots = $derived(slotsFor(game.top));
	const usable = (power: PowerId) => game.boards[0].tiles.some((t) => canUse(power, game.boards[0], t));
</script>

{#if game.orders}
	<div class="panel orders">
		{#each game.orders.open as order (order.id)}
			{const ready = $derived(tileForOrder(game, order) !== undefined)}
			<button type="button" class={`order${ready ? ' ready' : ''}`} disabled={!ready} onclick={() => onSend(order)}>
				<MiniTile value={order.value} {set} />
				<span class="order-text">
					<b>{ready ? 'Send it' : 'Make this'}</b>
					<span><CoinIcon size={15} /> {order.coins}</span>
				</span>
			</button>
		{/each}
	</div>
{:else if game.grow}
	<div class="panel strip">
		{#if game.grow.step < GROW_GOALS.length}
			<span>Next row at</span>
			<MiniTile value={GROW_GOALS[game.grow.step]} {set} />
		{:else}
			<span>Fully grown</span>
		{/if}
		<span class="dots" aria-label={`Grown ${game.grow.step} of ${GROW_GOALS.length} times`}>
			{#each GROW_GOALS as goal, i (goal)}<i class={i < game.grow.step ? 'on' : ''}></i>{/each}
		</span>
	</div>
{:else if game.frost}
	<div class={`panel strip${game.frost.in <= 2 ? ' cold' : ''}`}>
		<Icon name="snow" size={20} />
		<span>Next freeze in <b>{game.frost.in}</b> {game.frost.in === 1 ? 'move' : 'moves'}</span>
	</div>
{:else if game.powers}
	<div class="panel powers">
		{#each places as place (place)}
			{const power = $derived(game.powers.hand[place])}
			{#if power}
				<button type="button" class={`power ${power}`} aria-pressed={aiming === place} disabled={!usable(power)} onclick={() => onAim(place)}>
					<Icon name={power} />
					{POWER_WORDS[power].name}
				</button>
			{:else if place < slots}
				<span class="power empty"><small>Make</small> <b>{POWERS.earnAt}+</b></span>
			{:else}
				<span class="power locked"><small>Opens at</small> <MiniTile value={POWERS.extraSlotAt} {set} /></span>
			{/if}
		{/each}
	</div>
{:else if game.mode === 'twins'}
	<div class="panel strip"><span>Join on both at once: <b>{IN_STEP}× points</b></span></div>
{/if}
