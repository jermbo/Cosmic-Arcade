<script lang="ts">
	// A panel that comes up from the bottom of a phone, or sits in the middle of a wide screen.
	import type { Snippet } from 'svelte';
	import { router } from '../../state/router.svelte.ts';
	import Icon from './Icon.svelte';

	const { title, children }: { title: string; children: Snippet } = $props();
	let dialog = $state<HTMLDialogElement | null>(null);

	$effect(() => {
		dialog?.showModal();
		return () => dialog?.close();
	});

	function closeOutside(event: MouseEvent) {
		if (event.target === dialog) router.closeSheet();
	}
</script>

<!-- A tap outside closes it. The keyboard has Escape and the Close button. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	class="sheet"
	bind:this={dialog}
	aria-label={title}
	onclick={closeOutside}
	oncancel={(event) => {
		event.preventDefault();
		router.closeSheet();
	}}
>
	<div class="sheet__box">
		<header class="sheet__head">
			<h2>{title}</h2>
			<button class="btn btn--icon" onclick={router.closeSheet} aria-label="Close"><Icon name="close" /></button>
		</header>
		<div class="sheet__body">{@render children()}</div>
	</div>
</dialog>

<style>
	.sheet {
		width: min(100%, 40rem);
		max-width: none;
		max-height: 86dvh;
		margin: auto auto 0;
		padding: 0;
		border: var(--edge);
		border-bottom: 0;
		border-radius: 10px 10px 0 0;
		background: var(--panel);
		color: var(--ink);
		overflow: hidden;
		animation: sheet-in 180ms ease-out;
	}

	.sheet::backdrop {
		background: rgb(10 14 10 / 0.5);
	}

	.sheet__box {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		max-height: 86dvh;
	}

	.sheet__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.6rem 0.9rem;
		border-bottom: var(--edge);
	}

	.sheet__body {
		padding: 0.9rem 0.9rem calc(1.25rem + env(safe-area-inset-bottom));
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	@keyframes sheet-in {
		from {
			transform: translateY(2.5rem);
			opacity: 0;
		}
	}
</style>
