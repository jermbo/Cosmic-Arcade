<script lang="ts">
	import type { Earning } from '../app/shop.ts';
	import CoinChip from './CoinChip.svelte';

	let { earned, coins }: { earned: Earning[]; coins: number } = $props();
</script>

{#if earned.length > 0}
	<ul class="earned">
		{#each earned as e, i (i)}
			<li style={`--i: ${i}`}>
				<span>{e.label}</span>
				<b>+{e.coins}</b>
			</li>
		{/each}
	</ul>
{/if}
<div class="coins-row">
	<CoinChip {coins} />
</div>
