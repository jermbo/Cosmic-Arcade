<!-- A dialog over the screen. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { title, onClose, children }: { title: string; onClose?: () => void; children: Snippet } = $props();
	let sheet: HTMLElement;

	$effect(() => sheet.focus());
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" data-layer="true" onclick={(event) => event.target === event.currentTarget && onClose?.()}>
	<div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={sheet}>
		<header class="sheet__head">
			<h2>{title}</h2>
			{#if onClose}<button type="button" class="icon-button" onclick={onClose} aria-label="Close"><Icon name="close" /></button>{/if}
		</header>
		{@render children()}
	</div>
</div>
