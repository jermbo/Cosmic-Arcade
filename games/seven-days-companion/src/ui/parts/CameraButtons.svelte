<script lang="ts">
	// The buttons for the camera, in the corner of each 3D view. On a phone, one of them says what one finger does.
	import type { CameraRig } from '../../scene/camera-rig.ts';
	import { cameraChoice } from '../../state/camera.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import Icon from './Icon.svelte';

	interface Props {
		rig: CameraRig | undefined;
		isFromAbove: boolean;
		showAll: () => void;
		/** Starts walk mode. Not every 3D view has it. */
		walk?: () => void;
	}
	const { rig, isFromAbove, showAll, walk }: Props = $props();
</script>

<div class="camera" role="group" aria-label="Camera">
	<button class="btn btn--icon" onclick={showAll} aria-label="Show the whole base" title="Show the whole base"><Icon name="fit" /></button>
	{#if look.isWide}
		<button class="btn btn--icon" onclick={() => rig?.turnStep(-1)} aria-label="Turn the view to the left" title="Turn the view to the left"><Icon name="turn-left" /></button>
		<button class="btn btn--icon" onclick={() => rig?.turnStep(1)} aria-label="Turn the view to the right" title="Turn the view to the right"><Icon name="turn" /></button>
	{/if}
	<button class="btn" onclick={() => rig?.lookFromAbove(!isFromAbove)}>{isFromAbove ? 'From the side' : 'From above'}</button>
	{#if !look.isWide}
		<button class="btn" aria-pressed={cameraChoice.fingerMoves} onclick={() => (cameraChoice.fingerMoves = !cameraChoice.fingerMoves)}><Icon name="hand" size={19} />Free move</button>
	{/if}
	{#if walk}<button class="btn" onclick={walk} title="Walk through the base (G)"><Icon name="walk" size={19} />Walk{#if look.isWide}<kbd>G</kbd>{/if}</button>{/if}
</div>

<style>
	.camera {
		position: absolute;
		left: 0.6rem;
		bottom: 0.6rem;
		/* The levels of Build are at the right. On a phone, the last button goes on a line of its own. */
		max-width: calc(100% - 6rem);
		display: flex;
		flex-wrap: wrap-reverse;
		gap: 0.4rem;
		pointer-events: none;
	}

	.btn {
		flex: none;
		pointer-events: auto;
	}

	kbd {
		padding: 0 0.3rem;
		border: 1px solid var(--mute);
		border-radius: 3px;
		color: var(--mute);
		font: 600 0.8rem/1.4 var(--head);
	}

	.btn:not(.btn--icon) {
		gap: 0.35rem;
		padding-inline: 0.6rem;
	}
</style>
