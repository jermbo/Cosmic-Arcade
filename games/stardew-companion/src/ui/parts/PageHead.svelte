<script lang="ts">
	import type { Snippet } from 'svelte';
	import { router } from '../../state/route.svelte.ts';

	let { title, picture, children }: { title: string; picture?: Snippet; children?: Snippet } = $props();
</script>

<header class="page-head">
	<button class="button button--plain page-head__back" type="button" data-sound="none" onclick={router.back}><span aria-hidden="true">←</span> Back</button>
	<div class="page-head__main">
		{@render picture?.()}
		<div class="page-head__text">
			<h1 class="page-head__title" data-part="name">{title}</h1>
			{@render children?.()}
		</div>
	</div>
</header>

<style>
	.page-head {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}

	@media (prefers-reduced-motion: no-preference) {
		.page-head__back span { transition: transform 160ms var(--land); }
		.page-head__back:active span { transform: translateX(-5px); }
	}

	.page-head__main {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		min-width: 0;
	}

	.page-head__title {
		justify-self: start;
	}

	.page-head__text {
		display: grid;
		gap: 0.25rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}
</style>
