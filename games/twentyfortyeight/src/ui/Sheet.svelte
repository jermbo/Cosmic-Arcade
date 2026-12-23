<!-- A dialog. A tap outside closes it when `onClose` is given. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, onClose, children }: { label: string; onClose?: () => void; children: Snippet } = $props();
	let sheet: HTMLElement;

	// Focus goes to the main button, so Enter and the arrow keys work at once.
	$effect(() => {
		(sheet.querySelector<HTMLElement>('.primary') ?? sheet.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" data-layer="true" onclick={(e) => e.target === e.currentTarget && onClose?.()}>
	<div class="sheet" role="dialog" aria-modal="true" aria-label={label} bind:this={sheet}>
		{@render children()}
	</div>
</div>
