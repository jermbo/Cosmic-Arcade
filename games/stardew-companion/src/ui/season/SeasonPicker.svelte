<script lang="ts">
	import { SEASONS } from '../../core/types.ts';
	import type { Season } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The page decides how it moves to the next season. */
	let { onpick }: { onpick: (season: Season, isLater: boolean) => void } = $props();

	function pick(next: Season) {
		if (next !== store.season) onpick(next, SEASONS.indexOf(next) > SEASONS.indexOf(store.season));
	}
</script>

<div class="season-picker" data-sound="none" role="radiogroup" aria-label="Season">
	{#each SEASONS as season (season)}
		<button class="season-picker__season" type="button" role="radio" aria-checked={store.season === season} onclick={() => pick(season)}>
			<PixelIcon name={season} size={28} />{season}
		</button>
	{/each}
</div>

<style>
	.season-picker {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.6rem;
		padding: var(--pixel);
	}

	.season-picker__season {
		display: grid;
		justify-items: center;
		gap: 0.2rem;
		min-height: 3.75rem;
		padding: 0.4rem 0;
		border: 0;
		background: var(--panel);
		font-weight: 600;
		text-transform: capitalize;
		box-shadow:
			0 calc(-1 * var(--pixel)) var(--stroke),
			0 var(--pixel) var(--stroke),
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke);
	}

	.season-picker__season[aria-checked='true'] {
		background: var(--gold);
		color: var(--gold-ink);
	}

	@media (prefers-reduced-motion: no-preference) {
		.season-picker__season[aria-checked='true'] :global(.pixel-icon) {
			animation: 420ms var(--land) pick;
		}
	}

	@keyframes pick {
		from { transform: scale(0.7) rotate(-18deg); }
	}
</style>
