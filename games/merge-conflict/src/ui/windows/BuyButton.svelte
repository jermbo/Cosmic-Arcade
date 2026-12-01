<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber } from '../../game/format.ts';

	/** A button with a price. It fills up while you save for it. */
	let {
		label,
		price,
		have,
		currency = 'money',
		blocked = false,
		tutorial,
		onbuy,
	}: {
		label: string;
		price: number;
		have: number;
		currency?: 'money' | 'code';
		blocked?: boolean;
		tutorial?: string;
		onbuy: () => void;
	} = $props();

	const ready = $derived(!blocked && have >= price);
	const priceText = $derived(currency === 'money' ? `${TEXT.currency}${formatNumber(price)}` : `${formatNumber(price)} ${TEXT.products.code}`);
</script>

<button type="button" class={['buy', `buy--${currency}`, ready && 'buy--ready']} disabled={!ready} data-tutorial={tutorial} onclick={onbuy}>
	<span class="buy__fill" style:transform={`scaleX(${Math.min(1, have / price)})`} aria-hidden="true"></span>
	<span class="buy__label">{label}</span>
	<span class="buy__price">{priceText}</span>
</button>

<style>
	.buy {
		position: relative;
		display: grid;
		justify-items: center;
		align-content: center;
		min-width: 6.5rem;
		min-height: 48px;
		padding: var(--space-1) var(--space-3);
		overflow: hidden;
		border: var(--line-w) solid var(--line-soft);
		border-radius: var(--radius-small);
		background: var(--win);
		color: var(--muted);
		line-height: 1.15;
		isolation: isolate;
		transition: translate var(--quick), box-shadow var(--quick);
	}

	.buy__fill {
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--track);
		transform-origin: left;
		transition: transform var(--move) linear;
	}

	.buy--ready {
		border-color: var(--line);
		background: var(--accent);
		box-shadow: var(--press);
		color: var(--on-accent);
		translate: 0 -2px;
		animation: ready 0.4s var(--spring);
	}

	.buy--ready .buy__fill {
		background: var(--gloss);
	}

	.buy--ready:active {
		box-shadow: 0 0 0 transparent;
		translate: 0 2px;
	}

	.buy__label {
		font-family: var(--font-display);
		font-size: var(--text-body);
		font-weight: var(--display-weight);
	}

	.buy__price {
		font-family: var(--font-number);
		font-size: var(--text-small);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	@keyframes ready {
		50% {
			scale: 1.06;
		}
	}
</style>
