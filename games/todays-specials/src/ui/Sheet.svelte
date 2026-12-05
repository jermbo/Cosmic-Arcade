<script lang="ts">
	// A sheet that slides over the page. The back button and Escape close it.
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { app } from './app.svelte.ts';

	let { title, onClose, children }: { title: string; onClose: () => void; children: Snippet } = $props();
	let dialog: HTMLDialogElement;

	onMount(() => {
		if (!dialog.open) {
			dialog.showModal();
			// Focus the sheet itself, so no button wears a focus ring until a key asks for one.
			dialog.focus();
		}
		return app.addSheet(() => onClose());
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
<dialog
	bind:this={dialog}
	class="sheet"
	tabindex="-1"
	aria-label={title}
	oncancel={(e) => {
		e.preventDefault();
		onClose();
	}}
	onclick={(e) => e.target === dialog && onClose()}
>
	<div class="sheet-in">
		<header class="sheet-top">
			<h2>{title}</h2>
			<button type="button" class="btn small" onclick={() => onClose()}>Close</button>
		</header>
		{@render children()}
	</div>
</dialog>
