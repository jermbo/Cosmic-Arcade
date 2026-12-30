<script lang="ts" generics="Value extends string">
	import type { IconName } from '../../art/icons.ts';
	import PixelIcon from './PixelIcon.svelte';

	type Option = { value: Value; label: string; note?: string; icon?: IconName };

	/** A few short options next to each other. One is always picked, and the gold plate slides to it. */
	let { legend, options, value, onpick }: { legend: string; options: Option[]; value: Value; onpick: (value: Value) => void } = $props();
	const name = $props.id();
	const place = $derived(options.findIndex((option) => option.value === value));
</script>

<!-- Real radio buttons, so the arrow keys and screen readers work by themselves. -->
<fieldset class="segments" data-sound="none" style:--place={place} style:--count={options.length}>
	<legend class="visually-hidden">{legend}</legend>
	{#each options as option (option.value)}
		<label class="segments__option">
			<input class="visually-hidden" type="radio" {name} value={option.value} checked={option.value === value} onchange={() => onpick(option.value)} />
			{#if option.icon}<PixelIcon name={option.icon} size={20} />{/if}
			<span class="segments__words">{option.label}{#if option.note}<span class="segments__note">{option.note}</span>{/if}</span>
		</label>
	{/each}
</fieldset>

<style>
	.segments {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		min-width: 0;
		margin: var(--pixel);
		padding: 0;
		border: 0;
		background: var(--panel-low);
		box-shadow: var(--frame);
	}

	.segments::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(100% / var(--count));
		background: var(--gold);
		box-shadow: inset 0 var(--pixel) var(--gold-high), inset 0 calc(-1 * var(--pixel)) var(--gold-low);
		translate: calc(var(--place) * 100%);
	}

	.segments__option {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-height: var(--touch);
		padding: 0.3rem 0.1rem;
		font-size: 0.9375rem;
		font-weight: 600;
		line-height: 1.2;
		text-align: center;
		cursor: pointer;
		touch-action: manipulation;
	}

	.segments__option:has(:checked) {
		color: var(--gold-ink);
	}

	.segments__option:has(:focus-visible) {
		outline: var(--pixel) solid var(--focus);
		outline-offset: var(--pixel);
	}

	.segments__note {
		display: block;
		font-size: 0.75rem;
		font-weight: 500;
	}

	@container page (width < 23.5rem) {
		.segments__option {
			gap: 0.15rem;
			font-size: 0.8125rem;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.segments::before { transition: translate 340ms var(--settle); }
		.segments__option { transition: color 200ms; }
		.segments__option :global(.pixel-icon) { transition: scale 180ms var(--land); }
		.segments__option:active :global(.pixel-icon) { scale: 0.85; transition-duration: 40ms; }
	}
</style>
