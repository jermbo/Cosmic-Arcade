<script lang="ts">
	import { SEASONS } from '../../core/types.ts';
	import type { Season } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The page decides how it moves to the next season. */
	let { onpick }: { onpick: (season: Season, isLater: boolean) => void } = $props();
	const place = $derived(SEASONS.indexOf(store.season));
</script>

<!-- Real radio buttons, so the arrow keys and screen readers work by themselves. -->
<fieldset class="season-picker" data-sound="none" style:--place={place}>
	<legend class="visually-hidden">Season</legend>
	{#each SEASONS as season, at (season)}
		<label class="season-picker__season">
			<input class="visually-hidden" type="radio" name="season" value={season} checked={season === store.season} onchange={() => onpick(season, at > place)} />
			<PixelIcon name={season} size={20} />{season}
		</label>
	{/each}
</fieldset>

<style>
	.season-picker {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		min-width: 0;
		margin: var(--pixel);
		padding: 0;
		border: 0;
		background: var(--panel-low);
		box-shadow: var(--frame);
	}

	/* The gold plate under the picked season. It slides. */
	.season-picker::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 25%;
		background: var(--gold);
		box-shadow: inset 0 var(--pixel) var(--gold-high), inset 0 calc(-1 * var(--pixel)) var(--gold-low);
		translate: calc(var(--place) * 100%);
	}

	.season-picker__season {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-height: var(--touch);
		font-size: 0.9375rem;
		font-weight: 600;
		text-transform: capitalize;
		cursor: pointer;
		touch-action: manipulation;
	}

	.season-picker__season:has(:checked) {
		color: var(--gold-ink);
	}

	.season-picker__season:has(:focus-visible) {
		outline: var(--pixel) solid var(--focus);
		outline-offset: var(--pixel);
	}

	@container page (width < 23.5rem) {
		.season-picker__season {
			gap: 0.15rem;
			font-size: 0.8125rem;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.season-picker::before { transition: translate 340ms var(--settle); }
		.season-picker__season { transition: color 200ms; }
		.season-picker__season :global(.pixel-icon) { transition: scale 180ms var(--land); }
		.season-picker__season:active :global(.pixel-icon) { scale: 0.85; transition-duration: 40ms; }
	}
</style>
