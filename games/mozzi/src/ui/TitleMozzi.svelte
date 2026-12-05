<!-- The big Mozzi on the title: its eyes follow your pointer, and it likes a tap. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { MozziMood } from './Mozzi.svelte';
	import Mozzi from './Mozzi.svelte';

	let { cheer }: { cheer: boolean } = $props();

	let ref: HTMLDivElement | undefined = $state();
	let look = $state.raw({ x: 0, y: 0 });
	let mood = $state<MozziMood>(untrack(() => (cheer ? 'happy' : 'idle')));
	let hop = $state.raw<{ color: number; n: number } | null>(null);

	onMount(() => {
		const move = (e: PointerEvent) => {
			const r = ref?.getBoundingClientRect();
			if (!r) return;
			const dx = e.clientX - (r.left + r.width / 2);
			const dy = e.clientY - (r.top + r.height / 2);
			const d = Math.max(1, Math.hypot(dx, dy));
			look = { x: (dx / d) * Math.min(1, d / 120), y: (dy / d) * Math.min(1, d / 120) };
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerdown', move);
		return () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerdown', move);
		};
	});
</script>

<div class="title-mascot" bind:this={ref}>
	<Mozzi
		{mood}
		{look}
		{hop}
		size={104}
		label="Mozzi. Say hello."
		onClick={() => {
			const color = Math.floor(Math.random() * 4);
			hop = { color, n: (hop?.n ?? 0) + 1 };
			mood = 'happy';
			audio.play(`color${color}` as 'color0');
			window.setTimeout(() => (mood = 'idle'), 500);
		}}
	/>
</div>
