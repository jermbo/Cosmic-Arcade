<script lang="ts">
	import PipIcon from './PipIcon.svelte';

	let { pips, extra }: { pips: number; extra?: number } = $props();
</script>

<span class="coin-chip pip-chip" aria-label={`${pips} pips${extra ? `, ${extra} more this game` : ''}`}>
	<PipIcon /> {pips}{#if extra}<span class="pip-extra">+{extra}</span>{/if}
</span>
