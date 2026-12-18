<script lang="ts">
	import { PRODUCTS, WORKERS } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { every, isIdle, onIdle } from '@arcade/app-life';
	import { TUTORIAL } from '../../game/tutorial.ts';
	import { session } from '../../state/session.svelte.ts';
	import Avatar from '../art/Avatar.svelte';

	/** Pip shows a new boss around. It points at a thing, and never blocks it. */
	let { host }: { host: HTMLElement | undefined } = $props();

	const FIRST = { product: PRODUCTS[0].name, worker: WORKERS[0].name, workers: WORKERS[0].plural };
	/** The ring follows its target as the screen shifts. Each look reads the layout, so not too often. */
	const REFRESH_MS = 250;
	const GAP = 12;

	const step = $derived(session.game && session.game.tutorial >= 0 ? TUTORIAL[session.game.tutorial] : null);

	let ring = $state<{ x: number; y: number; width: number; height: number } | null>(null);
	let frame = $state({ width: 0, height: 0 });
	let bubbleHeight = $state(100);
	let bubbleWidth = $state(240);
	let scrolledFor = '';

	$effect(() => {
		if (!step || !host) return;
		const current = step;
		const area = host;
		const look = () => {
			const target = area.querySelector<HTMLElement>(`[data-tutorial="${current.target}"]`);
			// With the window closed, the way there is the taskbar button.
			const element = target ?? area.querySelector<HTMLElement>(`[data-task="${current.app}"]`);
			if (!element) {
				if (ring) ring = null;
				return;
			}
			if (target && scrolledFor !== current.id) {
				target.scrollIntoView({ block: 'nearest' });
				scrolledFor = current.id;
			}
			const box = element.getBoundingClientRect();
			const base = area.getBoundingClientRect();
			// New objects would redraw the coach each look, so they are written only when a number moves.
			if (base.width !== frame.width || base.height !== frame.height) frame = { width: base.width, height: base.height };
			const next = { x: box.left - base.left, y: box.top - base.top, width: box.width, height: box.height };
			if (!ring || next.x !== ring.x || next.y !== ring.y || next.width !== ring.width || next.height !== ring.height) ring = next;
		};
		// The ring follows while the player plays. Idle, little moves, so it rests; a touch looks again at once.
		let stopLooking: (() => void) | undefined;
		const follow = (idle: boolean) => {
			stopLooking?.();
			stopLooking = undefined;
			look();
			if (!idle) stopLooking = every(REFRESH_MS, look);
		};
		follow(isIdle());
		const offIdle = onIdle(follow);
		return () => {
			offIdle();
			stopLooking?.();
		};
	});

	// The bubble sits above the thing when there is room, and below it otherwise.
	const place = $derived.by(() => {
		if (!ring) return null;
		const above = ring.y - bubbleHeight - GAP >= 0 && (ring.y > frame.height * 0.4 || ring.y + ring.height + GAP + bubbleHeight > frame.height);
		const middle = ring.x + ring.width / 2;
		const x = Math.min(frame.width - bubbleWidth - 8, Math.max(8, middle - bubbleWidth / 2));
		const y = above ? ring.y - bubbleHeight - GAP : Math.min(frame.height - bubbleHeight - 4, ring.y + ring.height + GAP);
		return { x, y, above, arrow: Math.min(bubbleWidth - 24, Math.max(24, middle - x)) };
	});
</script>

{#if step && ring && place}
	<div class="coach__ring" style={`left:${ring.x}px; top:${ring.y}px; width:${ring.width}px; height:${ring.height}px`} aria-hidden="true"></div>
	<aside
		class={['coach', place.above ? 'coach--above' : 'coach--below']}
		style={`left:${place.x}px; top:${place.y}px; --arrow:${place.arrow}px`}
		bind:clientHeight={bubbleHeight}
		bind:clientWidth={bubbleWidth}
		aria-live="polite"
	>
		<Avatar id="pip" size={40} />
		<p class="coach__text">{TEXT.tutorial.steps[step.id](FIRST)}</p>
		<div class="coach__actions">
			<button type="button" class="button button--quiet" onclick={() => session.skipTutorial()}>{TEXT.tutorial.skip}</button>
			{#if !step.done}
				<button type="button" class="button button--primary" onclick={() => session.nextTutorialStep()}>{TEXT.tutorial.next}</button>
			{/if}
		</div>
	</aside>
{/if}

<style>
	.coach__ring {
		position: absolute;
		z-index: 30;
		border: 4px solid #ffe45c;
		border-radius: 12px;
		box-shadow:
			0 0 0 3px #14101f,
			0 0 18px #ffe45c;
		pointer-events: none;
		animation: ring 1s ease-in-out infinite;
	}

	.coach {
		position: absolute;
		z-index: 31;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0 var(--space-3);
		width: min(100% - 16px, 19rem);
		padding: var(--space-3) var(--space-3) var(--space-1);
		border: 3px solid #14101f;
		border-radius: 14px;
		background: #ffe45c;
		box-shadow: 0 6px 0 rgb(0 0 0 / 0.35);
		color: #14101f;
		animation: hello 0.45s var(--spring);
	}

	.coach::after {
		content: '';
		position: absolute;
		left: calc(var(--arrow) - 10px);
		width: 14px;
		height: 14px;
		border: solid #14101f;
		background: #ffe45c;
		rotate: 45deg;
	}

	.coach--above::after {
		bottom: -10px;
		border-width: 0 3px 3px 0;
	}

	.coach--below::after {
		top: -10px;
		border-width: 3px 0 0 3px;
	}

	.coach__text {
		align-self: center;
		font-size: var(--text-body);
		font-weight: 700;
		line-height: 1.35;
	}

	.coach__actions {
		display: flex;
		grid-column: 1 / -1;
		justify-content: space-between;
		align-items: center;
	}

	.coach__actions .button--quiet {
		padding-inline: 0;
		color: #14101f;
	}

	.coach__actions .button--primary {
		margin-block: var(--space-1) var(--space-2);
		margin-inline-start: auto;
		border-color: #14101f;
		background: #14101f;
		box-shadow: none;
		color: #ffe45c;
	}

	@keyframes ring {
		50% {
			scale: 1.04;
		}
	}

	@keyframes hello {
		from {
			scale: 0.6;
			opacity: 0;
		}
	}
</style>
