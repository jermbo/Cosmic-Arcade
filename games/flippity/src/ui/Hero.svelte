<!-- The hero: a row of pebbles on a clay tray. A wave of flips rolls along it; tap one to flip it. -->
<script lang="ts">
	import { every } from '@arcade/app-life';
	import { audio } from '../app/audio.ts';
	import type { Side } from '../core/rules.ts';
	import Stone from './Stone.svelte';

	let { calm }: { calm: boolean } = $props();
	let sides = $state.raw<Side[]>([1, 2, 1, 2, 1]);
	let rip = $state.raw<{ i: number; id: number } | null>(null);

	$effect(() => {
		if (calm) return;
		let k = 0;
		return every(900, () => {
			const i = k % 5;
			k++;
			sides = sides.map((v, j) => (j === i ? (v === 1 ? 2 : 1) : v)) as Side[];
			rip = { i, id: k };
		});
	});
</script>

<div class="hero-tray stones-river" aria-hidden="true">
	{#each sides as s, i (i)}
		<button
			type="button"
			tabindex={-1}
			class="hero-cell"
			onclick={() => {
				sides = sides.map((v, j) => (j === i ? (v === 1 ? 2 : 1) : v)) as Side[];
				rip = { i, id: Date.now() };
				audio.flip(i, 0);
			}}
			><span class="dip"></span><span class="stone-wrap"><Stone side={s} /></span
			>{#if rip?.i === i && !calm}{#key rip.id}<span class="ripple"></span>{/key}{/if}</button
		>
	{/each}
</div>
