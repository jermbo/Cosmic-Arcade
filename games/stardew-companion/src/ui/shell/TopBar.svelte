<script lang="ts">
	import { farmProgress, jojaProgress } from '../../core/farm.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { theme } from '../../state/theme.svelte.ts';
	import { move } from '../../motion/transitions.ts';
	import { weather } from '../../motion/particles.ts';
	import { cue } from '../../sound/cues.ts';
	import Count from '../parts/Count.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';

	const farm = $derived(store.farm);
	const progress = $derived(farm && (farm.route === 'joja' ? jojaProgress(farm) : farmProgress(farm)));

	/** The new light spreads out from this button. */
	function flipLight(event: MouseEvent & { currentTarget: HTMLElement }) {
		const isNight = !theme.isDark;
		const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
		document.documentElement.style.setProperty('--light-from', `${left + width / 2}px ${top + height / 2}px`);
		move('light', theme.flip, {
			onStart: isNight ? cue.night : cue.day,
			onEnd: () => isNight && weather('fireflies'),
		});
	}
</script>

<header class="top-bar">
	<!-- A farm is only for checking off bundles. Without one, this is just the name of the app. -->
	<svelte:element this={farm ? 'a' : 'div'} class="top-bar__farm" href={farm ? link('farms') : undefined}>
		<PixelIcon name="barn" size={28} />
		<span class="top-bar__name">{farm?.name ?? 'Stardew Companion'}</span>
		{#if progress}<span class="top-bar__count"><span class="visually-hidden">Done:</span> <Count value={progress.done} />/{progress.needed}</span>{/if}
	</svelte:element>
	<button class="top-bar__button" type="button" data-sound="none" onclick={flipLight} aria-label={theme.isDark ? 'Use light mode' : 'Use dark mode'}>
		{#key theme.isDark}<span class="top-bar__light"><PixelIcon name={theme.isDark ? 'lantern-lit' : 'lantern'} size={28} /></span>{/key}
	</button>
	<a class="top-bar__button" href={link('settings')} aria-label="Settings"><PixelIcon name="gear" size={28} /></a>
</header>

<style>
	.top-bar {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		padding: env(safe-area-inset-top) max(0.5rem, env(safe-area-inset-right)) 0 max(0.5rem, env(safe-area-inset-left));
		/* The joints of the planks show only at the edges, so no line runs through the farm's name. */
		--joint: repeating-linear-gradient(90deg, transparent 0 calc(5rem - 3px), var(--wood-low) calc(5rem - 3px) 5rem);
		background:
			var(--joint) 0 0 / 100% 0.45rem no-repeat,
			var(--joint) 0 100% / 100% 0.6rem no-repeat,
			var(--wood);
		color: var(--wood-ink);
		box-shadow:
			inset 0 calc(-1 * var(--pixel)) var(--wood-low),
			0 var(--pixel) var(--stroke);
	}

	.top-bar__farm {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-width: 0;
		min-height: 3.25rem;
		padding-inline: 0.25rem;
		color: inherit;
		font: 500 1.2rem/1.1 var(--font-title);
		text-decoration: none;
	}

	.top-bar__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		padding-block: 0.2rem;
	}

	.top-bar__count {
		flex: none;
		padding: 0.15rem 0.45rem;
		background: var(--wood-low);
		color: #fff6df;
		font: 700 0.875rem/1.3 var(--font-body);
	}

	.top-bar__button {
		flex: none;
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3.25rem;
		padding: 0;
		border: 0;
		background: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.top-bar__light {
			animation: 700ms var(--land) both come-around;
		}

		.top-bar__button :global(.pixel-icon) {
			transition: transform 300ms var(--land);
		}

		.top-bar__button:active :global(.pixel-icon) {
			transform: rotate(60deg) scale(0.85);
		}
	}

	@keyframes come-around {
		from { transform: translateY(1.6rem) rotate(-150deg) scale(0.5); }
	}
</style>
