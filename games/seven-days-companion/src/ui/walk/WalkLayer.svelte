<script lang="ts">
	// Walk mode, on top of the 3D view: it moves the player, and shows the controls for a mouse or for two thumbs.
	import { untrack } from 'svelte';
	import type { Body } from '../../engine/body.ts';
	import { layerName } from '../../engine/grid.ts';
	import type { Grid } from '../../engine/grid.ts';
	import type { BaseScene } from '../../scene/base-scene.ts';
	import { pointOn } from '../../scene/scene-input.ts';
	import { Walker } from '../../scene/walker.ts';
	import type { DoorInReach } from '../../scene/walker.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import PauseCard from './PauseCard.svelte';
	import ThumbStick from './ThumbStick.svelte';
	import { listenToWalkKeys, WALK_KEYS } from './walk-keys.ts';
	import { listenToLook } from './walk-look.ts';

	interface Props {
		scene: BaseScene;
		grid: Grid;
		start: Body;
		stepOut: () => void;
		/** The cell where the walk ended. */
		left: (index: number) => void;
	}
	const { scene, grid, start, stepOut, left }: Props = $props();

	/** A jump is a small fall, so only more than this gets a message. */
	const TOLD_FALL = 2.5;
	const TOLD_FOR = 3500;

	let layer = $state<HTMLDivElement | null>(null);
	let walker = $state.raw<Walker | null>(null);
	let looking: ReturnType<typeof listenToLook> | null = null;
	let isTouch = $state(!matchMedia('(any-hover: hover) and (any-pointer: fine)').matches);
	let isCaught = $state(false);
	let isPaused = $state(false);
	let isLow = $state(false);
	let level = $state(untrack(() => Math.floor(start.z)));
	let door = $state.raw<DoorInReach | null>(null);
	let fall = $state('');

	let hasLeft = false;

	/** Only once, because each time goes one page back. */
	function leave() {
		if (!hasLeft) stepOut();
		hasLeft = true;
	}

	function pause() {
		isPaused = true;
		isLow = false;
		walker?.letGo();
		looking?.letGo();
	}

	function walkOn() {
		isPaused = false;
		if (!isTouch) looking?.catchMouse();
	}

	const doorText = $derived(door ? `${door.isOpen ? 'Close' : 'Open'} the ${door.name}` : '');

	$effect(() => {
		if (!layer) return;
		const box = layer;
		const made = untrack(() => new Walker(scene, grid, start));
		let timer = 0;
		made.onReport = (report) => {
			level = report.layer;
			if (report.door?.name !== door?.name || report.door?.isOpen !== door?.isOpen) door = report.door;
		};
		made.onFall = (blocks) => {
			if (blocks < TOLD_FALL) return;
			fall = `You fell ${Math.round(blocks)} blocks`;
			clearTimeout(timer);
			timer = window.setTimeout(() => (fall = ''), TOLD_FOR);
		};
		const look = listenToLook(box, made, {
			isPaused: () => isPaused,
			speed: () => settings.lookSpeed,
			caught: (next) => (isCaught = next),
			// The mouse also gets free when the player goes to another window. Then they find the pause when they come back.
			lost: pause,
			tap: (event) => made.tap(scene.rayOf(pointOn(box, event))),
		});
		const stopKeys = listenToWalkKeys(made, { isPaused: () => isPaused, pause, stepOut: leave });
		if (!untrack(() => isTouch)) look.catchMouse();
		walker = made;
		looking = look;
		return () => {
			clearTimeout(timer);
			stopKeys();
			look.stop();
			left(made.cell);
			made.stop();
			walker = looking = null;
		};
	});
	$effect(() => {
		if (walker) walker.hops = isTouch;
	});

	function duck() {
		isLow = !isLow;
		walker?.duck(isLow);
	}

	function jump(event: PointerEvent & { currentTarget: HTMLElement }) {
		event.currentTarget.setPointerCapture(event.pointerId);
		walker?.jump(true);
	}
</script>

