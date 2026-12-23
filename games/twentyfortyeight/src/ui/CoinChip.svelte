<script lang="ts">
	import CoinIcon from './CoinIcon.svelte';
	import { pretty } from './format.ts';

	let { coins }: { coins: number } = $props();
</script>

<span class="coin-chip" aria-label={`${coins} Coins`}><CoinIcon /> {pretty(coins)}</span>
