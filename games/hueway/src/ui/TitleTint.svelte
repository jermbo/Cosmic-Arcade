<!-- The big Tint on the title: eyes follow your pointer, and Tint changes color on a tap. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { TintMood } from './Tint.svelte';
	import Tint from './Tint.svelte';

	let { cheer }: { cheer: boolean } = $props();

	let el: HTMLButtonElement;
	let look = $state({ x: 0, y: 0 });
	let color = $state(-1);
	let mood = $state<TintMood>(untrack(() => (cheer ? 'happy' : 'idle')));

	onMount(() => {
		const move = (e: PointerEvent) => {
			const r = el?.getBoundingClientRect();
			if (!r) return;
			const dx = e.clientX - (r.left + r.width / 2);
			const dy = e.clientY - (r.top + r.height / 2);
			const len = Math.hypot(dx, dy) || 1;
			const k = Math.min(1, len / 160);
			look = { x: (dx / len) * k, y: (dy / len) * k };
		};
		window.addEventListener('pointermove', move);
		return () => window.removeEventListener('pointermove', move);
	});
</script>

<button
	bind:this={el}
	type="button"
	class="title-tint"
	aria-label="Tint, the paint drop. Tap to change color."
	onclick={() => {
		const before = color;
		color = (before + 1) % 8;
		mood = 'wow';
		audio.step(before + 1, 4);
		window.setTimeout(() => (mood = 'idle'), 600);
	}}
>
	<Tint {color} {mood} size={92} {look} />
</button>
