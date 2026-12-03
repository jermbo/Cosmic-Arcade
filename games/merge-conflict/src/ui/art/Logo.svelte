<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { LETTER_ROWS, pixelWord } from './lettering.ts';

	const [top, bottom] = TEXT.gameName.toUpperCase().split(' ').map(pixelWord);
</script>

{#snippet word(letters: { path: string; width: number })}
	<svg class="logo__word" viewBox={`0 0 ${letters.width} ${LETTER_ROWS}`} style:--wide={letters.width} aria-hidden="true">
		<path d={letters.path} />
	</svg>
{/snippet}

<h1 class="logo">
	<span class="visually-hidden">{TEXT.gameName}</span>
	<span class="logo__half logo__half--mine" aria-hidden="true">
		<span class="logo__marks">&lt;&lt;&lt;&lt;&lt;&lt;&lt;</span>
		{@render word(top)}
	</span>
	<span class="logo__split" aria-hidden="true">=======</span>
	<span class="logo__half logo__half--theirs" aria-hidden="true">
		{@render word(bottom)}
		<span class="logo__marks">&gt;&gt;&gt;&gt;&gt;&gt;&gt;</span>
	</span>
</h1>

<style>
	.logo {
		display: grid;
		justify-items: center;
		gap: 2px;
		font-family: 'Pixelify Sans', monospace;
		font-size: clamp(2.25rem, min(14cqw, 8cqh), 5.5rem);
		font-weight: 700;
		line-height: 0.92;
		text-align: center;
	}

	.logo__half {
		display: grid;
		justify-items: center;
		padding: 0.06em 0.26em 0.1em;
		border: 3px solid #14101f;
		color: var(--on-side);
		box-shadow: 6px 6px 0 #14101f;
		animation: collide 0.7s var(--spring) both;
	}

	.logo__half--mine {
		--from: -60cqw;
		background: var(--mine);
		translate: -0.18em 0;
	}

	.logo__half--theirs {
		--from: 60cqw;
		background: var(--theirs);
		translate: 0.18em 0;
	}

	/* One pixel of a letter is the same size in each word. */
	.logo__word {
		width: calc(var(--wide) * 0.1em);
		height: 0.7em;
		margin-block: 0.08em;
		fill: currentColor;
		shape-rendering: crispEdges;
	}

	.logo__marks {
		font-size: 0.24em;
		letter-spacing: 0.1em;
		line-height: 1.4;
	}

	.logo__split {
		z-index: 1;
		margin-block: -0.12em;
		padding-inline: 0.2em;
		background: #fff6df;
		border: 3px solid #14101f;
		color: #14101f;
		font-size: 0.32em;
		line-height: 1.1;
		animation: spark 0.5s 0.55s var(--spring) both;
	}

	@keyframes collide {
		from {
			transform: translateX(var(--from)) rotate(-4deg);
			opacity: 0;
		}
	}

	@keyframes spark {
		from {
			scale: 0;
		}
		60% {
			scale: 1.5;
		}
	}
</style>
