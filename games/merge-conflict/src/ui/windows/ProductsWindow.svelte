<script lang="ts">
	import { PRODUCTS, ROUNDS, type ProductDef } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatRate } from '../../game/format.ts';
	import { affordableFeatures, featurePrice, milestoneProgress, nextMilestone } from '../../game/prices.ts';
	import { productUpgrade } from '../../game/upgrades.ts';
	import { session } from '../../state/session.svelte.ts';
	import Icon from '../art/Icon.svelte';
	import ProductIcon from '../art/ProductIcon.svelte';
	import Amount, { type BuyAmount } from './Amount.svelte';
	import BuyButton from './BuyButton.svelte';
	import { jobStatus } from './job-status.ts';
	import SockChart from './SockChart.svelte';
	import Upgrade from './Upgrade.svelte';
	import Window from './Window.svelte';

	let { onminimize }: { onminimize?: () => void } = $props();

	let amount = $state<BuyAmount>(1);
	/** How many times the player asked each product for a new review. */
	let reviews = $state<Record<string, number>>({});

	const game = $derived(session.game!);
	const now = $derived(session.rates!);
	// The newest product is on top, because it is the one to work on.
	const open = $derived([...PRODUCTS].filter((product) => game.round >= product.unlockRound).reverse());
	const nextLocked = $derived(PRODUCTS.find((product) => game.round < product.unlockRound));

	function count(product: ProductDef, level: number): number {
		if (amount !== 'max') return amount;
		return Math.max(1, affordableFeatures(product, level, game.code));
	}
</script>

<Window title={TEXT.products.heading} icon="products" name="products" {onminimize}>
	<div class="stack">
		<div class="section-title">
			<h3>{TEXT.apps.products}</h3>
			<Amount bind:value={amount} label={TEXT.products.shipAmount} />
		</div>

		<ul class="cards">
			{#each open as product (product.id)}
				{@const level = game.products[product.id].level}
				{@const upgrade = productUpgrade(game, product.id)}
				<li class={['card', level === 0 && 'card--new']} data-product={product.id}>
					<div class="card__head">
						<button
							type="button"
							class="product__art"
							aria-label={TEXT.spoken.review(product.name)}
							onclick={() => (reviews[product.id] = (reviews[product.id] ?? 0) + 1)}
						>
							<ProductIcon id={product.id} />
						</button>
						<div class="card__names">
							<h4 class="card__title">{product.name}</h4>
							<p class="card__note">{product.tagline}</p>
						</div>
						{#if level > 0}
							<p class="product__earns number number--money">{TEXT.currency}{TEXT.products.earns(formatRate(now.productIncome[product.id]))}</p>
						{/if}
					</div>

					<p class="card__note">
						<strong class="product__job">{product.jobName}.</strong>
						{level > 0 ? (jobStatus(product, game.products[product.id], game.elapsed) ?? product.jobText) : product.jobText}
					</p>
					{#if level > 0 && product.job.kind === 'volatile'}
						<SockChart low={product.job.low} high={product.job.high} period={product.job.period} time={game.elapsed} />
					{/if}
					{#if level > 0 && product.job.kind === 'invoice'}
						<div class="meter"><div class="meter__fill" style:transform={`scaleX(${game.products[product.id].timer / product.job.everySeconds})`}></div></div>
					{/if}

					{#if reviews[product.id]}
						{#key reviews[product.id]}
							<p class="product__review">{product.reviews[(reviews[product.id] - 1) % product.reviews.length]}</p>
						{/key}
					{/if}

					{#if level === 0}
						<BuyButton
							label={TEXT.products.launch}
							price={product.launchCode}
							have={game.code}
							currency="code"
							tutorial={`launch-${product.id}`}
							onbuy={() => session.launch(product.id)}
						/>
					{:else}
						{@const ships = count(product, level)}
						{@const mark = nextMilestone(level)}
						<div class="product__buy">
							<div class="product__progress">
								<span class="product__features">{TEXT.products.features(level)}</span>
								{#if mark}
									<div class="meter"><div class="meter__fill meter__fill--good" style:transform={`scaleX(${milestoneProgress(level)})`}></div></div>
									<span class="card__note">{TEXT.products.milestone(mark)}</span>
								{/if}
							</div>
							<BuyButton
								label={ships > 1 ? `${TEXT.products.ship} ×${formatNumber(ships)}` : TEXT.products.ship}
								price={featurePrice(product, level, ships)}
								have={game.code}
								currency="code"
								tutorial={`ship-${product.id}`}
								onbuy={() => session.ship(product.id, ships)}
							/>
						</div>
						<p class="product__changelog card__note">v{level}: {product.features[level % product.features.length]}</p>
					{/if}

					{#if upgrade}
						<Upgrade {upgrade} money={game.money} onbuy={session.buyUpgrade} />
					{/if}
				</li>
			{/each}
			{#if nextLocked}
				<li class="card card--locked">
					<Icon name="lock" />
					<p><strong>{nextLocked.name}</strong><br />{TEXT.products.locked(ROUNDS[nextLocked.unlockRound].name)}</p>
				</li>
			{/if}
		</ul>
	</div>
</Window>

<style>
	.card--new {
		border-color: var(--line);
		border-style: solid;
	}

	.product__art {
		flex: none;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: var(--radius-small);
		background: var(--art-wall);
		transition: rotate var(--move) var(--spring);
	}

	.product__art:active {
		rotate: -12deg;
	}

	.product__earns {
		font-size: var(--text-large);
		font-weight: 700;
		text-align: end;
	}

	.product__job {
		color: var(--text);
	}

	.product__review {
		padding: var(--space-2) var(--space-3);
		border-inline-start: 4px solid var(--line);
		background: var(--win);
		font-size: var(--text-small);
		animation: pop 0.35s var(--spring);
	}

	.product__buy {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.product__progress {
		display: grid;
		flex: 1;
		gap: var(--space-1);
	}

	.product__features {
		font-family: var(--font-number);
		font-weight: 700;
	}

	.product__changelog {
		font-style: italic;
	}

	@keyframes pop {
		from {
			scale: 0.9;
			opacity: 0;
		}
	}
</style>
