<script lang="ts">
	import { formatScore } from '../app/modes.ts';
	import Icon from './Icon.svelte';

	let { coins }: { coins: number } = $props();
</script>

<span class="coin-chip" aria-label="{coins} coins"><Icon name="coin" size={20} /> {formatScore(coins)}</span>
