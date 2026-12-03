<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { bugKind } from '../../game/bugs.ts';
	import type { Bug } from '../../game/types.ts';
	import BugArt from '../art/BugArt.svelte';

	/** The bugs that crawl over the office. Each one is a button. */
	let { bugs, hats = false, onhit }: { bugs: Bug[]; hats?: boolean; onhit: (id: number) => void } = $props();

	// Each bug walks its own loop, picked from its number.
	function walk(id: number): string {
		const wide = 18 + ((id * 17) % 34);
		const tall = 12 + ((id * 29) % 24);
		const dx = id % 2 ? wide : -wide;
		const dy = id % 3 ? tall : -tall;
		return `--dx:${dx}px; --dy:${dy}px; animation-duration:${3.2 + (id % 5) * 0.55}s; animation-delay:${-(id % 7) * 0.4}s`;
	}

	/** A finger acts when it lands. A keyboard acts on the click that it makes. */
	function strike(event: PointerEvent | MouseEvent, id: number): void {
		if (event.type === 'click' && (event as MouseEvent).detail !== 0) return;
		event.preventDefault();
		onhit(id);
	}
</script>

<div class="bugs" data-fx="bugs">
	{#each bugs as bug (bug.id)}
		<button
			type="button"
			class={['bug', `bug--${bug.kind}`]}
			data-bug={bug.id}
			style={`--x:${bug.x}; --y:${bug.y}; ${walk(bug.id)}`}
			aria-label={TEXT.spoken.squash(bugKind(bug.kind).name, bug.hitsLeft)}
			onpointerdown={(event) => strike(event, bug.id)}
			onclick={(event) => strike(event, bug.id)}
		>
			<span class="bug__art"><BugArt kind={bug.kind} hat={hats} /></span>
			{#if bug.hitsLeft > 1 || bug.kind === 'big'}
				<span class="bug__hits" aria-hidden="true">{'●'.repeat(bug.hitsLeft)}</span>
			{/if}
		</button>
	{/each}
</div>

<style>
	.bugs {
		position: absolute;
		inset: 0;
		z-index: 3;
		container-type: size;
		pointer-events: none;
	}

	.bug {
		--size: clamp(46px, 11cqmin, 72px);
		position: absolute;
		left: calc(var(--x) * (100cqw - var(--size)));
		top: calc(var(--y) * (100cqh - var(--size)));
		width: var(--size);
		height: var(--size);
		pointer-events: auto;
		touch-action: none;
		animation: crawl linear infinite;
	}

	.bug--big {
		--size: clamp(62px, 15cqmin, 96px);
	}

	/* A ring that beats, so the eye finds the bug first. */
	.bug::before {
		content: '';
		position: absolute;
		inset: 4%;
		border: 3px solid var(--bug-body);
		border-radius: 50%;
		animation: beat 1.1s ease-out infinite;
	}

	.bug--gold::before {
		border-color: var(--bug-gold);
		animation-duration: 0.6s;
	}

	.bug__art {
		display: block;
		width: 100%;
		height: 100%;
		filter: drop-shadow(0 4px 0 rgb(0 0 0 / 0.35));
		animation: appear 0.4s var(--spring);
	}

	.bug__hits {
		position: absolute;
		left: 50%;
		bottom: -8px;
		translate: -50% 0;
		padding: 0 5px;
		border-radius: 99px;
		background: var(--bug-dark);
		color: #fff;
		font-size: 9px;
		letter-spacing: 2px;
		white-space: nowrap;
	}

	@keyframes crawl {
		0%,
		100% {
			translate: 0 0;
			rotate: -16deg;
		}
		25% {
			translate: var(--dx) 0;
			rotate: 22deg;
		}
		50% {
			translate: var(--dx) var(--dy);
			rotate: -8deg;
		}
		75% {
			translate: 0 var(--dy);
			rotate: 18deg;
		}
	}

	@keyframes beat {
		from {
			scale: 0.7;
			opacity: 1;
		}
		to {
			scale: 1.35;
			opacity: 0;
		}
	}

	@keyframes appear {
		from {
			scale: 0;
			rotate: -180deg;
		}
	}
</style>
