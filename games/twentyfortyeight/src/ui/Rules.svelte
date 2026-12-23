<script lang="ts">
	import { TOP_TILE_COINS } from '../app/shop.ts';
	import type { TileSet } from '../app/tiles.ts';
	import { MODES, POWER_IDS, POWER_WORDS } from '../core/modes.ts';
	import { UNDOS } from '../core/tuning.ts';
	import Icon from './Icon.svelte';
	import ModeArt from './ModeArt.svelte';
	import Screen from './Screen.svelte';

	let { set, onBack }: { set: TileSet; onBack: () => void } = $props();

	const smallest = TOP_TILE_COINS[TOP_TILE_COINS.length - 1];
	const party = TOP_TILE_COINS.find((r) => r.atLeast === 2048)!;
</script>

<Screen title="How to play" {onBack}>
	{#each MODES as mode (mode.id)}
		<section class="card rule">
			<ModeArt mode={mode.id} {set} />
			<div class="prose">
				<h2>{mode.name}</h2>
				<ul>
					{#each mode.rules as rule (rule)}<li>{rule}</li>{/each}
				</ul>
			</div>
			{#if mode.id === 'wild'}
				<dl class="power-list">
					{#each POWER_IDS as power (power)}
						<dt class={`power-tag ${power}`}><Icon name={power} size={18} /> {POWER_WORDS[power].name}</dt>
						<dd>{POWER_WORDS[power].what} <em>{POWER_WORDS[power].tip}</em></dd>
					{/each}
				</dl>
			{/if}
		</section>
	{/each}
	<section class="prose">
		<h2>Undo</h2>
		<p>You get {UNDOS} undos in each game. The next tile stays the same, so an undo is for a better move, and never for better luck.</p>
		<h2>Coins</h2>
		<p>When a game ends, your biggest tile pays Coins: {smallest.coins} for a {smallest.atLeast}, up to {party.coins} for a 2048, and more above that. Orders pay a little extra. Spend them on themes and tile colors.</p>
		<h2>Keys</h2>
		<p>Arrows or WASD slide. Z undoes. 1, 2 and 3 send an order or pick a power. Esc goes back.</p>
	</section>
</Screen>
