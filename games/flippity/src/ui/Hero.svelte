<!-- The hero: a row of pebbles on a clay tray. A wave of flips rolls along it (the title's clock calls wave()); tap one to flip it. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Side } from '../core/rules.ts';
	import Stone from './Stone.svelte';

	let { calm }: { calm: boolean } = $props();
	let sides = $state.raw<Side[]>([1, 2, 1, 2, 1]);
	let rip = $state.raw<{ i: number; id: number } | null>(null);
	/** The next pebble of the wave. Kept between pauses, so the wave goes on where it stopped. */
	let next = 0;

	const turn = (i: number) => {
		sides = sides.map((v, j) => (j === i ? (v === 1 ? 2 : 1) : v)) as Side[];
		rip = { i, id: Date.now() };
	};

	/** Flips the next pebble of the wave. */
	export function wave() {
		turn(next);
		next = (next + 1) % sides.length;
	}
</script>

<div class="hero-tray stones-river" aria-hidden="true">
	{#each sides as s, i (i)}
		<button
			type="button"
			tabindex={-1}
			class="hero-cell"
			onclick={() => {
				turn(i);
				audio.flip(i, 0);
			}}
			><span class="dip"></span><span class="stone-wrap"><Stone side={s} /></span
			>{#if rip?.i === i && !calm}{#key rip.id}<span class="ripple"></span>{/key}{/if}</button
		>
	{/each}
</div>
