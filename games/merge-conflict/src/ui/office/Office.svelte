<script lang="ts">
	import { PRODUCTS, COMPUTERS, type SideShow } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import type { GameState } from '../../game/types.ts';
	import { teamSize } from '../../game/company.ts';
	import ProductIcon from '../art/ProductIcon.svelte';
	import Person from '../art/Person.svelte';
	import Backdrop from './Backdrop.svelte';
	import Founder from './Founder.svelte';
	import { figures, floorFor } from './layout.ts';

	/** The company, always in view. */
	let { game, show = null }: { game: GameState; show?: SideShow | null } = $props();

	let width = $state(400);
	let height = $state(220);

	const floor = $derived(floorFor(width, height));
	const crew = $derived(figures(game, floor));
	// Figures overlap from back to front.
	const drawn = $derived([...crew].sort((a, b) => a.y - b.y));
	const live = $derived(PRODUCTS.filter((product) => game.products[product.id].level > 0));
	const shrink = $derived(show === 'tiny' ? 0.62 : 1);
	const signY = $derived(Math.max(19, floor.top * 0.5 - 42));
	const shelfY = $derived(floor.top - 24);
	const nameSize = $derived(Math.min(17, 250 / Math.max(10, game.company.length)));

	/** With Battery saver the snow hangs still, so each flake gets its own height in the room. */
	function restingFlake(i: number): number {
		return (((i * 37) % 100) / 100) * floor.height;
	}
</script>

