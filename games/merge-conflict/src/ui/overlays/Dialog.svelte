<script lang="ts">
	import type { Snippet } from 'svelte';
	import { TEXT } from '#config/words/screens.ts';
	import { session } from '../../state/session.svelte.ts';
	import Icon from '../art/Icon.svelte';

	/** A window on top of the game, made from the dialog element of the browser. */
	let { title, closable = true, onclose, children }: { title: string; closable?: boolean; onclose?: () => void; children: Snippet } = $props();

	let dialog = $state<HTMLDialogElement>();
	const close = () => (onclose ? onclose() : session.back());

	$effect(() => {
		const element = dialog;
		element?.showModal();
		return () => element?.close();
	});

	// Escape asks the game to go back, so the browser does not close the dialog on its own.
	function cancel(event: Event): void {
		event.preventDefault();
		close();
	}
</script>

<dialog class="dialog" bind:this={dialog} aria-label={title} oncancel={cancel}>
	<div class="dialog__head">
		<h2 class="dialog__title">{title}</h2>
		{#if closable}
			<button type="button" class="dialog__close" aria-label={TEXT.spoken.close} onclick={close}><Icon name="close" size={18} /></button>
		{/if}
	</div>
	<div class="dialog__body">
		{@render children()}
	</div>
</dialog>

<style>
	.dialog {
		display: flex;
		flex-direction: column;
		width: min(100% - 24px, 28rem);
		max-height: min(100% - 24px, 44rem);
		padding: 0;
		overflow: hidden;
		border: var(--line-w) solid var(--line);
		border-bottom-width: calc(var(--line-w) * 3);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: var(--shadow);
		color: var(--text);
		font-family: var(--font-body);
		animation: open 0.4s var(--spring);
	}

	.dialog::backdrop {
		background: rgb(8 5 16 / 0.65);
	}

	.dialog__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: var(--tap-size);
		padding-inline-start: var(--space-4);
		background: var(--gloss), var(--tab);
		color: var(--tab-text);
	}

	.dialog__title {
		font-family: var(--font-display);
		font-size: var(--text-large);
	}

	.dialog__close {
		display: grid;
		place-items: center;
		width: var(--tap-size);
		height: var(--tap-size);
	}

	.dialog__body {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-4);
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	@keyframes open {
		from {
			scale: 0.85;
			translate: 0 20px;
			opacity: 0;
		}
	}
</style>
