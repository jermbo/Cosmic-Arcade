<script lang="ts">
	// The diner in one of the thirteen places.
	import { WORLDS } from '../data/worlds.ts';
	import Diner from '../ui/Diner.svelte';

	let { rank, sign = '', className }: { rank: number; sign?: string; className?: string } = $props();
</script>

<div class="vista{className ? ` ${className}` : ''}"><svg viewBox="0 0 400 300" aria-hidden="true">{#each WORLDS[rank] as d, i (i)}<path {d} />{/each}</svg><Diner {sign} /></div>
