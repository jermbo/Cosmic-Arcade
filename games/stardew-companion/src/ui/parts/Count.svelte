<script lang="ts">
	import { untrack } from 'svelte';

	/** A number that rolls over like the counter of an old till. */
	let { value }: { value: number } = $props();
	let shown = $state(untrack(() => value));
	let previous = $state<number | null>(null);

	$effect.pre(() => {
		if (value === untrack(() => shown)) return;
		previous = untrack(() => shown);
		shown = value;
	});
</script>

<span class={['count', previous !== null && shown < previous && 'count--down']}>
	{#key shown}
		{#if previous !== null}<span class="count__old" aria-hidden="true">{previous}</span>{/if}
		<span class={[previous !== null && 'count__new']}>{shown}</span>
	{/key}
</span>

<style>
	.count {
		--from: 100%;
		--to: -100%;
		display: inline-grid;
		overflow: hidden;
		vertical-align: bottom;
	}

	.count--down {
		--from: -100%;
		--to: 100%;
	}

	.count > * {
		grid-area: 1 / 1;
	}

	.count__old {
		visibility: hidden;
	}

	@media (prefers-reduced-motion: no-preference) {
		.count__old {
			animation: 300ms var(--land) var(--lands) both roll-out;
		}

		.count__new {
			animation: 300ms var(--land) var(--lands) both roll-in;
		}
	}

	@keyframes roll-out {
		from { visibility: visible; transform: none; }
		to { visibility: hidden; transform: translateY(var(--to)); }
	}

	@keyframes roll-in {
		from { transform: translateY(var(--from)); }
	}
</style>
