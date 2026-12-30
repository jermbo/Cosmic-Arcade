<script lang="ts">
	// The pause of walk mode: go on or step out, all controls, and how fast the view turns.
	import { LOOK_SPEEDS } from '../../engine/save.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { MORE_KEYS, WALK_KEYS } from './walk-keys.ts';

	interface Props {
		isTouch: boolean;
		walkOn: () => void;
		stepOut: () => void;
	}
	const { isTouch, walkOn, stepOut }: Props = $props();

	const THUMBS = [
		{ name: 'Left thumb', text: 'walks. Push it up to Run to go faster.' },
		{ name: 'Drag', text: 'looks around.' },
		{ name: 'Tap a place', text: 'and you walk there.' },
		{ name: 'Tap a door', text: 'to open or close it.' },
		{ name: 'Blocks', text: 'You jump up one block by yourself.' },
	];

	let first = $state<HTMLButtonElement | null>(null);
	$effect(() => first?.focus());
</script>

<div class="pause">
	<div class="card" role="dialog" aria-label="Pause">
		<div class="pair">
			<button class="btn btn--go" bind:this={first} onclick={walkOn}>Walk on</button>
			<button class="btn" onclick={stepOut}>Step out</button>
		</div>
		<dl>
			{#if isTouch}
				{#each THUMBS as { name, text } (name)}<div><dt>{name}</dt><dd>{text}</dd></div>{/each}
			{:else}
				{#each [...WALK_KEYS, ...MORE_KEYS] as { keys, text } (text)}<div><dt>{#each keys as key (key)}<kbd>{key}</kbd>{/each}</dt><dd>{text}</dd></div>{/each}
			{/if}
		</dl>
		<label>Look speed<input type="range" min={LOOK_SPEEDS.least} max={LOOK_SPEEDS.most} step="0.1" value={settings.lookSpeed} oninput={(event) => settings.setLookSpeed(Number(event.currentTarget.value))} /></label>
	</div>
</div>

<style>
	.pause {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 0.6rem;
		background: rgb(10 14 10 / 0.45);
		overflow-y: auto;
	}

	.card {
		display: grid;
		gap: 1rem;
		width: min(100%, 23rem);
		padding: 1rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
	}

	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	dl {
		display: grid;
		gap: 0.35rem;
		margin: 0;
	}

	dl div {
		display: grid;
		grid-template-columns: 7.5rem 1fr;
		gap: 0.6rem;
	}

	dt {
		font: 600 1.05rem/1.4 var(--head);
	}

	dd {
		margin: 0;
	}

	kbd {
		margin-right: 0.2rem;
		padding: 0 0.35rem;
		border: 1px solid var(--mute);
		border-radius: 3px;
		font: 600 0.95rem/1.35 var(--head);
	}

	label {
		display: grid;
		gap: 0.3rem;
		font: 600 1.05rem/1.3 var(--head);
	}

	input {
		width: 100%;
		min-height: 32px;
		accent-color: var(--hi);
	}
</style>
