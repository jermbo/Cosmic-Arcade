<script lang="ts">
	import type { Snippet } from 'svelte';
	import PixelIcon from './PixelIcon.svelte';

	/** The box checks it off. The rest of the row can be a link. `onchange` gets the box, so the party starts there. */
	let box = $state<HTMLElement | null>(null);
	let { checked, label, onchange, isDim = false, children }: { checked: boolean; label: string; onchange: (box: Element) => void; isDim?: boolean; children: Snippet } = $props();
</script>

<div class="check-row" class:check-row--done={checked} class:check-row--dim={isDim && !checked}>
	<label class="check-row__label">
		<input class="check-row__input visually-hidden" type="checkbox" {checked} data-sound="none" onchange={() => box && onchange(box)} aria-label={label} />
		<span class="check-row__box" bind:this={box}>{#if checked}<span class="check-row__check"><PixelIcon name="check" size={24} /></span>{/if}</span>
	</label>
	<div class="check-row__content">{@render children()}</div>
</div>

<style>
	.check-row {
		display: flex;
		align-items: stretch;
	}

	.check-row__label {
		position: relative;
		flex: none;
		display: grid;
		place-items: center;
		width: 3.5rem;
		min-height: 3.25rem;
		cursor: pointer;
		touch-action: manipulation;
	}

	/* 28px outside, 2px of line on each side: the 24px check fits exactly. */
	.check-row__box {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		background: var(--panel-high);
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.check-row--done .check-row__box {
		background: var(--check);
	}

	.check-row__input:focus-visible + .check-row__box {
		outline: var(--pixel) solid var(--focus);
		outline-offset: 2px;
	}

	.check-row__content {
		flex: 1;
		display: grid;
		align-items: center;
		min-width: 0;
	}

	.check-row--done .check-row__content,
	.check-row--dim {
		opacity: 0.65;
	}

	/* A line drawn through the name, from left to right. */
	.check-row__content :global(.task__name) {
		background: linear-gradient(currentColor, currentColor) 0 56% / 0 2px no-repeat;
	}

	.check-row--done .check-row__content :global(.task__name) {
		background-size: 100% 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.check-row__content { transition: opacity 300ms; }
		.check-row__content :global(.task__name) { transition: background-size 320ms steps(12) 120ms; }
		.check-row__box { transition: background-color 120ms; }
		.check-row__label:active .check-row__box { transform: scale(0.86); }
	}
</style>
