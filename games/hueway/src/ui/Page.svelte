<!-- A menu page: a bar with Back and a title, then the page. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { title, onBack, children, right }: { title: string; onBack: () => void; children: Snippet; right?: Snippet } = $props();
</script>

<main class="menu page">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Back">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>{title}</b>
		</div>
		{@render right?.()}
	</header>
	{@render children()}
</main>
