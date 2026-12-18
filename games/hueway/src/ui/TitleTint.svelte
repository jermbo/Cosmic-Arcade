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

	/** How far (px) the pointer must be before Tint looks all the way over. */
	const LOOK_REACH = 160;
	/** Smaller eye moves than this are not worth a new paint. */
	const LOOK_STEP = 0.01;

	// pointermove can fire more often than the screen draws, so keep the last point
	// and turn it into a look once per frame. A still pointer asks for no frames.
	onMount(() => {
		let point: { x: number; y: number } | null = null;
		let frame = 0;
		const aim = () => {
			frame = 0;
			const r = el?.getBoundingClientRect();
			if (!r || !point) return;
			const dx = point.x - (r.left + r.width / 2);
			const dy = point.y - (r.top + r.height / 2);
			const len = Math.hypot(dx, dy) || 1;
			const k = Math.min(1, len / LOOK_REACH);
			const next = { x: (dx / len) * k, y: (dy / len) * k };
			// Write only on a real change.
			if (Math.abs(next.x - look.x) > LOOK_STEP || Math.abs(next.y - look.y) > LOOK_STEP) look = next;
		};
		const move = (e: PointerEvent) => {
			point = { x: e.clientX, y: e.clientY };
			if (!frame) frame = requestAnimationFrame(aim);
		};
		window.addEventListener('pointermove', move, { passive: true });
		return () => {
			window.removeEventListener('pointermove', move);
			cancelAnimationFrame(frame);
		};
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
