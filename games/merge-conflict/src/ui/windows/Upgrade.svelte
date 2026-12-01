<script lang="ts">
	import type { UpgradeDef } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import BuyButton from './BuyButton.svelte';

	let { upgrade, money, onbuy }: { upgrade: UpgradeDef; money: number; onbuy: (id: string) => void } = $props();
</script>

<div class="upgrade">
	<p class="upgrade__text">
		<strong class="upgrade__name">{upgrade.name}</strong>
		<span class="upgrade__blurb">{upgrade.blurb}</span>
	</p>
	<BuyButton label={TEXT.products.upgrade} price={upgrade.cost} have={money} onbuy={() => onbuy(upgrade.id)} />
</div>

<style>
	.upgrade {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
		border: var(--line-w) dashed var(--line);
		border-radius: var(--radius-small);
		background: var(--win);
		animation: slide-in 0.35s var(--spring);
	}

	.upgrade__text {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.3;
	}

	.upgrade__name {
		font-family: var(--font-display);
		font-size: var(--text-body);
	}

	.upgrade__blurb {
		color: var(--muted);
		font-size: var(--text-small);
	}

	@keyframes slide-in {
		from {
			translate: 30px 0;
			opacity: 0;
		}
	}
</style>
