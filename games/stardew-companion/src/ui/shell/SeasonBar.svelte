<script lang="ts">
	import { SEASONS } from '../../core/types.ts';
	import type { Season } from '../../core/types.ts';
	import { weather } from '../../motion/particles.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Segments from '../parts/Segments.svelte';

	/** The season of the game. It is the only thing that the answers need to know from you all the time. */
	const options = SEASONS.map((season) => ({ value: season, label: season.charAt(0).toUpperCase() + season.slice(1), icon: season }));

	function pick(next: Season) {
		const isLater = SEASONS.indexOf(next) > SEASONS.indexOf(store.season);
		move(isLater ? 'later' : 'earlier', () => store.setSeason(next), {
			settle: () => router.toTop(),
			onStart: () => {
				cue.season(next, isLater);
				weather(next);
			},
		});
	}
</script>

<div class="season-bar"><div class="season-bar__keys"><Segments legend="Season" {options} value={store.season} onpick={pick} /></div></div>

<style>
	.season-bar {
		container: page / inline-size;
		/* As high as the search field, when that is next to it. */
		display: grid;
		align-items: center;
		height: 100%;
		padding: 0.5rem max(0.75rem, env(safe-area-inset-right)) 0.5rem max(0.75rem, env(safe-area-inset-left));
		background: var(--panel);
		box-shadow: 0 var(--pixel) var(--stroke);
	}

	.season-bar__keys {
		width: min(100%, 44rem);
		margin-inline: auto;
	}
</style>