<div class={['walk', isCaught && 'walk--caught']} bind:this={layer} role="application" aria-label="Walk through the base" onpointerdowncapture={(event) => (isTouch = event.pointerType !== 'mouse')}>
	<span class="dot" aria-hidden="true"></span>

	<div class="top">
		<button class="btn" onclick={leave}><Icon name="close" />Step out{#if !isTouch}<kbd>G</kbd>{/if}</button>
		<span class="fact">Level {layerName(level)}</span>
		{#if fall}<span class="fact fact--fall" role="status">{fall}</span>{/if}
		<button class="btn top__help" onclick={pause}>Controls{#if !isTouch}<kbd>Esc</kbd>{/if}</button>
	</div>

	{#if isPaused}
		<PauseCard {isTouch} {walkOn} stepOut={leave} />
	{:else if isTouch}
		<ThumbStick go={(right, forward, isRunning) => walker?.go(right, forward, isRunning)} />
		<div class="thumbs">
			{#if door}<button class="btn" onclick={() => walker?.useDoor()}><Icon name="door" />{doorText}</button>{/if}
			<button class="round" aria-pressed={isLow} onclick={duck}><Icon name="down" />Duck</button>
			<button class="round round--large" onpointerdown={jump} onpointerup={() => walker?.jump(false)} onpointercancel={() => walker?.jump(false)}><Icon name="up" />Jump</button>
		</div>
		<p class="tip tip--phone">Drag to look. Tap a place to walk there.</p>
	{:else}
		{#if door}<p class="door"><kbd>E</kbd>{doorText}</p>{/if}
		<p class="tip">{#each WALK_KEYS as { keys, text } (text)}<span>{#each keys as key (key)}<kbd>{key}</kbd>{/each}{text}</span>{/each}</p>
	{/if}
</div>

<style>
	.walk {
		position: absolute;
		inset: 0;
		z-index: 3;
		overflow: hidden;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		cursor: crosshair;
	}

	.dot {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 7px;
		height: 7px;
		border: 1.5px solid #20261f;
		border-radius: 50%;
		background: #f6f7f1;
		translate: -50% -50%;
		pointer-events: none;
	}

	.top {
		position: absolute;
		inset: max(0.6rem, env(safe-area-inset-top)) 0.6rem auto;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		pointer-events: none;
	}

	.top .btn {
		pointer-events: auto;
	}

	/* A caught mouse cannot click, so this is only for the eyes. */
	.walk--caught .top .btn {
		box-shadow: none;
	}

	.top__help {
		margin-left: auto;
	}

	.fact,
	.door,
	.tip {
		padding: 0.3rem 0.6rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		font: 600 1.05rem/1.2 var(--head);
	}

	.fact--fall {
		background: #f5b915;
		color: #1c211b;
	}

	.door,
	.tip {
		position: absolute;
		left: 50%;
		width: max-content;
		max-width: calc(100% - 1.2rem);
		translate: -50% 0;
		pointer-events: none;
	}

	.door {
		top: calc(50% + 2rem);
	}

	/* Only for the start of a walk. After that, "Controls" has it all. */
	.tip {
		bottom: 0.6rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem 1rem;
		animation: tip-out 0.5s 8s ease-in forwards;
	}

	.tip--phone {
		top: 4.2rem;
		bottom: auto;
	}

	@keyframes tip-out {
		to {
			opacity: 0;
			visibility: hidden;
		}
	}

	kbd {
		margin-right: 0.25rem;
		padding: 0 0.35rem;
		border: 1px solid var(--mute);
		border-radius: 3px;
		font: 600 0.95rem/1.35 var(--head);
	}

	.btn kbd {
		margin: 0 0 0 0.2rem;
	}

	.thumbs {
		position: absolute;
		right: 1.1rem;
		bottom: max(1.8rem, env(safe-area-inset-bottom));
		display: grid;
		grid-template-columns: auto auto;
		align-items: end;
		justify-items: end;
		gap: 0.8rem;
		pointer-events: none;
	}

	.thumbs > * {
		pointer-events: auto;
		touch-action: none;
	}

	.thumbs > .btn {
		grid-column: 1 / -1;
	}

	.round {
		display: grid;
		place-content: center;
		justify-items: center;
		width: 3.9rem;
		height: 3.9rem;
		padding: 0;
		border: var(--edge);
		border-radius: 50%;
		background: var(--panel);
		font: 600 1.05rem/1 var(--head);
		cursor: pointer;
	}

	.round--large {
		width: 5.2rem;
		height: 5.2rem;
	}

	.round:active,
	.round[aria-pressed='true'] {
		background: var(--hi);
		color: var(--hi-ink);
	}
</style>
