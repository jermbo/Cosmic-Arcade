<script lang="ts">
	import { DAYS_IN_SEASON } from '../../core/seasons.ts';
	import type { Season } from '../../core/types.ts';

	/** Drag for a big step, or tap the buttons for one day. */
	let { season, day, label = 'Today is', onday }: { season: Season; day: number; label?: string; onday: (day: number) => void } = $props();
	const id = $props.id();
</script>

<div class="day-picker">
	<label class="day-picker__label" for={id}>{label} <strong class="day-picker__day">{season} {day}</strong></label>
	<div class="day-picker__bar">
		<button class="button button--plain day-picker__step" type="button" aria-label="One day earlier" disabled={day === 1} onclick={() => onday(day - 1)}>−</button>
		<input {id} class="day-picker__slide" type="range" min="1" max={DAYS_IN_SEASON} aria-valuetext="{season} {day}" bind:value={() => day, onday} />
		<button class="button button--plain day-picker__step" type="button" aria-label="One day later" disabled={day === DAYS_IN_SEASON} onclick={() => onday(day + 1)}>+</button>
	</div>
</div>

<style>
	.day-picker {
		display: grid;
		gap: 0.4rem;
	}

	.day-picker__label {
		font-weight: 600;
	}

	.day-picker__day {
		font-weight: 800;
		text-transform: capitalize;
		font-variant-numeric: tabular-nums;
	}

	.day-picker__bar {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 0.6rem;
	}

	.day-picker__step {
		width: var(--touch);
		padding: 0;
		font-size: 1.5rem;
	}

	/* The calendar behind it moves sideways too. This keeps a drag on the slider. */
	.day-picker__slide {
		--thumb: 1.75rem;
		appearance: none;
		width: 100%;
		min-width: 0;
		height: var(--touch);
		margin: 0;
		background: none;
		cursor: pointer;
		touch-action: pan-y;
	}

	.day-picker__slide::-webkit-slider-runnable-track {
		height: 0.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.day-picker__slide::-moz-range-track {
		height: 0.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.day-picker__slide::-webkit-slider-thumb {
		appearance: none;
		width: var(--thumb);
		height: var(--thumb);
		margin-top: calc((0.75rem - var(--thumb)) / 2);
		background: var(--gold);
		box-shadow: inset 0 0 0 var(--pixel) var(--stroke), inset 0 calc(2 * var(--pixel)) var(--gold-high);
	}

	.day-picker__slide::-moz-range-thumb {
		width: var(--thumb);
		height: var(--thumb);
		border: 0;
		border-radius: 0;
		background: var(--gold);
		box-shadow: inset 0 0 0 var(--pixel) var(--stroke), inset 0 calc(2 * var(--pixel)) var(--gold-high);
	}
</style>
