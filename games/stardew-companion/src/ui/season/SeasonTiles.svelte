<script lang="ts">
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { SECTION, SECTIONS } from './sections.ts';

	const season = $derived(store.season);
	/** A Joja farm has no bundles. */
	const shown = $derived(SECTIONS.filter((id) => id !== 'bundles' || store.farm?.route !== 'joja'));
</script>

<nav aria-label="More about {season}">
	<ul class="season-tiles" class:season-tiles--five={shown.length === 5}>
		{#each shown as id (id)}
			{@const { icon, label, count } = SECTION[id]}
			{@const amount = count(store.farm, season)}
			<li class="season-tiles__place">
				<a class="season-tiles__tile" href={link('season', id)}>
					<span data-part="picture"><PixelIcon name={icon} size={32} /></span>
					{label}
					{#if id !== 'bundles' || store.farm}<span class="tag season-tiles__count">{amount}</span>{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.season-tiles {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.6rem;
		padding: var(--pixel);
	}

	.season-tiles__place {
		grid-column: span 2;
	}

	.season-tiles--five .season-tiles__place:nth-child(n + 4) {
		grid-column: span 3;
	}

	@container page (width > 44rem) {
		.season-tiles .season-tiles__place {
			grid-column: span 1;
		}

		.season-tiles--five {
			grid-template-columns: repeat(5, 1fr);
		}
	}

	.season-tiles__tile {
		position: relative;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.3rem;
		min-height: 5rem;
		padding: 0.6rem 0.25rem 0.5rem;
		background: var(--panel);
		color: var(--ink);
		font-weight: 600;
		line-height: 1.15;
		text-align: center;
		text-decoration: none;
		box-shadow:
			0 calc(-1 * var(--pixel)) var(--stroke),
			0 var(--pixel) var(--stroke),
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke),
			inset 0 var(--pixel) var(--panel-high),
			inset 0 calc(-1 * var(--pixel)) var(--panel-low);
	}

	.season-tiles__count {
		position: absolute;
		top: 0.35rem;
		inset-inline-end: 0.35rem;
		padding-inline: 0.35rem;
	}

	@media (prefers-reduced-motion: no-preference) {
		.season-tiles__tile { transition: transform 180ms var(--land); }
		.season-tiles__tile:active { transform: translateY(3px); transition-duration: 40ms; }
	}
</style>
