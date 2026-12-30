<script lang="ts">
	import { farmProgress, jojaProgress } from '../../core/farm.ts';
	import { link, router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { theme } from '../../state/theme.svelte.ts';
	import { move } from '../../motion/transitions.ts';
	import { weather } from '../../motion/particles.ts';
	import { cue } from '../../sound/cues.ts';
	import Count from '../parts/Count.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';

	const farm = $derived(store.farm);
	const progress = $derived(farm && (farm.route === 'joja' ? jojaProgress(farm) : farmProgress(farm)));

	/** On the first page there is nowhere to go, so it goes back to the top. */
	function goHome() {
		if (router.route.screen === 'buy') router.toTop();
	}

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
	<a class="top-bar__home" href={link('buy')} onclick={goHome} aria-label="Stardew Companion, first page">
		<PixelIcon name="barn" size={28} />
		<span class={['top-bar__name', farm && 'top-bar__name--spare']}>Stardew Companion</span>
	</a>
	<!-- A farm is only for checking off bundles. -->
	{#if farm && progress}
		<a class="top-bar__farm" href={link('farms')}>
			<span class="top-bar__name">{farm.name}</span>
			<span class="top-bar__count"><span class="visually-hidden">Done:</span> <Count value={progress.done} />/{progress.needed}</span>
		</a>
	{/if}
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

	.top-bar__home,
	.top-bar__farm {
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

	/* The buttons stay at the far end. */
	.top-bar__home:not(:has(+ .top-bar__farm)),
	.top-bar__farm {
		margin-inline-end: auto;
	}

	.top-bar__home {
		flex: none;
	}

	/* On a phone the name of the farm needs the room. */
	@container app (width < 44rem) {
		.top-bar__name--spare {
			display: none;
		}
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
