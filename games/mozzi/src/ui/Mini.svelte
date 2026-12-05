<!-- A tiny tile: color with its pattern, and a number if given. Follows the theme and tile style. -->
<script lang="ts">
	import Shape from './Shape.svelte';

	let { n = -1, c = -1, size = 28, className = '' }: { n?: number; c?: number; size?: number; className?: string } = $props();
</script>

<span class="mini{c >= 0 ? ` k${c}` : ''} {className}" style:--s="{size}px" aria-hidden="true">{#if n >= 0}<b>{n + 1}</b>{/if}{#if c >= 0}<Shape {c} />{/if}</span>
