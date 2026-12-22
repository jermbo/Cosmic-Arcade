<script lang="ts">
	import { marketFactor } from '../../game/jobs.ts';

	/** The sock price for the last part of its cycle. */
	let { low, high, period, time }: { low: number; high: number; period: number; time: number } = $props();

	const SAMPLES = 28;

	const heights = $derived(
		Array.from({ length: SAMPLES }, (_, i) => {
			const at = time - (period * (SAMPLES - 1 - i)) / SAMPLES;
			return (marketFactor(low, high, period, at) - low) / (high - low);
		}),
	);
	const path = $derived(heights.map((h, i) => `${i ? 'L' : 'M'}${(i / (SAMPLES - 1)) * 100} ${26 - h * 24}`).join(''));
	const rising = $derived(heights[SAMPLES - 1] >= heights[SAMPLES - 3]);
</script>

<svg class={['sock-chart', rising ? 'sock-chart--up' : 'sock-chart--down']} viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
	<path d={path} />
</svg>

<style>
	.sock-chart {
		width: 100%;
		height: 28px;
		fill: none;
		stroke-width: 2.5;
		stroke-linejoin: round;
	}

	.sock-chart path {
		vector-effect: non-scaling-stroke;
	}

	.sock-chart--up {
		stroke: var(--good);
	}

	.sock-chart--down {
		stroke: var(--warn);
	}
</style>