<div class="office" data-fx="office" bind:clientWidth={width} bind:clientHeight={height}>
	<svg
		viewBox={`0 0 400 ${floor.height}`}
		preserveAspectRatio="xMidYMax meet"
		role="img"
		aria-label={TEXT.spoken.office(game.company, COMPUTERS[game.round].office, teamSize(game) + 1)}
	>
		<g class:office__tilted={show === 'tilt'}>
			<Backdrop era={game.round} top={floor.top} height={floor.height} />

			<g class="office__sign" transform={`translate(200 ${signY})`}>
				<rect x="-86" y="-13" width="172" height={floor.top > 100 ? 38 : 26} rx="5" fill="var(--art-sign)" />
				<text y={nameSize * 0.34} font-size={nameSize} fill="var(--art-sign-text)">{game.company}</text>
				{#if floor.top > 100}
					<text class="office__sub" y="19" font-size="8" fill="var(--art-sign-text)">{COMPUTERS[game.round].office}</text>
				{/if}
				{#if game.ipos > 0}
					<path d="M84 -18l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="var(--bug-gold)" />
				{/if}
			</g>

			{#if live.length > 0}
				<g transform={`translate(${200 - (live.length * 32) / 2} ${shelfY})`}>
					<rect x="-4" y="18" width={live.length * 32 + 8} height="5" rx="2" fill="var(--art-wood)" />
					{#each live as product, index (product.id)}
						<g transform={`translate(${index * 32 + 4} -7)`}>
							<g class="office__trophy" data-trophy={product.id}>
								<rect width="26" height="26" fill="transparent" stroke="none" />
								<ProductIcon id={product.id} size={26} />
							</g>
						</g>
					{/each}
				</g>
			{/if}

			{#each drawn as figure (figure.key)}
				<g transform={`translate(${figure.x} ${figure.y}) scale(${figure.scale * shrink})`}>
					<g class="office__arrive" data-worker={figure.worker}>
						<Person person={figure.person} delay={figure.delay} standing={figure.standing} party={show === 'hats' || show === 'party'} cold={show === 'cold'} />
					</g>
				</g>
			{/each}

			<g transform={`translate(${floor.boss.x} ${floor.boss.y}) scale(${floor.boss.scale * shrink})`}>
				<Founder era={game.round} taps={game.stats.taps} party={show === 'party'} />
			</g>

			{#each crew.filter((figure) => (figure.count ?? 0) > 1) as figure (figure.key)}
				<g class="office__count" transform={`translate(${figure.x + 17 * figure.scale} ${figure.y - 50 * figure.scale})`}>
					<rect x="-15" y="-8" width="30" height="15" rx="7.500" />
					<text y="3.500">×{figure.count}</text>
				</g>
			{/each}

			{#if teamSize(game) === 0}
				<text class="office__alone" x="200" y={floor.boss.y - 70 * floor.boss.scale}>{TEXT.code.noTeam}</text>
			{/if}
		</g>

		{#if show === 'dark'}
			<rect class="office__shade" x="-800" y="-900" width="2000" height="2000" fill="#050314" opacity="0.62" />
		{:else if show === 'cold'}
			<rect class="office__shade" x="-800" y="-900" width="2000" height="2000" fill="#7ac8ff" opacity="0.24" />
			{#each Array.from({ length: 14 }) as _, i (i)}
				<text class="office__flake" x={(i * 67) % 400} y="0" style:animation-delay={`${-(i * 0.43)}s`} style:--rest={`${restingFlake(i)}px`}>❄</text>
			{/each}
		{:else if show === 'ducks'}
			{#each [0, 1, 2, 3] as i (i)}
				<g class="office__duck" style:animation-delay={`${-i * 1.6}s`} style:--rest={`${50 + i * 90}px`}>
					<g transform={`translate(0 ${floor.top + 8 + ((i * 31) % Math.max(20, floor.height - floor.top - 40))})`}>
						<ProductIcon id="quackmind" size={30} />
					</g>
				</g>
			{/each}
		{:else if show === 'party'}
			<path class="office__bunting" d="M-40 6Q60 34 160 8T360 8T460 6" />
		{/if}
	</svg>
</div>

<style>
	.office {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--art-wall);
	}

	.office > svg {
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.office__sign {
		stroke: var(--art-line);
		stroke-width: 1.5;
	}

	.office__sign text {
		font-family: var(--font-display);
		font-weight: var(--display-weight);
		word-spacing: var(--display-gap);
		text-anchor: middle;
		stroke: none;
	}

	.office__sub {
		opacity: 0.8;
	}

	.office__trophy {
		animation: drop-in 0.7s var(--spring);
	}

	.office__arrive {
		animation: drop-in 0.55s var(--spring);
	}

	.office__count rect {
		fill: var(--art-line);
		stroke: var(--art-light);
		stroke-width: 1.2;
	}

	.office__count text {
		fill: var(--art-light);
		font-family: var(--font-number);
		font-size: 10px;
		font-weight: 700;
		text-anchor: middle;
	}

	.office__alone {
		fill: var(--art-light);
		font-family: var(--font-body);
		font-size: 10px;
		text-anchor: middle;
		paint-order: stroke;
		stroke: var(--art-line);
		stroke-width: 3px;
	}

	.office__tilted {
		transform-origin: 200px 110px;
		rotate: -3deg;
		transition: rotate 0.5s var(--spring);
	}

	.office__shade {
		pointer-events: none;
	}

	.office__flake {
		fill: #ffffff;
		font-size: 12px;
		animation: snow 5s linear infinite;
	}

	.office__duck {
		animation: waddle 7s linear infinite;
	}

	.office__bunting {
		fill: none;
		stroke: var(--theirs);
		stroke-width: 12;
		stroke-dasharray: 8 12;
	}

	/* Battery saver: the snow hangs in the air and the ducks stand in a row. The show still shows. */
	:global([data-battery-saver]) :is(.office__flake, .office__duck) {
		animation: none;
	}

	:global([data-battery-saver]) .office__flake {
		translate: 0 var(--rest);
	}

	:global([data-battery-saver]) .office__duck {
		translate: var(--rest) 0;
	}

	@keyframes drop-in {
		from {
			translate: 0 -46px;
			opacity: 0;
		}
	}

	@keyframes snow {
		to {
			translate: 20px 420px;
		}
	}

	@keyframes waddle {
		from {
			translate: -60px 0;
		}
		25% {
			rotate: 0.4deg;
		}
		to {
			translate: 440px 0;
		}
	}
</style>
