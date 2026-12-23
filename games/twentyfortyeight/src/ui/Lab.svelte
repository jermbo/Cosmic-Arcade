<!-- A secret page for play-testing: tap the 2048 logo seven times, fast. -->
<script lang="ts">
	import type { TileSet } from '../app/tiles.ts';
	import { MODES } from '../core/modes.ts';
	import type { ModeId } from '../core/types.ts';
	import ModeArt from './ModeArt.svelte';
	import Screen from './Screen.svelte';

	let { set, onStart, onCoins, onBack }: { set: TileSet; onStart: (mode: ModeId) => void; onCoins: () => void; onBack: () => void } = $props();
</script>

<Screen title="Lab" {onBack}>
	<p class="lead">Start close to the good part. This replaces the board you have in that mode.</p>
	<ul class="list">
		{#each MODES as mode (mode.id)}
			<li>
				<button type="button" class="row-btn" onclick={() => onStart(mode.id)}>
					<ModeArt mode={mode.id} {set} />
					<span class="row-mid"><b>{mode.name}</b><span>Head start</span></span>
				</button>
			</li>
		{/each}
	</ul>
	<button type="button" class="btn wide" onclick={onCoins}>Add 500 Coins</button>
</Screen>
