<!-- A found charm: it pops up out of the sunk boat, then arcs over to its tray slot. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import type { Flight } from './play.ts';
	import { portal } from './portal.ts';

	let { flight, onDone }: { flight: Flight; onDone: () => void } = $props();

	let el: HTMLSpanElement | undefined = $state();

	onMount(() => {
		const { from, to, delay } = flight;
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const lift = Math.min(90, Math.abs(dx) * 0.25 + 40);
		const anim = el?.animate(
			[
				{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
				{ transform: 'translate(-50%, -110%) scale(1.15)', opacity: 1, offset: 0.25 },
				{ transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - lift}px)) scale(1)`, opacity: 1, offset: 0.62 },
				{ transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 0.9 },
			],
			{ duration: 1000, delay, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' },
		);
		if (!anim) return onDone();
		anim.onfinish = () => onDone();
		return () => anim.cancel();
	});
</script>

<span bind:this={el} use:portal class={`charm-flight ${flight.side}`} style="left: {flight.from.x}px; top: {flight.from.y}px;" aria-hidden="true"><Icon name={flight.charm} size={20} /></span>
