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

	// The eyes follow the pointer. A pointer can move more often than the screen draws,
	// so only its last spot is kept, and the eyes aim once a frame at most.
	const LOOK_REACH_PX = 120; // the eyes look all the way out from this far away
	const LOOK_STEP = 0.01; // smaller changes than this are not seen, so they are not written
	onMount(() => {
		let pointer: { x: number; y: number } | null = null;
		let frame = 0;
		const aim = () => {
			frame = 0;
			const r = ref?.getBoundingClientRect();
			if (!r || !pointer) return;
			const dx = pointer.x - (r.left + r.width / 2);
			const dy = pointer.y - (r.top + r.height / 2);
			const d = Math.max(1, Math.hypot(dx, dy));
			const reach = Math.min(1, d / LOOK_REACH_PX);
			const next = { x: round((dx / d) * reach), y: round((dy / d) * reach) };
			if (next.x !== look.x || next.y !== look.y) look = next;
		};
		const move = (e: PointerEvent) => {
			pointer = { x: e.clientX, y: e.clientY };
			if (!frame) frame = requestAnimationFrame(aim);
		};
		window.addEventListener('pointermove', move, { passive: true });
		window.addEventListener('pointerdown', move, { passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerdown', move);
		};
	});
	const round = (v: number) => Math.round(v / LOOK_STEP) * LOOK_STEP;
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
