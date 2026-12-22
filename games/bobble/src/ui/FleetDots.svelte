<!-- The rival's fleet as little bars, one per boat. Sunk ones are crossed out. -->
<script lang="ts">
	import type { Sea } from '../core/rules.ts';
	import { FLEET } from '../core/rules.ts';

	let { sea }: { sea: Sea } = $props();
</script>

<span class="fleet-dots" aria-label={`${sea.fleet.length - sea.sunk.length} of ${sea.fleet.length} boats afloat`}>
	{#each FLEET as s (s.id)}
		<span class={`fd${sea.sunk.includes(s.id) ? ' down' : ''}`} style="--len: {s.len}" title={s.name}></span>
	{/each}
</span>
