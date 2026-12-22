<!-- A dialog over the screen. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, onClose, children }: { label: string; onClose?: () => void; children: Snippet } = $props();
	let sheet: HTMLElement;

	$effect(() => sheet.focus());
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" data-layer="true" onclick={(event) => event.target === event.currentTarget && onClose?.()}>
	<div class="sheet" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" bind:this={sheet}>
		{@render children()}
	</div>
</div>
