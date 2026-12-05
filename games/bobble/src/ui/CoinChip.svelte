<script lang="ts">
	import CoinIcon from './CoinIcon.svelte';

	let { coins, extra }: { coins: number; extra?: number } = $props();
</script>

<span class="coin-chip" aria-label={`${coins} coins${extra ? `, ${extra} more this game` : ''}`}><CoinIcon /> {coins}{#if extra}<span class="coin-extra">+{extra}</span>{/if}</span>
