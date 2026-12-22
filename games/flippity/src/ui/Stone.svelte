<!-- One pebble, with a dark face and a light face. It turns over to change side. -->
<script lang="ts">
	import type { Side } from '../core/rules.ts';

	let { side, delay = 0, className = '' }: { side: Side; delay?: number; className?: string } = $props();
</script>

<span class={`stone side-${side} ${className}`} style:--d={`${delay}ms`}>
	<span class="face f1"></span>
	<span class="face f2"></span>
</span>
