<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { onBack, title, children }: { onBack: () => void; title: string; children?: Snippet } = $props();
</script>

<header class="screen-head"><button class="puff tool" onclick={onBack} aria-label="Back"><Icon name="back" /></button><h2>{title}</h2>{@render children?.()}</header>
